import type { BudgetGridResponse } from '@nestmint/shared';
import { useEffect, useState } from 'react';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import type { Currency } from './currency';
import { formatAmount } from './kpi';
import { type PaceStatus, spendPace } from './pace';

const barClass: Record<PaceStatus, string> = {
  'on-track': 'bg-emerald-600',
  ahead: 'bg-amber-500',
  over: 'bg-red-600',
};

interface SpendPaceCardProps {
  month: string;
  currency: Currency;
}

/** Spent so far against the month's plan, with a marker for how much of the month has passed. */
export function SpendPaceCard({ month, currency }: SpendPaceCardProps) {
  const { authedGet } = useAuth();
  const { t } = useT();
  const [grid, setGrid] = useState<BudgetGridResponse | null>(null);
  const year = month.slice(0, 4);

  useEffect(() => {
    let active = true;
    authedGet<BudgetGridResponse>(`/budget?year=${year}`)
      .then((response) => active && setGrid(response))
      // The pace is a nicety on top of the numbers below it; without it the card just stays away.
      .catch(() => active && setGrid(null));
    return () => {
      active = false;
    };
  }, [authedGet, year]);

  const cell = grid?.expenses[Number(month.slice(5, 7)) - 1];
  const pace = cell ? spendPace(cell.plannedMkd, cell.actualMkd, month) : null;
  if (!pace) return null;

  const spent = Math.min(pace.spentShare, 1) * 100;
  const marker = pace.monthShare * 100;
  return (
    <div
      role="group"
      aria-label={t('home.pace')}
      className="mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm p-4"
    >
      <p className="text-sm text-gray-500">{t('home.pace')}</p>
      <p className="text-lg font-semibold">
        {t('home.paceOf', {
          spent: formatAmount(pace.spentMkd, currency, month),
          planned: formatAmount(pace.plannedMkd, currency, month),
        })}
      </p>
      <div className="relative mt-3 h-3 rounded-full bg-gray-100">
        <div
          role="progressbar"
          aria-label={t('home.pace')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(spent)}
          className={`h-3 rounded-full ${barClass[pace.status]}`}
          style={{ width: `${spent}%` }}
        />
        <span
          data-testid="month-marker"
          aria-hidden="true"
          className="absolute -top-1 h-5 w-0.5 bg-gray-700"
          style={{ left: `${marker}%` }}
        />
      </div>
      <p data-testid="pace-status" data-status={pace.status} className="mt-2 text-sm text-gray-600">
        {t(`home.pace.${pace.status}`, {
          spent: String(Math.round(pace.spentShare * 100)),
          gone: String(Math.round(pace.monthShare * 100)),
        })}
      </p>
    </div>
  );
}
