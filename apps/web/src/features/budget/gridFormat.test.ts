import { describe, expect, it } from 'vitest';
import { gridAmount, isOverPlan } from './gridFormat';

describe('gridAmount', () => {
  it('shows nothing as a dash', () => {
    expect(gridAmount(0)).toBe('–');
  });

  it('shows numbers with thousands separators, and cents only when there are any and no unit', () => {
    expect(gridAmount(12_708_800)).toBe('127,088');
    expect(gridAmount(12_708_850)).toBe('127,088.50');
  });

  it('uses a real minus sign for negative amounts', () => {
    expect(gridAmount(-615_000)).toBe('−6,150');
  });
});

describe('isOverPlan', () => {
  it('is true only when something was planned and more was spent', () => {
    expect(isOverPlan({ plannedMinor: 10_000, actualMinor: 10_100 })).toBe(true);
    expect(isOverPlan({ plannedMinor: 10_000, actualMinor: 10_000 })).toBe(false);
    expect(isOverPlan({ plannedMinor: 10_000, actualMinor: 0 })).toBe(false);
    expect(isOverPlan({ plannedMinor: 0, actualMinor: 100 })).toBe(true);
  });

  it('is never true without a plan', () => {
    expect(isOverPlan({ plannedMinor: null, actualMinor: 100_000_000 })).toBe(false);
  });
});
