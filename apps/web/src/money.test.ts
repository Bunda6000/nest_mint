import { describe, expect, it } from 'vitest';
import { setLanguage, resetLanguage } from './i18n/language';
import { formatMoney, getCurrency, setCurrency } from './money';

describe('formatMoney', () => {
  it('shows the same number in whichever currency is chosen, without converting', () => {
    setCurrency('USD');
    expect(formatMoney(127_088)).toBe('$127,088');
    setCurrency('EUR');
    expect(formatMoney(127_088)).toBe('€127,088');
    setCurrency('JPY');
    expect(formatMoney(127_088)).toBe('¥127,088');
    setCurrency('MKD');
    expect(formatMoney(127_088)).toBe('MKD\u00a0127,088');
  });

  it('puts a minus sign on a loss', () => {
    setCurrency('USD');
    expect(formatMoney(-2_500)).toBe('-$2,500');
  });

  it('follows the language for separators', () => {
    setCurrency('MKD');
    setLanguage('mk');
    expect(formatMoney(127_088)).toBe('127.088\u00a0ден.');
    resetLanguage();
  });

  it('keeps the default for a code it does not know', () => {
    setCurrency('XYZ' as never);
    expect(getCurrency()).toBe('USD');
  });
});
