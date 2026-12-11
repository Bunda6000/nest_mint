/** Untracked spending above this share of the period's income raises the alert (NM-31). */
export const UNTRACKED_ALERT_SHARE = 0.1;

export interface BalanceCheckInInput {
  /** What the main account held at the start of the period; may be negative (overdraft). */
  openingMinor: number;
  /** Income of the period, from the schedule. */
  incomeMinor: number;
  /** Expenses of the period, cash withdrawals included. */
  expensesMinor: number;
  /** What the main account really holds at the end of the period, from the bank. */
  closingMinor: number;
}

export interface BalanceCheckInResult {
  /** opening + income − expenses: what the books say the account should hold. */
  expectedMinor: number;
  /**
   * expected − closing. Positive: money left the account that was never recorded (untracked
   * spending). Negative: more money than the books explain (income not recorded).
   */
  untrackedMinor: number;
  /** Untracked spending is more than 10 % of the income (a month without income: any at all). */
  alert: boolean;
}

function assertWhole(value: number, name: string): void {
  if (!Number.isInteger(value))
    throw new RangeError(`${name} must be a whole number of hundredths`);
}

/** Balance check-in: reconciles the books with the real balance of the main salary account. */
export function balanceCheckIn(input: BalanceCheckInInput): BalanceCheckInResult {
  const { openingMinor, incomeMinor, expensesMinor, closingMinor } = input;
  assertWhole(openingMinor, 'openingMinor');
  assertWhole(incomeMinor, 'incomeMinor');
  assertWhole(expensesMinor, 'expensesMinor');
  assertWhole(closingMinor, 'closingMinor');
  if (incomeMinor < 0 || expensesMinor < 0) {
    throw new RangeError('incomeMinor and expensesMinor must not be negative');
  }
  const expectedMinor = openingMinor + incomeMinor - expensesMinor;
  const untrackedMinor = expectedMinor - closingMinor;
  // Compared as integers (untracked × 10 > income) so no rounding can tip the result.
  return { expectedMinor, untrackedMinor, alert: untrackedMinor * 10 > incomeMinor };
}
