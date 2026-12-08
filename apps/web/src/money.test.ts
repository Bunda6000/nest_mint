import { describe, expect, it } from 'vitest';
import { setLanguage, resetLanguage } from './i18n/language';
import { formatMoney, getCurrency, setCurrency } from './money';

describe('formatMoney', () => {
  it('shows the same number in whichever currency is chosen, without converting', () => {
    setCurrency('USD');
    expect(formatMoney(12_708_800)).toBe('$127,088');
    setCurrency('EUR');
    expect(formatMoney(12_708_800)).toBe('€127,088');
    setCurrency('JPY');
    expect(formatMoney(12_708_800)).toBe('¥127,088');
    setCurrency('MKD');
    expect(formatMoney(12_708_800)).toBe('MKD 127,088');
  });

  it('shows cents when there are any, and drops them when there are none', () => {
    setCurrency('USD');
    expect(formatMoney(125_050)).toBe('$1,250.50');
    expect(formatMoney(5)).toBe('$0.05');
    expect(formatMoney(125_000)).toBe('$1,250');
    expect(formatMoney(125_010)).toBe('$1,250.10');
  });

  it('puts a minus sign on a loss', () => {
    setCurrency('USD');
    expect(formatMoney(-250_000)).toBe('-$2,500');
    expect(formatMoney(-250_075)).toBe('-$2,500.75');
  });

  it('follows the language for separators', () => {
    setCurrency('MKD');
    setLanguage('mk');
    expect(formatMoney(12_708_800)).toBe('127.088 ден.');
    expect(formatMoney(12_708_850)).toBe('127.088,50 ден.');
    resetLanguage();
  });

  it('keeps the default for a code it does not know', () => {
    setCurrency('XYZ' as never);
    expect(getCurrency()).toBe('USD');
  });
});
