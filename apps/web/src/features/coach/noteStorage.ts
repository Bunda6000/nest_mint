const KEY = 'pennypeak.coachNoteHidden';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The day, "YYYY-MM-DD", on this device. */
export function todayKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** True when the person said "Not now" to today's coach note on this device. Never throws. */
export function isNoteHidden(
  now: Date = new Date(),
  storage: Storage | null = browserStorage(),
): boolean {
  try {
    return storage?.getItem(KEY) === todayKey(now);
  } catch {
    return false;
  }
}

/** Hides the coach note until tomorrow. If storage refuses, it only stays hidden for this visit. */
export function hideNoteForToday(
  now: Date = new Date(),
  storage: Storage | null = browserStorage(),
): void {
  try {
    storage?.setItem(KEY, todayKey(now));
  } catch {
    // Nothing to do: the note may show again on the next visit.
  }
}
