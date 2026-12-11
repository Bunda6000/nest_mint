import type { CurrencyCode } from '@pennypeak/shared';
import { currentLocale } from './i18n/language';

/** "USD – US Dollar", named in the app's language. */
export function currencyName(code: CurrencyCode): string {
  try {
    const name = new Intl.DisplayNames(currentLocale(), { type: 'currency' }).of(code);
    return name ? `${code} – ${name}` : code;
  } catch {
    return code;
  }
}
