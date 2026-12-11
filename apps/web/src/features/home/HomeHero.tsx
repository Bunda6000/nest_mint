import type { BudgetGridResponse } from '@pennypeak/shared';
import { useEffect, useState } from 'react';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { formatMonth } from '../spending/months';
import { formatMoney } from '../../money';
import { type PaceStatus, spendPace } from './pace';

const barClass: Record<PaceStatus, string> = {
  'on-track': 'bg-emerald-600',
  ahead: 'bg-amber-500',
  over: 'bg-red-600',
};

interface HomeHeroProps {
  month: string;
  /** The month's net (income − expenses) in hundredths, once loaded. */
  netMinor: number | null;
}

/** The big number of the page: what is left to spend this month, with the pace of spending under it. */
export function HomeHero({ month, netMinor }: HomeHeroProps) {
  const { authedGet } = useAuth();
  const { t } = useT();
  const [grid, setGrid] = useState<BudgetGridResponse | null>(null);
  const year = month.slice(0, 4);

  useEffect(() => {
    let active = true;
    authedGet<BudgetGridResponse>(`/budget?year=${year}`)
      .then((response) => active && setGrid(response))
      // Without a plan the hero falls back to the net; it never blocks the page.
      .catch(() => active && setGrid(null));
    return () => {
      active = false;
    };
  }, [authedGet, year]);

  const cell = grid?.expenses[Number(month.slice(5, 7)) - 1];
  const pace = cell ? spendPace(cell.plannedMinor, cell.actualMinor, month) : null;

  if (!pace) {
    if (netMinor === null) return null;
    return (
      <div
        data-testid="home-hero"
        className="pp-hero rounded-2xl bg-emerald-900 p-4 sm:p-5 text-white shadow-sm lg:col-span-1"
      >
        <p className="text-sm text-emerald-50/80">{t('home.netMonth')}</p>
        <p className="font-display mt-1 text-3xl font-bold sm:text-4xl">{formatMoney(netMinor)}</p>
      </div>
    );
  }

  const closed = pace.monthShare >= 1;
  const left = pace.plannedMinor - pace.spentMinor;
  const spent = Math.min(pace.spentShare, 1) * 100;
  const marker = pace.monthShare * 100;
  const fmt = (mkd: number) => formatMoney(mkd);

  const label = closed ? t('home.kept', { month: formatMonth(month) }) : t('home.left');
  const big = closed ? (netMinor === null ? null : fmt(netMinor)) : fmt(Math.abs(left));
  const projected = pace.monthShare > 0 ? Math.round(pace.spentMinor / pace.monthShare) : null;

  let summary: string;
  if (closed) {
    summary = t('home.hero.spentOf', {
      spent: fmt(pace.spentMinor),
      planned: fmt(pace.plannedMinor),
    });
  } else if (left < 0) {
    summary = t('home.hero.overBy', {
      spent: fmt(pace.spentMinor),
      over: fmt(-left),
      planned: fmt(pace.plannedMinor),
    });
  } else if (projected !== null) {
    summary = t('home.hero.project', {
      projected: fmt(projected),
      planned: fmt(pace.plannedMinor),
    });
  } else {
    summary = t('home.hero.spentOf', {
      spent: fmt(pace.spentMinor),
      planned: fmt(pace.plannedMinor),
    });
  }

  return (
    <div
      role="group"
      aria-label={t('home.pace')}
      data-testid="home-hero"
      className="pp-hero rounded-2xl bg-emerald-900 p-4 sm:p-5 text-white shadow-sm"
    >
      <p className="text-sm text-emerald-50/80">
        {!closed && left < 0 ? t('home.leftOver') : label}
      </p>
      {big !== null && <p className="font-display mt-1 text-3xl font-bold sm:text-4xl">{big}</p>}
      <div className="relative mt-4 h-2.5 rounded-full bg-white/20">
        <div
          role="progressbar"
          aria-label={t('home.pace')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(spent)}
          className={`h-2.5 rounded-full ${barClass[pace.status]}`}
          style={{ width: `${spent}%` }}
        />
        <span
          data-testid="month-marker"
          aria-hidden="true"
          className="absolute -top-1 h-4.5 w-0.5 bg-white"
          style={{ left: `${marker}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-emerald-50/80">
        {t('home.spentPct', { n: Math.round(pace.spentShare * 100) })}
        {' · '}
        {closed
          ? t('home.monthClosed')
          : t(`home.pace.${pace.status}`, {
              spent: String(Math.round(pace.spentShare * 100)),
              gone: String(Math.round(pace.monthShare * 100)),
            })}
      </p>
      <p data-testid="pace-status" data-status={pace.status} className="mt-2 text-sm">
        <span className="font-medium">{t(`home.hero.${closed ? 'closed' : pace.status}`)}</span>{' '}
        {summary}
      </p>
    </div>
  );
}
