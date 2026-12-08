import type { IncomeResponse } from '@pennypeak/shared';
import { formatDay } from '../../format';
import { getLanguage } from '../../i18n/language';
import { translate } from '../../i18n/translate';
import { formatMonth } from '../spending/months';

/** 1 → "1st", 2 → "2nd", 11 → "11th", 22 → "22nd". */
export function ordinal(n: number): string {
  if (getLanguage() === 'mk') return `${n}-ти`;
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  const suffix = ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suffix}`;
}

/** The line under an income's name: when it arrives and for how long. */
export function describeIncome(income: IncomeResponse): string {
  if (income.recurrence === 'one_off') {
    return translate(getLanguage(), 'inc.describeOneOff', {
      date: formatDay(income.receivedOn ?? ''),
    });
  }
  const language = getLanguage();
  const until = income.endMonth
    ? translate(language, 'inc.until', { month: formatMonth(income.endMonth) })
    : translate(language, 'inc.ongoing');
  return translate(language, 'inc.describeMonthly', {
    day: ordinal(income.payDay ?? 0),
    from: formatMonth(income.startMonth ?? ''),
    until,
  });
}
