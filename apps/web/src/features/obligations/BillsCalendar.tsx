import type { BillResponse, BillStatus, BillsResponse } from '@nestmint/shared';
import { useEffect, useState } from 'react';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { formatMonth } from '../spending/months';
import { calendarCells } from './calendar';

const DOT: Record<BillStatus, string> = {
  paid: 'bg-emerald-700',
  due: 'bg-orange-600',
  overdue: 'bg-red-700',
};

/** The month at a glance: each day with bills shows a dot (paid, due or overdue). */
export function BillsCalendar({ today, refreshKey }: { today: string; refreshKey: number }) {
  const { authedGet } = useAuth();
  const { t, language } = useT();
  const month = today.slice(0, 7);
  const [bills, setBills] = useState<BillResponse[]>([]);

  useEffect(() => {
    let active = true;
    authedGet<BillsResponse>(`/bills?month=${month}&asOf=${today}`)
      .then((data) => active && setBills(data.bills))
      .catch(() => undefined); // the calendar is a bonus view: the list below still works
    return () => {
      active = false;
    };
  }, [authedGet, month, today, refreshKey]);

  const cells = calendarCells(month, bills, today);
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(language === 'mk' ? 'mk' : 'en', {
      weekday: 'short',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, 5, 1 + i))),
  ); // 1 June 2026 is a Monday

  return (
    <section
      aria-label={t('bills.calendar')}
      className="mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm p-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold">{formatMonth(month)}</h2>
        <div className="flex gap-3 text-xs text-gray-600">
          {(['paid', 'due', 'overdue'] as const).map((status) => (
            <span key={status} className="flex items-center gap-1">
              <span className={`size-2 rounded-full ${DOT[status]}`} aria-hidden="true" />
              {t(`bills.legend.${status}`)}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-xs text-gray-500" aria-hidden>
        {weekdays.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, index) =>
          cell.day === null ? (
            <div key={index} />
          ) : (
            <div
              key={index}
              data-testid={`day-${cell.day}`}
              data-status={cell.status ?? ''}
              data-today={cell.isToday ? 'true' : undefined}
              aria-label={
                cell.billCount > 0
                  ? t('bills.dayBills', {
                      day: cell.day,
                      count: cell.billCount,
                      status: t(`bills.legend.${cell.status!}`),
                    })
                  : undefined
              }
              className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-sm ${
                cell.isToday
                  ? 'border-2 border-emerald-700 font-semibold'
                  : 'border border-transparent'
              }`}
            >
              <span>{cell.day}</span>
              <span
                className={`size-1.5 rounded-full ${cell.status ? DOT[cell.status] : 'bg-transparent'}`}
                aria-hidden="true"
              />
            </div>
          ),
        )}
      </div>
    </section>
  );
}
