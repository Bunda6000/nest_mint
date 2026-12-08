import type { BillResponse, BillsInboxResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { errorText } from '../../api/errorMessage';
import { useT } from '../../i18n/translate';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { localDay } from '../../format';
import { useAuth } from '../auth/AuthContext';
import { describeLate, formatDueDate } from '../obligations/obligationText';
import { needsAttention } from './attention';
import type { Currency } from './currency';
import { formatAmount } from './kpi';

/** Rows shown before the rest collapse into one "N more" line that opens the Bills screen. */
const MAX_ROWS = 3;

interface AttentionPanelProps {
  currency: Currency;
  /** Called after a bill was paid here, so the numbers on the page can refresh. */
  onPaid: () => void;
}

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; bills: BillResponse[] };

/** NM-30: overdue bills and bills due within a week, each with a one-tap "Paid". Nothing shows when all is well. */
export function AttentionPanel({ currency, onPaid }: AttentionPanelProps) {
  const { authedGet, authedSend } = useAuth();
  const { t } = useT();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [paying, setPaying] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const today = localDay();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // Catch up first, so a bill that came due since the Bills screen was last opened is here too.
        await authedSend('POST', '/bills/sync', {});
        const [overdue, due] = await Promise.all([
          authedGet<BillsInboxResponse>('/bills/inbox?tab=overdue'),
          authedGet<BillsInboxResponse>('/bills/inbox?tab=due'),
        ]);
        if (active)
          setLoad({ status: 'ready', bills: needsAttention(overdue.bills, due.bills, today) });
      } catch {
        if (active) setLoad({ status: 'error' });
      }
    })();
    return () => {
      active = false;
    };
  }, [authedGet, authedSend, attempt, today]);

  async function pay(bill: BillResponse) {
    if (paying) return;
    setPaying(bill.id);
    setProblem(null);
    try {
      // The day defaults to today and the amount to what the bill costs now.
      await authedSend('POST', `/bills/${bill.id}/pay`, {});
      setAttempt((n) => n + 1);
      onPaid();
    } catch (error) {
      setProblem(errorText(error, t, 'goals.problem'));
    } finally {
      setPaying(null);
    }
  }

  if (load.status === 'loading') return null;

  if (load.status === 'error') {
    return (
      <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
        <LoadErrorText message="att.loadError" />{' '}
        <button
          type="button"
          onClick={() => {
            setLoad({ status: 'loading' });
            setAttempt((n) => n + 1);
          }}
          className="underline"
        >
          {t('home.tryAgain')}
        </button>
      </p>
    );
  }

  if (load.bills.length === 0) {
    return (
      <section
        aria-label={t('att.title')}
        className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <h2 className="font-display text-base font-semibold">{t('att.title')}</h2>
        <p className="mt-2 font-medium text-emerald-700">{t('att.caught')}</p>
        <p className="text-sm text-gray-600">{t('att.caughtText')}</p>
      </section>
    );
  }

  const shown = load.bills.slice(0, MAX_ROWS);
  const rest = load.bills.slice(MAX_ROWS);
  const restTotal = rest.reduce((sum, bill) => sum + bill.amountMkd, 0);

  return (
    <section
      aria-label={t('att.title')}
      className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold">{t('att.title')}</h2>
        <Link to="/bills" className="text-sm text-emerald-700 underline">
          {t('att.all')}
        </Link>
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {problem}
        </p>
      )}
      <ul className="mt-2 divide-y divide-gray-100">
        {shown.map((bill) => {
          const late = bill.status === 'overdue' ? describeLate(bill.dueDate, today) : '';
          const dueToday = !late && bill.dueDate === today;
          return (
            <li key={bill.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{bill.obligationName}</p>
                <p className="text-xs text-gray-600">
                  <span
                    className={`mr-1.5 inline-block rounded-full px-2 py-0.5 font-medium ${
                      late ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {late ||
                      (dueToday
                        ? t('att.badgeToday')
                        : t('att.badgeDue', { day: formatDueDate(bill) }))}
                  </span>
                  {late && t('att.wasDue', { day: formatDueDate(bill) }) + ' · '}
                  {formatAmount(bill.amountMkd, currency, bill.dueDate.slice(0, 7))}
                </p>
              </div>
              <button
                type="button"
                disabled={paying !== null}
                aria-label={t('att.markPaid', { name: bill.obligationName })}
                onClick={() => void pay(bill)}
                className="min-h-11 rounded-xl border border-emerald-700 bg-white px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
              >
                {t('att.paid')}
              </button>
            </li>
          );
        })}
      </ul>
      {rest.length > 0 && (
        <Link
          to="/bills"
          className="mt-1 block rounded-xl bg-gray-50 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          {t('att.more', {
            n: rest.length,
            amount: formatAmount(restTotal, currency, rest[0]!.dueDate.slice(0, 7)),
          })}
        </Link>
      )}
    </section>
  );
}
