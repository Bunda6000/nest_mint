import { describe, expect, it } from 'vitest';
import { hideNoteForToday, isNoteHidden, todayKey } from './noteStorage';

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('coach note hiding', () => {
  const today = new Date(2026, 11, 12, 9, 0);
  const tomorrow = new Date(2026, 11, 13, 9, 0);

  it('hides the note for the rest of the day only', () => {
    const storage = memory();
    expect(isNoteHidden(today, storage)).toBe(false);
    hideNoteForToday(today, storage);
    expect(isNoteHidden(today, storage)).toBe(true);
    expect(isNoteHidden(tomorrow, storage)).toBe(false);
  });

  it('never throws when storage is missing or refuses', () => {
    expect(isNoteHidden(today, null)).toBe(false);
    expect(() => hideNoteForToday(today, null)).not.toThrow();
    const broken = {
      getItem: () => {
        throw new Error('no');
      },
      setItem: () => {
        throw new Error('no');
      },
    };
    expect(isNoteHidden(today, broken)).toBe(false);
    expect(() => hideNoteForToday(today, broken)).not.toThrow();
  });

  it('keys the day in local time', () => {
    expect(todayKey(today)).toBe('2026-12-12');
  });
});
