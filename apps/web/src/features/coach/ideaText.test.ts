import type { SavingsIdeaResponse } from '@pennypeak/shared';
import { describe, expect, it } from 'vitest';
import type { Language } from '../../i18n/language';
import { categoryLabel, translate } from '../../i18n/translate';
import { ideaText } from './ideaText';

const helpers = (language: Language) => ({
  language,
  t: (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
    translate(language, key, params),
  category: (name: string) => categoryLabel(language, name),
});

const trim: SavingsIdeaResponse = {
  id: 'trim:c1',
  kind: 'trim',
  categoryId: 'c1',
  categoryName: 'Restaurants',
  title: 'ENGLISH FROM SERVER',
  why: 'ENGLISH WHY',
  method: 'ENGLISH METHOD',
  params: {
    cutMinor: 150_000,
    avgMinor: 1_000_000,
    months: 3,
    cutPercent: 15,
    bar: { amountMinor: 1_000_000, barMinor: 250_000, percent: 2.5, estimated: false },
  },
  monthlyImpactMinor: 150_000,
  yearlyImpactMinor: 1_800_000,
};

describe('ideaText', () => {
  it('writes the idea in English from its numbers', () => {
    const text = ideaText(trim, helpers('en'));
    expect(text.title).toMatch(/^Spend .*1,500.* less a month on Restaurants$/);
    expect(text.why).toContain('average of 3 months');
    expect(text.why).toContain('2.5% of your income');
    expect(text.method).toMatch(
      /^15% of .*10,000.* = .*1,500.* a month; × 12 = .*18,000.* a year\.$/,
    );
  });

  it('writes it in the other languages, with the category name translated', () => {
    for (const language of ['mk', 'de', 'fr'] as const) {
      const text = ideaText(trim, helpers(language));
      expect(text.title, language).not.toContain('Spend');
      expect(text.title, language).not.toContain('ENGLISH');
      expect(text.why, language).not.toContain('{');
      expect(text.method, language).not.toContain('{');
    }
    expect(ideaText(trim, helpers('mk')).title).toContain('Потрошете');
    expect(ideaText(trim, helpers('de')).why).toContain('Durchschnitt aus 3 Monate');
    expect(ideaText(trim, helpers('fr')).title).toContain('Dépensez');
  });

  it('says the income was estimated when it was', () => {
    const estimated = {
      ...trim,
      params: { ...trim.params, bar: { ...trim.params.bar!, estimated: true } },
    };
    expect(ideaText(estimated, helpers('en')).why).toContain('estimated from your spending');
  });

  it('covers rising, unusual and top ideas', () => {
    const rising: SavingsIdeaResponse = {
      ...trim,
      id: 'rising:c1',
      kind: 'rising',
      params: {
        avgMinor: 300_000,
        earlierAvgMinor: 200_000,
        riseMinor: 100_000,
        risePercent: 50,
        bar: { amountMinor: 100_000, barMinor: 50_000, percent: 1, estimated: false },
      },
    };
    expect(ideaText(rising, helpers('en')).why).toContain('+50%');
    const unusual: SavingsIdeaResponse = {
      ...trim,
      kind: 'unusual',
      params: { lastMinor: 400_000, usualMinor: 200_000, excessMinor: 200_000 },
    };
    expect(ideaText(unusual, helpers('en')).title).toBe(
      'Restaurants was unusually high last month',
    );
    const top: SavingsIdeaResponse = {
      ...trim,
      kind: 'top',
      params: { avgMinor: 500_000, totalMinor: 1_000_000, sharePercent: 50, tenthMinor: 50_000 },
    };
    expect(ideaText(top, helpers('en')).why).toContain('50% of your spending');
  });

  it('keeps the server text when the numbers are missing', () => {
    const bare = { ...trim, params: {} };
    expect(ideaText(bare, helpers('en'))).toEqual({
      title: 'ENGLISH FROM SERVER',
      why: 'ENGLISH WHY',
      method: 'ENGLISH METHOD',
    });
  });
});
