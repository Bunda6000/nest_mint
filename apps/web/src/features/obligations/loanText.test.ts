import { describe, expect, it } from 'vitest';
import {
  describeExtraPayment,
  describeLoan,
  estimateStillOwed,
  formatRateBp,
  parseRatePercent,
} from './loanText';

describe('parseRatePercent', () => {
  it.each([
    ['4.5', 450],
    ['4,5', 450],
    ['6', 600],
    ['0', 0],
    ['3.75', 375],
    ['  6.00 % ', 600],
    ['100', 10_000],
    ['0.05', 5],
    ['7.', 700],
  ])('reads %s as %i basis points', (text, basisPoints) => {
    expect(parseRatePercent(text)).toEqual({ status: 'ok', basisPoints });
  });

  it('says empty for an empty box', () => {
    expect(parseRatePercent('  ')).toEqual({ status: 'empty' });
  });

  it('refuses more than two decimals instead of rounding', () => {
    expect(parseRatePercent('4.567')).toMatchObject({ status: 'invalid' });
  });

  it('refuses text, negatives and more than 100', () => {
    expect(parseRatePercent('abc')).toMatchObject({ status: 'invalid' });
    expect(parseRatePercent('-1')).toMatchObject({ status: 'invalid' });
    expect(parseRatePercent('100.01')).toMatchObject({ status: 'invalid' });
    expect(parseRatePercent('101')).toMatchObject({ status: 'invalid' });
  });
});

describe('formatRateBp', () => {
  it('drops needless zeros', () => {
    expect(formatRateBp(450)).toBe('4.5 %');
    expect(formatRateBp(600)).toBe('6 %');
    expect(formatRateBp(0)).toBe('0 %');
    expect(formatRateBp(375)).toBe('3.75 %');
  });
});

describe('describeLoan', () => {
  it('names the type, the principal and the rate', () => {
    expect(
      describeLoan({
        loanType: 'housing',
        principalMinor: 300_000_000,
        annualRateBp: 350,
        rateChanges: [],
        extraPayments: [],
      }),
    ).toBe('Home loan · MKD 3,000,000 borrowed · 3.5 % a year');
  });
});

const simpleLoan = (over: object = {}) => ({
  expectedAmountMinor: 1_000_000,
  startMonth: '2026-01',
  endMonth: '2026-12',
  loan: {
    loanType: 'housing' as const,
    principalMinor: 12_000_000,
    annualRateBp: 0,
    rateChanges: [],
    extraPayments: [],
    ...over,
  },
});

describe('estimateStillOwed', () => {
  it("is what is left after this month's payment", () => {
    expect(estimateStillOwed(simpleLoan(), '2026-05')).toBe(7_000_000);
  });

  it('takes extra payments into account', () => {
    const extra = [
      { id: 'e1', paidOn: '2026-03-10', amountMinor: 2_000_000, kind: 'extra' as const },
    ];
    expect(estimateStillOwed(simpleLoan({ extraPayments: extra }), '2026-05')).toBe(5_000_000);
  });

  it('is null for a bill, a paid off loan and a loan that is over', () => {
    expect(estimateStillOwed({ ...simpleLoan(), loan: null }, '2026-05')).toBeNull();
    const payoff = [
      { id: 'p', paidOn: '2026-04-01', amountMinor: 8_000_000, kind: 'payoff' as const },
    ];
    expect(estimateStillOwed(simpleLoan({ extraPayments: payoff }), '2026-05')).toBeNull();
    expect(estimateStillOwed(simpleLoan(), '2026-12')).toBeNull();
  });
});

describe('describeExtraPayment', () => {
  it('names an extra payment and a payoff', () => {
    expect(
      describeExtraPayment({
        id: 'a',
        paidOn: '2026-05-10',
        amountMinor: 2_000_000,
        kind: 'extra',
      }),
    ).toBe('Extra MKD 20,000 on 2026-05-10');
    expect(
      describeExtraPayment({
        id: 'b',
        paidOn: '2026-11-05',
        amountMinor: 9_000_000,
        kind: 'payoff',
      }),
    ).toBe('Paid off on 2026-11-05 with MKD 90,000');
  });
});
