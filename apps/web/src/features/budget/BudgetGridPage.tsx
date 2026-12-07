import type { BudgetGridResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { type Currency, useCurrency } from '../home/currency';
import { currentMonth } from '../spending/months';
import { GridTable } from './GridTable';

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; grid: BudgetGridResponse };

const CURRENCIES: Currency[] = ['EUR', 'MKD'];
const FIRST_YEAR = 2000;

/** NM-27b: the year at a glance, groups by twelve months, planned against actual. */
export function BudgetGridPage() {
  const { authedGet } = useAuth();
  const { t } = useT();
  const thisYear = Number(currentMonth().slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [currency, setCurrency] = useCurrency();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    authedGet<BudgetGridResponse>(`/budget?year=${year}`)
      .then((grid) => active && setLoad({ status: 'ready', grid }))
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, year, attempt]);

  function goTo(next: number) {
    setLoad({ status: 'loading' });
    setYear(next);
  }

  return (
    <section className="mx-auto max-w-6xl p-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">{t('grid.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('grid.intro')}</p>
        </div>
        <Link to="/" className="text-sm text-emerald-700 underline">
          {t('grid.home')}
        </Link>
      </header>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t('grid.prevYear')}
            onClick={() => goTo(year - 1)}
            disabled={year <= FIRST_YEAR}
            className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-40"
          >
            ◀
          </button>
          <h2 aria-live="polite" className="min-w-16 text-center text-lg font-medium">
            {year}
          </h2>
          <button
            type="button"
            aria-label={t('grid.nextYear')}
            onClick={() => goTo(year + 1)}
            disabled={year >= thisYear}
            className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-40"
          >
            ▶
          </button>
        </div>
        <div role="group" aria-label={t('grid.currency')} className="flex gap-2">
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

      {load.status === 'loading' && (
        <p className="mt-6 text-gray-500" role="status">
          {t('home.loading')}
        </p>
      )}

      {load.status === 'error' && (
        <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>
            <LoadErrorText message="grid.loadError" />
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
          <GridTable grid={load.grid} currency={currency} />
          <p className="mt-3 text-xs text-gray-500">
            {t('grid.note', { unit: currency === 'EUR' ? t('grid.euros') : t('grid.denars') })}
          </p>
        </>
      )}
    </section>
  );
}
