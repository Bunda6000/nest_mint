import type { ForecastResponse, HistoryMonthResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { type Currency, useCurrency } from '../home/currency';
import { formatAmount } from '../home/kpi';
import { SavingsTrend } from '../charts/SavingsTrend';
import { currentMonth, formatMonth } from '../spending/months';
import { ScenarioPanel } from './ScenarioPanel';
import { AskCoach } from './AskCoach';
import { type IdeaPreset, SavingsIdeas } from './SavingsIdeas';

const HORIZONS = [3, 6, 12, 24] as const;
const CURRENCIES: Currency[] = ['EUR', 'MKD'];

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: ForecastResponse };

/** Phase 3: where the money goes if things stay as they are, for 3, 6, 12 or 24 months. */
export function ForecastPage() {
  const { authedGet } = useAuth();
  const { t } = useT();
  const [currency, setCurrency] = useCurrency();
  const [months, setMonths] = useState<number>(12);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const fromCoach = useLocation().state as Partial<IdeaPreset> | null;
  const [preset, setPreset] = useState<{ key: number; value: IdeaPreset } | null>(() =>
    typeof fromCoach?.categoryId === 'string' && typeof fromCoach.amountMkd === 'number'
      ? { key: 1, value: { categoryId: fromCoach.categoryId, amountMkd: fromCoach.amountMkd } }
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
  const money = (mkd: number) => formatAmount(mkd, currency, currentMonth());
  const chartMonths: HistoryMonthResponse[] =
    data?.forecast.months.map((m) => ({
      month: m.month,
      incomeMkd: m.incomeMkd,
      expensesMkd: m.expensesMkd,
      netMkd: m.netMkd,
      cumulativeNetMkd: m.cumulativeNetMkd,
      savingsRate: m.incomeMkd === 0 ? null : m.netMkd / m.incomeMkd,
    })) ?? [];

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4">
      <Link to="/" className="text-emerald-700 underline">
        {t('forecast.home')}
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold">{t('forecast.title')}</h1>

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

      <div role="group" aria-label={t('home.currency')} className="mt-2 flex gap-2">
        {CURRENCIES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={currency === option}
            onClick={() => setCurrency(option)}
            className="rounded-full border border-gray-200 bg-white px-3 py-1 text-sm text-gray-700 aria-pressed:border-emerald-700 aria-pressed:bg-emerald-700 aria-pressed:text-white"
          >
            {option}
          </button>
        ))}
      </div>

      {load.status === 'loading' && (
        <p role="status" className="mt-4 text-gray-500">
          {t('forecast.calculating')}
        </p>
      )}
      {load.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          <LoadErrorText message="forecast.loadError" />{' '}
          <button type="button" className="underline" onClick={() => setAttempt((n) => n + 1)}>
            {t('home.tryAgain')}
          </button>
        </p>
      )}

      {data && (
        <>
          <div className="mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm p-4 text-sm">
            <p>
              {t('forecast.summaryA', { months })}{' '}
              <strong>{money(data.forecast.totalNetMkd)}</strong>
              {data.forecast.endBalanceMkd !== null && (
                <>
                  {t('forecast.summaryB')} <strong>{money(data.forecast.endBalanceMkd)}</strong>
                </>
              )}
              .
            </p>
            <p className="mt-2 text-gray-600">
              {t('forecast.basisA', {
                income: money(data.forecast.totalIncomeMkd),
                usual: money(data.usualExpensesMkd),
              })}
              {data.basedOnMonths.length > 0
                ? t('forecast.basisAverage', {
                    months: data.basedOnMonths.map((m) => formatMonth(m)).join(', '),
                  })
                : t('forecast.basisNone')}
              .
              {data.startingBalanceMkd === null
                ? t('forecast.balanceNone')
                : t('forecast.balanceFrom', { month: formatMonth(data.startingBalanceFrom!) })}
            </p>
          </div>

          <div className="mt-4">
            <SavingsTrend
              months={chartMonths}
              currency={currency}
              month={chartMonths.at(-1)?.month ?? '2026-01'}
            />
          </div>

          <AskCoach />

          <SavingsIdeas
            currency={currency}
            onTry={(value) => setPreset({ key: (preset?.key ?? 0) + 1, value })}
          />

          <ScenarioPanel
            key={preset?.key ?? 0}
            months={months}
            preset={preset?.value}
            currency={currency}
          />
        </>
      )}
    </section>
  );
}
