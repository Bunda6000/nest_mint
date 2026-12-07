import { describe, expect, it } from 'vitest';
import { normaliseKey, takeUnseen } from './smart-import.service.js';

describe('takeUnseen', () => {
  const key = (s: string) => s;

  it('adds everything when nothing exists yet', () => {
    expect(takeUnseen(['a', 'b'], key, [])).toEqual(['a', 'b']);
  });

  it('skips what is already saved, one for one', () => {
    expect(takeUnseen(['a', 'a', 'b'], key, ['a'])).toEqual(['a', 'b']);
  });

  it('importing the same statement twice adds nothing the second time', () => {
    expect(takeUnseen(['a', 'a', 'b'], key, ['a', 'a', 'b'])).toEqual([]);
  });
});

describe('normaliseKey', () => {
  it('lower-cases, trims and collapses spaces', () => {
    expect(normaliseKey('  Tinex   Market ')).toBe('tinex market');
  });
});
