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
import { amountChangeView, formatAmount, rateChangeView, type ChangeView } from './kpi';
import { KpiCard } from './KpiCard';
import { HomeHero } from './HomeHero';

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

function greetingKey() {
  const hour = new Date().getHours();
  return hour < 12
    ? 'home.greet.morning'
    : hour < 18
      ? 'home.greet.afternoon'
      : 'home.greet.evening';
}

export function HomePage() {
  const { state, authedGet } = useAuth();
  const { t } = useT();
  const name = state.status === 'authenticated' ? (state.user.displayName ?? state.user.email) : '';

  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const [currency, setCurrency] = useCurrency();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Phones show one lower section at a time; bills are what needs doing, so they open first.
  const [tab, setTab] = useState<HomeTab>('bills');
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

  /** The short change line of a card: "▲ +€120 vs Nov", nothing when there is no change to show. */
  const vs = (view: ChangeView | null): ChangeView | undefined =>
    view && view.direction !== 'none'
      ? {
          ...view,
          text: t('kpi.vs', { text: view.text, month: formatMonth(previousMonth).slice(0, 3) }),
        }
      : undefined;

  const comparison =
    load.status === 'ready' && hasData(load.previous)
      ? compareMonths(load.current, load.previous)
      : null;

  return (
    <section className="mx-auto max-w-md p-4 md:max-w-3xl md:p-6 xl:max-w-6xl">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{t(greetingKey(), { name })}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('home.stands', { month: formatMonth(month) })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t('home.prevMonth')}
            onClick={() => goTo(shiftMonth(month, -1))}
            className="rounded-xl border border-gray-300 bg-white px-3 py-1.5"
          >
            ◀
          </button>
          <h2 aria-live="polite" className="min-w-28 text-center text-base font-medium">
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
          <div role="group" aria-label={t('home.currency')} className="ml-1 flex gap-1">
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
        </div>
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <HomeHero
          month={month}
          currency={currency}
          netMkd={load.status === 'ready' ? load.current.net : null}
        />

        {load.status === 'ready' && (
          <div className="grid grid-cols-2 gap-3">
            <KpiCard
              label={t('home.income')}
              value={formatAmount(load.current.income, currency, month)}
              change={vs(
                comparison && amountChangeView('income', comparison.income, currency, month),
              )}
            />
            <KpiCard
              label={t('home.expenses')}
              value={formatAmount(load.current.expenses, currency, month)}
              change={vs(
                comparison && amountChangeView('expenses', comparison.expenses, currency, month),
              )}
            />
            <KpiCard
              label={t('home.net')}
              value={formatAmount(load.current.net, currency, month)}
              change={vs(comparison && amountChangeView('net', comparison.net, currency, month))}
            />
            <KpiCard
              label={t('home.savingsRate')}
              value={formatRate(load.current.savingsRate)}
              change={vs(comparison && rateChangeView(comparison.savingsRate))}
            />
          </div>
        )}
      </div>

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

      {load.status === 'ready' && !comparison && (
        <p className="mt-3 text-xs text-gray-500">
          {t('home.noDataToCompare', { month: formatMonth(previousMonth) })}
        </p>
      )}

      {load.status === 'ready' && !hasData(load.current) && (
        <p className="mt-3 text-sm text-gray-500">
          {t('home.nothingYet', { month: formatMonth(month) })}
        </p>
      )}

      <BalanceCheckInPanel key={month} month={month} />

      <HomeTabBar active={tab} onChange={setTab} />

      <div className="lg:mt-4 lg:grid lg:grid-cols-2 lg:gap-4">
        <HomePanel id="bills" active={tab}>
          <AttentionPanel currency={currency} onPaid={() => setAttempt((n) => n + 1)} />
        </HomePanel>

        <HomePanel id="health" active={tab}>
          <HealthScoreCard currency={currency} month={month} />
        </HomePanel>
      </div>

      {load.status === 'ready' && (
        <HomePanel id="trend" active={tab}>
          <ChartsSection key={`${month}-${attempt}`} month={month} currency={currency} />
        </HomePanel>
      )}

      <Link
        to="/expenses/new"
        aria-label={t('home.addExpense')}
        className="fixed right-4 bottom-20 z-30 flex min-h-12 items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 font-medium text-white shadow-lg hover:bg-emerald-800 lg:right-8 lg:bottom-8"
      >
        <span aria-hidden="true" className="text-xl leading-none">
          +
        </span>
        <span className="hidden sm:inline">{t('home.addExpense')}</span>
      </Link>
    </section>
  );
}
