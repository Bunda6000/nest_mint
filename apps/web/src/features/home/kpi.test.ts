import { describe, expect, it } from 'vitest';
import { amountChangeView, formatRatio, rateChangeView } from './kpi';

describe('formatRatio', () => {
  it.each([
    [0.08, '+8%'],
    [-0.177, '−17.7%'],
    [1.5, '+150%'],
    [-1, '−100%'],
    [0.1234, '+12.3%'],
    [0.00001, '0%'],
    [-0.00001, '0%'],
    [0, '0%'],
  ])('%d is %s', (ratio, text) => {
    expect(formatRatio(ratio)).toBe(text);
  });
});

describe('amountChangeView', () => {
  const eur = (mkd: number, ratio: number | null) => ({ amount: mkd, ratio });

  it('shows amount and percentage with a sign, in denars', () => {
    expect(amountChangeView('income', eur(3_000_000, 0.3)).text).toBe('+MKD 30,000 (+30%)');
    expect(amountChangeView('income', eur(-1_000_000, -0.2)).text).toBe('−MKD 10,000 (−20%)');
  });

  it('leaves out the percentage when there is nothing to compare with', () => {
    expect(amountChangeView('income', eur(10_000_000, null)).text).toBe('+MKD 100,000');
  });

  it('says "No change" for an equal amount', () => {
    expect(amountChangeView('net', eur(0, 0))).toEqual({
      text: 'No change',
      tone: 'neutral',
      direction: 'none',
    });
  });

  it('is good when income and net go up, bad when they go down', () => {
    for (const kpi of ['income', 'net'] as const) {
      expect(amountChangeView(kpi, eur(5, 0.1))).toMatchObject({
        tone: 'good',
        direction: 'up',
      });
      expect(amountChangeView(kpi, eur(-5, -0.1))).toMatchObject({
        tone: 'bad',
        direction: 'down',
      });
    }
  });

  it('is bad when expenses go up, good when they go down', () => {
    expect(amountChangeView('expenses', eur(5, 0.1))).toMatchObject({
      tone: 'bad',
      direction: 'up',
    });
    expect(amountChangeView('expenses', eur(-5, -0.1))).toMatchObject({
      tone: 'good',
      direction: 'down',
    });
  });
});

describe('rateChangeView', () => {
  it('shows percentage points with a sign, up being good', () => {
    expect(rateChangeView(0.192307)).toEqual({ text: '+19.2 pts', tone: 'good', direction: 'up' });
    expect(rateChangeView(-0.1)).toEqual({ text: '−10.0 pts', tone: 'bad', direction: 'down' });
  });

  it('shows "—" when there is no rate to compare', () => {
    expect(rateChangeView(null)).toEqual({ text: '—', tone: 'neutral', direction: 'none' });
  });

  it('says "No change" when it rounds to nothing', () => {
    expect(rateChangeView(0)).toMatchObject({ text: 'No change', direction: 'none' });
    expect(rateChangeView(0.0004)).toMatchObject({ text: 'No change', tone: 'neutral' });
    expect(rateChangeView(-0.0004)).toMatchObject({ text: 'No change' });
  });
});
