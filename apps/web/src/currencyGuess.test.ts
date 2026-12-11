import { describe, expect, it } from 'vitest';
import { guessCurrency } from './currencyGuess';
import { detectLanguage } from './i18n/language';

describe('guessCurrency', () => {
  it('reads the region of the phone', () => {
    expect(guessCurrency(['mk-MK'])).toBe('MKD');
    expect(guessCurrency(['en-MK'])).toBe('MKD');
    expect(guessCurrency(['de-AT', 'en'])).toBe('EUR');
    expect(guessCurrency(['en-GB'])).toBe('GBP');
    expect(guessCurrency(['de-CH'])).toBe('CHF');
  });

  it('falls back to the language, then to US dollars', () => {
    expect(guessCurrency(['mk'])).toBe('MKD');
    expect(guessCurrency(['fr'])).toBe('EUR');
    expect(guessCurrency(['en'], 'mk')).toBe('MKD');
    expect(guessCurrency(['sv-SE'])).toBe('USD');
    expect(guessCurrency([])).toBe('USD');
  });
});

describe('detectLanguage', () => {
  it('takes the first language of the phone that the app speaks', () => {
    expect(detectLanguage(['mk-MK', 'en-US'])).toBe('mk');
    expect(detectLanguage(['sv-SE', 'de-DE'])).toBe('de');
    expect(detectLanguage(['fr_CA'])).toBe('fr');
  });

  it('uses English when the phone speaks none of them', () => {
    expect(detectLanguage(['sv-SE', 'it'])).toBe('en');
    expect(detectLanguage([])).toBe('en');
  });
});
