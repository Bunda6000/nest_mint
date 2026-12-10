import { describe, expect, it } from 'vitest';
import { inLanguage, QUOTES, quoteForDay } from './quotes';

describe('quoteForDay', () => {
  it('gives the same quote all day and a different one the next day', () => {
    expect(quoteForDay('2026-12-06')).toBe(quoteForDay('2026-12-06'));
    expect(quoteForDay('2026-12-07')).not.toBe(quoteForDay('2026-12-06'));
  });

  it('goes through every quote before it repeats', () => {
    const seen = new Set<unknown>();
    for (let i = 0; i < QUOTES.length; i += 1) {
      const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      seen.add(quoteForDay(day));
    }
    expect(seen.size).toBe(QUOTES.length);
  });

  it('works for days before 1970', () => {
    expect(QUOTES).toContain(quoteForDay('1969-07-20'));
  });
});

describe('QUOTES', () => {
  it('has a sentence and an author in every language, each sentence short', () => {
    for (const quote of QUOTES) {
      for (const language of ['en', 'mk', 'de', 'fr'] as const) {
        expect((quote.text[language] ?? '').trim()).not.toBe('');
        expect(inLanguage(quote.author, language).trim()).not.toBe('');
      }
      expect(quote.text.en.split(/\s+/).length).toBeLessThanOrEqual(20);
    }
  });

  it('has Warren Buffett among the authors', () => {
    expect(QUOTES.some((q) => q.author.en === 'Warren Buffett')).toBe(true);
  });
});
