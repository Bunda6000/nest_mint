import { describe, expect, it } from 'vitest';
import { ocrLanguages } from './readPhoto';

describe('ocrLanguages', () => {
  it('always reads Macedonian and English, and adds German or French on demand', () => {
    expect(ocrLanguages('en')).toBe('mkd+eng');
    expect(ocrLanguages('mk')).toBe('mkd+eng');
    expect(ocrLanguages('de')).toBe('mkd+eng+deu');
    expect(ocrLanguages('fr')).toBe('mkd+eng+fra');
  });
});
