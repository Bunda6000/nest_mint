import { lastDayOfMonth } from '../spending/months';

export type PaceStatus = 'on-track' | 'ahead' | 'over';

/** How the month's spending compares with its plan and with how much of the month has passed. */
export interface SpendPace {
  plannedMinor: number;
  spentMinor: number;
  /** Spent ÷ planned, can pass 1. */
  spentShare: number;
  /** Days gone ÷ days in the month, from 0 to 1. */
  monthShare: number;
  status: PaceStatus;
}

/** Spending may run this far ahead of the calendar before it is called "ahead of pace". */
const TOLERANCE = 0.05;

/** The share of `month` ("YYYY-MM") gone by `today`: a past month is all gone, a future one not started. */
export function monthShare(month: string, today: Date): number {
  const days = Number(lastDayOfMonth(month).slice(8));
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  if (month < thisMonth) return 1;
  if (month > thisMonth) return 0;
  return today.getDate() / days;
}

/** Null when nothing is planned: there is no pace to judge against. Amounts are in hundredths. */
export function spendPace(
  plannedMinor: number | null,
  spentMinor: number,
  month: string,
  today: Date = new Date(),
): SpendPace | null {
  if (plannedMinor === null || plannedMinor <= 0) return null;
  const spentShare = spentMinor / plannedMinor;
  const gone = monthShare(month, today);
  const status: PaceStatus =
    spentShare > 1 ? 'over' : spentShare > gone + TOLERANCE ? 'ahead' : 'on-track';
  return { plannedMinor, spentMinor, spentShare, monthShare: gone, status };
}
