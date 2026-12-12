import { describe, expect, it } from 'vitest';
import { ideaBars, ideaCounts, savingsIdeas, type CategorySpend } from './savings-ideas.js';

const row = (categoryId: string, categoryName: string, amountMinor: number): CategorySpend => ({
  categoryId,
  categoryName,
  amountMinor: amountMinor * 100,
});

describe('savingsIdeas', () => {
  it('has nothing to say without history', () => {
    expect(savingsIdeas([], {})).toEqual([]);
  });

  it('suggests a 15 % trim on a discretionary category, with the calculation', () => {
    const months = ['2026-09', '2026-10'];
    const byMonth = {
      '2026-09': [row('r', 'Restaurants', 10_000), row('g', 'Groceries', 20_000)],
      '2026-10': [row('r', 'Restaurants', 10_000), row('g', 'Groceries', 20_000)],
    };
    const ideas = savingsIdeas(months, byMonth, { monthlyIncomeMinor: 3_200_000 });
    const trim = ideas.find((i) => i.kind === 'trim')!;
    expect(trim).toMatchObject({
      categoryName: 'Restaurants',
      monthlyImpactMinor: 150_000,
      yearlyImpactMinor: 1_800_000,
    });
    expect(trim.method).toBe('15% of 10,000 = 1,500 a month; × 12 = 18,000 a year.');
    // Groceries is not discretionary, but is the biggest cost, so it is named for context.
    expect(ideas.find((i) => i.kind === 'top')?.categoryName).toBe('Groceries');
  });

  it('does not trim small or non-discretionary categories', () => {
    const ideas = savingsIdeas(
      ['2026-10'],
      { '2026-10': [row('r', 'Restaurants', 500), row('rent', 'Rent', 30_000)] },
      { monthlyIncomeMinor: 4_000_000 },
    );
    expect(ideas.some((i) => i.kind === 'trim')).toBe(false);
  });

  it('flags a rising category against its earlier months', () => {
    const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
    const byMonth = Object.fromEntries(
      months.map((m, i) => [m, [row('f', 'Fuel', i < 3 ? 5_000 : 8_000)]]),
    );
    const rising = savingsIdeas(months, byMonth, { monthlyIncomeMinor: 3_200_000 }).find(
      (i) => i.kind === 'rising',
    )!;
    expect(rising).toMatchObject({ monthlyImpactMinor: 300_000, yearlyImpactMinor: 3_600_000 });
    expect(rising.why).toContain('+60%');
  });

  it('flags an unusually high last month as information only', () => {
    const months = ['2026-08', '2026-09', '2026-10'];
    const byMonth = {
      '2026-08': [row('h', 'Healthcare', 2_000)],
      '2026-09': [row('h', 'Healthcare', 2_000)],
      '2026-10': [row('h', 'Healthcare', 9_000)],
    };
    const unusual = savingsIdeas(months, byMonth, { monthlyIncomeMinor: 3_200_000 }).find(
      (i) => i.kind === 'unusual',
    )!;
    expect(unusual.monthlyImpactMinor).toBe(0);
    expect(unusual.method).toContain('9,000 − 2,000 = 7,000 above usual');
  });

  it('orders by yearly impact and returns at most six', () => {
    const names = ['Restaurants', 'Entertainment', 'Shopping', 'Subscriptions', 'Travel'];
    const month = names.map((n, i) => row(`c${i}`, n, 10_000 + i * 10_000));
    const ideas = savingsIdeas(
      ['2026-10'],
      { '2026-10': month },
      { monthlyIncomeMinor: 3_200_000 },
    );
    expect(ideas.length).toBeLessThanOrEqual(6);
    const impacts = ideas.map((i) => i.yearlyImpactMinor);
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a));
    expect(ideas[0]!.categoryName).toBe('Travel');
  });

  describe('bars that fit the income', () => {
    // Restaurants: 240 a month. Income 3,200: the balanced trim bar is 2.5% = 80.
    const months = ['2026-09', '2026-10'];
    const byMonth = {
      '2026-09': [row('r', 'Restaurants', 240), row('g', 'Groceries', 600)],
      '2026-10': [row('r', 'Restaurants', 240), row('g', 'Groceries', 600)],
    };

    it('works out the bars as a share of income, in any currency', () => {
      expect(ideaBars('balanced', 320_000)).toEqual({
        trimMinor: 8_000,
        riseMinor: 3_200,
        excessMinor: 4_800,
      });
      expect(ideaBars('fewer', 320_000).trimMinor).toBe(12_800);
      expect(ideaBars('more', 320_000).trimMinor).toBe(4_800);
      // The same person paid in yen: 350,000 JPY is 35,000,000 hundredths.
      expect(ideaBars('balanced', 35_000_000).trimMinor).toBe(875_000);
    });

    it('trims a 240 category for someone earning 3,200 (the old fixed bar hid it)', () => {
      const trim = savingsIdeas(months, byMonth, { monthlyIncomeMinor: 320_000 }).find(
        (i) => i.kind === 'trim',
      )!;
      expect(trim.monthlyImpactMinor).toBe(3_600);
      expect(trim.why).toContain('Raised because 240 is above 80, 2.5% of your income.');
    });

    it('says the bar comes from spending when no income is recorded', () => {
      const ideas = savingsIdeas(months, byMonth);
      expect(ideas.find((i) => i.kind === 'trim')?.why).toContain('estimated from your spending');
    });

    it('shows more ideas at a lower bar and fewer at a higher one', () => {
      // Income 6,000: 2.5% = 150 (240 clears it), 4% = 240 (240 just clears), so use 7,000 for fewer.
      const high = { monthlyIncomeMinor: 700_000 };
      expect(
        savingsIdeas(months, byMonth, { ...high, level: 'fewer' }).some((i) => i.kind === 'trim'),
      ).toBe(false);
      expect(
        savingsIdeas(months, byMonth, { ...high, level: 'more' }).some((i) => i.kind === 'trim'),
      ).toBe(true);
      const counts = ideaCounts(months, byMonth, high);
      expect(counts.more).toBeGreaterThanOrEqual(counts.balanced);
      expect(counts.balanced).toBeGreaterThanOrEqual(counts.fewer);
    });

    it('leaves out the categories the person excluded, whatever the kind of idea', () => {
      const ideas = savingsIdeas(months, byMonth, {
        monthlyIncomeMinor: 320_000,
        excludedCategoryIds: ['r', 'g'],
      });
      expect(ideas).toEqual([]);
    });
  });
});
