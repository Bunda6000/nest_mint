import { type CurrencyCode, DEFAULT_CURRENCY } from '@pennypeak/shared';
import { deviceLanguages, type Language } from './i18n/language';

/** Euro countries, by region code. */
const EURO = new Set([
  'AT',
  'BE',
  'CY',
  'DE',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PT',
  'SI',
  'SK',
  'ME',
  'XK',
]);

/** Regions whose own currency the app offers. */
const BY_REGION: Record<string, CurrencyCode> = {
  MK: 'MKD',
  US: 'USD',
  GB: 'GBP',
  JP: 'JPY',
  CN: 'CNY',
  AU: 'AUD',
  CA: 'CAD',
  CH: 'CHF',
  LI: 'CHF',
  HK: 'HKD',
  SG: 'SGD',
};

/** A language with no region still says something: Macedonian means denars, German and French euros. */
const BY_LANGUAGE: Record<string, CurrencyCode> = { mk: 'MKD', de: 'EUR', fr: 'EUR' };

/**
 * The currency a new account most likely wants, from the phone's languages ("mk-MK" → MKD,
 * "de-AT" → EUR) and then the app's language. Only a first guess on the sign-up form (ADR-042).
 */
export function guessCurrency(
  wanted: readonly string[] = deviceLanguages(),
  appLanguage?: Language,
): CurrencyCode {
  for (const tag of wanted) {
    const region = tag.split(/[-_]/)[1]?.toUpperCase();
    if (!region) continue;
    if (EURO.has(region)) return 'EUR';
    const byRegion = BY_REGION[region];
    if (byRegion) return byRegion;
  }
  for (const tag of [...wanted, ...(appLanguage ? [appLanguage] : [])]) {
    const byLanguage = BY_LANGUAGE[tag.toLowerCase().split(/[-_]/)[0] ?? ''];
    if (byLanguage) return byLanguage;
  }
  return DEFAULT_CURRENCY;
}
