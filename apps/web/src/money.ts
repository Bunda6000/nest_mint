import { DEFAULT_CURRENCY, type CurrencyCode, isCurrencyCode } from '@nestmint/shared';
import { currentLocale } from './i18n/language';

let current: CurrencyCode = DEFAULT_CURRENCY;

/** The user's currency, set once after login and again when they change it in Settings (ADR-038). */
export function setCurrency(currency: CurrencyCode): void {
  // An unknown code (an older server answer, say) keeps the default rather than breaking every amount.
  current = isCurrencyCode(currency) ? currency : DEFAULT_CURRENCY;
}

export const getCurrency = (): CurrencyCode => current;

/**
 * An amount in the user's currency, e.g. 127088 → "$127,088" or "127.088 ден." depending on the
 * currency and language. The number is never converted: only the currency label differs.
 */
export function formatMoney(amount: number, locale = currentLocale()): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: current,
    maximumFractionDigits: 0,
  }).format(amount);
}
