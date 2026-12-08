/**
 * Cash-view totals of one calendar month, by paid date. Amounts are in hundredths (minor units).
 */
export interface MonthSummaryResponse {
  /** "YYYY-MM". */
  month: string;
  /** Monthly salaries that run in the month plus one-off income received in it. */
  incomeMinor: number;
  /** Everything spent in the month, cash withdrawals included. */
  expensesMinor: number;
  /** Income minus expenses; negative when more was spent than came in. */
  netMinor: number;
  /** Net ÷ income as a fraction (0.25 = 25%); null when there was no income (shown as "—"). */
  savingsRate: number | null;
}
