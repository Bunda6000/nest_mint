import type { BudgetCellResponse } from '@pennypeak/shared';
import { currentLocale } from '../../i18n/language';

const MINUS = '−';
const plain = () =>
  new Intl.NumberFormat(currentLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    trailingZeroDisplay: 'stripIfInteger',
  });

/**
 * An amount for a grid cell (hundredths in, plain number out) without a unit (the currency is named above the grid),
 * "–" for nothing.
 */
export function gridAmount(amount: number): string {
  if (amount === 0) return '–';
  const text = plain().format(Math.abs(amount) / 100);
  return amount < 0 ? `${MINUS}${text}` : text;
}

/** Spent more than planned. A group without a plan is never over it. */
export function isOverPlan(cell: BudgetCellResponse): boolean {
  return cell.plannedMinor !== null && cell.actualMinor > cell.plannedMinor;
}
