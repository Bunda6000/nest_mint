import { z } from 'zod';

/** The currencies a person can pick: USD, EUR and the other most traded ones, plus MKD (ADR-038). */
export const CURRENCY_CODES = [
  'USD',
  'EUR',
  'JPY',
  'GBP',
  'CNY',
  'AUD',
  'CAD',
  'CHF',
  'HKD',
  'SGD',
  'MKD',
] as const;

export type CurrencyCode = (typeof CURRENCY_CODES)[number];

/** What a new account starts with. */
export const DEFAULT_CURRENCY: CurrencyCode = 'USD';

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  typeof value === 'string' && (CURRENCY_CODES as readonly string[]).includes(value);

/** PUT /me/currency. Only the label of the amounts changes, never the numbers. */
export const updateCurrencySchema = z.object({ currency: z.enum(CURRENCY_CODES) });
export type UpdateCurrencyData = z.output<typeof updateCurrencySchema>;
