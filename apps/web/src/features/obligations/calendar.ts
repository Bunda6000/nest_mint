import type { BillResponse, BillStatus } from '@pennypeak/shared';

/** One square of the month grid. `day` is null for the padding before the 1st and after the last. */
export interface CalendarCell {
  day: number | null;
  date: string | null;
  isToday: boolean;
  /** The most pressing status among that day's bills: overdue, then due, then paid. */
  status: BillStatus | null;
  billCount: number;
}

const WORST: BillStatus[] = ['overdue', 'due', 'paid'];

/**
 * The cells of a month, weeks starting on Monday, padded with empty cells to whole weeks.
 * `month` is "YYYY-MM", `today` is "YYYY-MM-DD".
 */
export function calendarCells(
  month: string,
  bills: readonly BillResponse[],
  today: string,
): CalendarCell[] {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7; // Mon = 0

  const cells: CalendarCell[] = Array.from({ length: firstWeekday }, () => empty());
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const ofDay = bills.filter((bill) => bill.dueDate === date);
    const status = WORST.find((s) => ofDay.some((bill) => bill.status === s)) ?? null;
    cells.push({ day, date, isToday: date === today, status, billCount: ofDay.length });
  }
  while (cells.length % 7 !== 0) cells.push(empty());
  return cells;
}

function empty(): CalendarCell {
  return { day: null, date: null, isToday: false, status: null, billCount: 0 };
}
