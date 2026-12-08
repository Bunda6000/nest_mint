import type { ForecastResponse, HistoryMonthResponse } from '@pennypeak/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { formatMoney } from '../../money';
import { SavingsTrend } from '../charts/SavingsTrend';
import { formatMonth } from '../spending/months';
import { ScenarioPanel } from './ScenarioPanel';
import { AskCoach } from './AskCoach';
import { type IdeaPreset, SavingsIdeas } from './SavingsIdeas';

const HORIZONS = [3, 6, 12, 24] as const;

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: ForecastResponse };

/** Phase 3: where the money goes if things stay as they are, for 3, 6, 12 or 24 months. */
export function ForecastPage() {
  const { authedGet } = useAuth();
  const { t } = useT();
  const [months, setMonths] = useState<number>(12);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const fromCoach = useLocation().state as Partial<IdeaPreset> | null;
  const [preset, setPreset] = useState<{ key: number; value: IdeaPreset } | null>(() =>
    typeof fromCoach?.categoryId === 'string' && typeof fromCoach.amountMinor === 'number'
      ? { key: 1, value: { categoryId: fromCoach.categoryId, amountMinor: fromCoach.amountMinor } }
      : null,
  );

  useEffect(() => {
    let active = true;
    authedGet<ForecastResponse>(`/forecast?months=${months}`)
      .then((data) => active && setLoad({ status: 'ready', data }))
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, months, attempt]);

  const data = load.status === 'ready' ? load.data : null;
  const money = (mkd: number) => formatMoney(mkd);
  const chartMonths: HistoryMonthResponse[] =
    data?.forecast.months.map((m) => ({
      month: m.month,
      incomeMinor: m.incomeMinor,
      expensesMinor: m.expensesMinor,
      netMinor: m.netMinor,
      cumulativeNetMinor: m.cumulativeNetMinor,
      savingsRate: m.incomeMinor === 0 ? null : m.netMinor / m.incomeMinor,
    })) ?? [];

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4">
      <Link to="/" className="text-emerald-700 underline">
        {t('forecast.home')}
      </Link>
      <h1 className="mt-2 font-display text-xl font-bold sm:text-2xl">{t('forecast.title')}</h1>

      <div role="group" aria-label={t('forecast.horizons')} className="mt-3 flex gap-2">
        {HORIZONS.map((h) => (
          <button
            key={h}
            type="button"
            aria-pressed={months === h}
            onClick={() => {
              setLoad({ status: 'loading' });
              setMonths(h);
            }}
            className={`rounded-xl border px-3 py-1.5 text-sm ${months === h ? 'border-emerald-700 bg-emerald-50' : 'border-gray-300'}`}
          >
            {t('forecast.months', { n: h })}
          </button>
        ))}
      </div>

      {load.status === 'loading' && (
        <p role="status" className="mt-4 text-gray-600">
          {t('forecast.calculating')}
        </p>
      )}
      {load.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          <LoadErrorText message="forecast.loadError" />{' '}
          <button
            type="button"
            className="ml-1 inline-flex min-h-10 items-center rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {t('home.tryAgain')}
          </button>
        </p>
      )}

      {data && (
        <>
          <div className="mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm p-4 text-sm">
            <p>
              {t('forecast.summaryA', { months })}{' '}
              <strong>{money(data.forecast.totalNetMinor)}</strong>
              {data.forecast.endBalanceMinor !== null && (
                <>
                  {t('forecast.summaryB')} <strong>{money(data.forecast.endBalanceMinor)}</strong>
                </>
              )}
              .
            </p>
            <p className="mt-2 text-gray-600">
              {t('forecast.basisA', {
                income: money(data.forecast.totalIncomeMinor),
                usual: money(data.usualExpensesMinor),
              })}
              {data.basedOnMonths.length > 0
                ? t('forecast.basisAverage', {
                    months: data.basedOnMonths.map((m) => formatMonth(m)).join(', '),
                  })
                : t('forecast.basisNone')}
              .
              {data.startingBalanceMinor === null
                ? t('forecast.balanceNone')
                : t('forecast.balanceFrom', { month: formatMonth(data.startingBalanceFrom!) })}
            </p>
          </div>

          <div className="mt-4">
            <SavingsTrend months={chartMonths} month={chartMonths.at(-1)?.month ?? '2026-01'} />
          </div>

          <AskCoach />

          <SavingsIdeas onTry={(value) => setPreset({ key: (preset?.key ?? 0) + 1, value })} />

          <ScenarioPanel key={preset?.key ?? 0} months={months} preset={preset?.value} />
        </>
      )}
    </section>
  );
}
