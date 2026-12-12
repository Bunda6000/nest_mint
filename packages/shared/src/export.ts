import type { IncomeResponse } from './income.js';
import type { TransactionResponse } from './transactions.js';

/** Everything a person can download about their own money: their expenses and their income. */
export interface ExportResponse {
  /** When the file was made, ISO 8601. */
  exportedAt: string;
  /** The currency every amount is in, e.g. "EUR". Amounts are in hundredths. */
  currency: string;
  transactions: TransactionResponse[];
  income: IncomeResponse[];
}
