import { describe, expect, it } from 'vitest';
import { balanceCheckIn } from './balance-check-in.js';

const input = (over: Partial<Parameters<typeof balanceCheckIn>[0]> = {}) => ({
  openingMinor: 50_000,
  incomeMinor: 127_088,
  expensesMinor: 100_000,
  closingMinor: 77_088,
  ...over,
});

describe('balanceCheckIn', () => {
  it('has nothing untracked when the books match the bank', () => {
    expect(balanceCheckIn(input())).toEqual({
      expectedMinor: 77_088,
      untrackedMinor: 0,
      alert: false,
    });
  });

  it('shows money that left the account unrecorded as positive untracked spending', () => {
    const result = balanceCheckIn(input({ closingMinor: 70_000 }));
    expect(result.untrackedMinor).toBe(7_088);
    expect(result.alert).toBe(false); // 5.6 % of the income
  });

  it('alerts above 10 % of the income and not at exactly 10 %', () => {
    // Income 100,000: 10,000 untracked is exactly 10 %, 10,001 is more.
    const base = { openingMinor: 0, incomeMinor: 100_000, expensesMinor: 0 };
    expect(balanceCheckIn({ ...base, closingMinor: 90_000 }).alert).toBe(false);
    expect(balanceCheckIn({ ...base, closingMinor: 89_999 }).alert).toBe(true);
  });

  it('shows more money than explained as a negative amount, without an alert', () => {
    const result = balanceCheckIn(input({ closingMinor: 90_000 }));
    expect(result.untrackedMinor).toBe(-12_912);
    expect(result.alert).toBe(false);
  });

  it('alerts on any untracked spending in a month without income', () => {
    expect(
      balanceCheckIn({
        openingMinor: 10_000,
        incomeMinor: 0,
        expensesMinor: 0,
        closingMinor: 9_999,
      }).alert,
    ).toBe(true);
    expect(
      balanceCheckIn({
        openingMinor: 10_000,
        incomeMinor: 0,
        expensesMinor: 0,
        closingMinor: 10_000,
      }).alert,
    ).toBe(false);
  });

  it('allows an overdraft balance', () => {
    expect(
      balanceCheckIn(input({ openingMinor: -5_000, closingMinor: 22_088 })).untrackedMinor,
    ).toBe(0);
  });

  it('refuses fractions and negative income or expenses', () => {
    expect(() => balanceCheckIn(input({ closingMinor: 1.5 }))).toThrow(RangeError);
    expect(() => balanceCheckIn(input({ incomeMinor: -1 }))).toThrow(RangeError);
    expect(() => balanceCheckIn(input({ expensesMinor: -1 }))).toThrow(RangeError);
  });
});
