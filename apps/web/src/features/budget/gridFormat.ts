import type { BudgetCellResponse } from '@nestmint/shared';
import { currentLocale } from '../../i18n/language';

const MINUS = '−';
const whole = () => new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 0 });

/**
 * An amount for a grid cell: whole numbers without a unit (the currency is named above the grid),
 * "–" for nothing.
 */
export function gridAmount(amount: number): string {
  if (amount === 0) return '–';
  const text = whole().format(Math.abs(amount));
  return amount < 0 ? `${MINUS}${text}` : text;
}

/** Spent more than planned. A group without a plan is never over it. */
export function isOverPlan(cell: BudgetCellResponse): boolean {
  return cell.plannedMinor !== null && cell.actualMinor > cell.plannedMinor;
}
