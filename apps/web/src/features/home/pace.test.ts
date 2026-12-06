import { describe, expect, it } from 'vitest';
import { monthShare, spendPace } from './pace';

const sixthOfDecember = new Date(2026, 11, 6);

describe('monthShare', () => {
  it('is the days gone over the days in the current month', () => {
    expect(monthShare('2026-12', sixthOfDecember)).toBeCloseTo(6 / 31);
  });
  it('is 1 for a past month and 0 for a future one', () => {
    expect(monthShare('2026-11', sixthOfDecember)).toBe(1);
    expect(monthShare('2027-01', sixthOfDecember)).toBe(0);
  });
  it('knows a leap February', () => {
    expect(monthShare('2028-02', new Date(2028, 1, 29))).toBe(1);
  });
});

describe('spendPace', () => {
  it('has no pace when nothing is planned', () => {
    expect(spendPace(null, 5_000, '2026-12', sixthOfDecember)).toBeNull();
    expect(spendPace(0, 5_000, '2026-12', sixthOfDecember)).toBeNull();
  });
  it('is on track when spending keeps up with the calendar', () => {
    const pace = spendPace(100_000, 19_000, '2026-12', sixthOfDecember);
    expect(pace?.status).toBe('on-track');
    expect(pace?.spentShare).toBeCloseTo(0.19);
  });
  it('is ahead when spending runs well before the calendar', () => {
    expect(spendPace(100_000, 34_000, '2026-12', sixthOfDecember)?.status).toBe('ahead');
  });
  it('is over once the plan is passed, even at month end', () => {
    expect(spendPace(100_000, 100_001, '2026-11', sixthOfDecember)?.status).toBe('over');
    expect(spendPace(100_000, 100_000, '2026-11', sixthOfDecember)?.status).toBe('on-track');
  });
});
