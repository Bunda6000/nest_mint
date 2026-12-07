import { compareMonths, type MonthlySummary } from '@nestmint/finance-engine';
import { LoadErrorText } from '../../components/LoadErrorText';
import type { MonthSummaryResponse } from '@nestmint/shared';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { formatRate } from '../../format';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { ChartsSection } from '../charts/ChartsSection';
import { currentMonth, formatMonth, shiftMonth } from '../spending/months';
import { type Currency, useCurrency } from './currency';
import { AttentionPanel } from './AttentionPanel';
import { BalanceCheckInPanel } from './BalanceCheckInPanel';
import { HealthScoreCard } from './HealthScoreCard';
import { type HomeTab, HomePanel, HomeTabBar } from './HomeTabs';
import { amountChangeView, formatAmount, rateChangeView } from './kpi';
import { KpiCard } from './KpiCard';
import { SpendPaceCard } from './SpendPaceCard';

type Load =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; current: MonthlySummary; previous: MonthlySummary };

const toSummary = (response: MonthSummaryResponse): MonthlySummary => ({
  income: response.incomeMkd,
  expenses: response.expensesMkd,
  net: response.netMkd,
  savingsRate: response.savingsRate,
});

/** A month with neither income nor spending has nothing to compare with. */
const hasData = (summary: MonthlySummary) => summary.income > 0 || summary.expenses > 0;

const CURRENCIES: Currency[] = ['EUR', 'MKD'];

export function HomePage() {
  const { state, authedGet } = useAuth();
  const { t } = useT();
  const name = state.status === 'authenticated' ? (state.user.displayName ?? state.user.email) : '';

  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const [currency, setCurrency] = useCurrency();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Phones show one lower section at a time; health always has something to say, so it opens first.
  const [tab, setTab] = useState<HomeTab>('health');
  const previousMonth = shiftMonth(month, -1);

  useEffect(() => {
    let active = true;
    Promise.all([
      authedGet<MonthSummaryResponse>(`/summary?month=${month}`),
      authedGet<MonthSummaryResponse>(`/summary?month=${shiftMonth(month, -1)}`),
    ])
      .then(([current, previous]) => {
        if (active) {
          setLoad({
            status: 'ready',
            current: toSummary(current),
            previous: toSummary(previous),
          });
        }
      })
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, month, attempt]);

  function goTo(next: string) {
    setLoad({ status: 'loading' });
    setMonth(next);
  }

  const comparison =
    load.status === 'ready' && hasData(load.previous)
      ? compareMonths(load.current, load.previous)
      : null;

  return (
    <section className="mx-auto max-w-md p-4 md:max-w-3xl md:p-6 xl:max-w-5xl">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">NestMint</h1>
          <p className="mt-1 text-sm text-gray-500">{t('home.hello', { name })}</p>
        </div>
      </header>

      <div className="mt-6 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={t('home.prevMonth')}
          onClick={() => goTo(shiftMonth(month, -1))}
          className="rounded-xl border border-gray-300 bg-white px-3 py-1.5"
        >
          ◀
        </button>
        <h2 aria-live="polite" className="text-lg font-medium">
          {formatMonth(month)}
        </h2>
        <button
          type="button"
          aria-label={t('home.nextMonth')}
          onClick={() => goTo(shiftMonth(month, 1))}
          disabled={month >= thisMonth}
          className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-40"
        >
          ▶
        </button>
      </div>

      <div role="group" aria-label={t('home.currency')} className="mt-3 flex justify-center gap-2">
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

      <SpendPaceCard month={month} currency={currency} />

      <BalanceCheckInPanel key={month} month={month} />

      {load.status === 'loading' && (
        <p className="mt-6 text-gray-500" role="status">
          {t('home.loading')}
        </p>
      )}

      {load.status === 'error' && (
        <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>
            <LoadErrorText message="home.loadError" />
          </p>
          <button
            type="button"
            onClick={() => {
              setLoad({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
            className="mt-2 rounded-xl border border-red-300 px-3 py-1.5 hover:bg-red-100"
          >
            {t('home.tryAgain')}
          </button>
        </div>
      )}

      {load.status === 'ready' && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard
              label={t('home.income')}
              value={formatAmount(load.current.income, currency, month)}
              change={
                comparison
                  ? amountChangeView('income', comparison.income, currency, month)
                  : undefined
              }
            />
            <KpiCard
              label={t('home.expenses')}
              value={formatAmount(load.current.expenses, currency, month)}
              change={
                comparison
                  ? amountChangeView('expenses', comparison.expenses, currency, month)
                  : undefined
              }
            />
            <KpiCard
              label={t('home.net')}
              value={formatAmount(load.current.net, currency, month)}
              change={
                comparison ? amountChangeView('net', comparison.net, currency, month) : undefined
              }
            />
            <KpiCard
              label={t('home.savingsRate')}
              value={formatRate(load.current.savingsRate)}
              change={comparison ? rateChangeView(comparison.savingsRate) : undefined}
            />
          </div>
          <p className="mt-3 text-xs text-gray-500">
            {comparison
              ? t('home.comparedWith', { month: formatMonth(previousMonth) })
              : t('home.noDataToCompare', { month: formatMonth(previousMonth) })}
          </p>
          {!hasData(load.current) && (
            <p className="mt-3 text-sm text-gray-500">
              {t('home.nothingYet', { month: formatMonth(month) })}
            </p>
          )}
        </>
      )}

      <HomeTabBar active={tab} onChange={setTab} />

      <HomePanel id="bills" active={tab}>
        <AttentionPanel currency={currency} onPaid={() => setAttempt((n) => n + 1)} />
      </HomePanel>

      <HomePanel id="health" active={tab}>
        <HealthScoreCard currency={currency} month={month} />
      </HomePanel>

      {load.status === 'ready' && (
        <HomePanel id="trend" active={tab}>
          <ChartsSection key={`${month}-${attempt}`} month={month} currency={currency} />
        </HomePanel>
      )}

      <Link
        to="/expenses/new"
        className="mt-6 block min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-3 text-center font-medium text-white"
      >
        {t('home.addExpense')}
      </Link>
    </section>
  );
}
