/** An amount in hundredths of the user's currency (12.50 is 1250). Always an integer. */
export type Money = number;

export function assertMoney(value: number, field = 'amount'): Money {
  if (!Number.isInteger(value)) {
    throw new RangeError(`${field} must be an integer amount, got ${value}`);
  }
  return value;
}

/** A number of hundredths as plain text for sentences: 125000 → "1,250", 1250 → "12.50". */
export function formatMinor(minor: number): string {
  const units = minor / 100;
  const whole = Number.isInteger(units);
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(units);
}
