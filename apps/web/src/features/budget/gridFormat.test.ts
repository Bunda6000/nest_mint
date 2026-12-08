import { describe, expect, it } from 'vitest';
import { gridAmount, isOverPlan } from './gridFormat';

describe('gridAmount', () => {
  it('shows nothing as a dash', () => {
    expect(gridAmount(0)).toBe('–');
  });

  it('shows whole numbers with thousands separators and no unit', () => {
    expect(gridAmount(127_088)).toBe('127,088');
  });

  it('uses a real minus sign for negative amounts', () => {
    expect(gridAmount(-6_150)).toBe('−6,150');
  });
});

describe('isOverPlan', () => {
  it('is true only when something was planned and more was spent', () => {
    expect(isOverPlan({ plannedMkd: 100, actualMkd: 101 })).toBe(true);
    expect(isOverPlan({ plannedMkd: 100, actualMkd: 100 })).toBe(false);
    expect(isOverPlan({ plannedMkd: 100, actualMkd: 0 })).toBe(false);
    expect(isOverPlan({ plannedMkd: 0, actualMkd: 1 })).toBe(true);
  });

  it('is never true without a plan', () => {
    expect(isOverPlan({ plannedMkd: null, actualMkd: 1_000_000 })).toBe(false);
  });
});
