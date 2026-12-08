const KEY = 'pennypeak.dismissedIdeas';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The ideas the person said "not now" to on this device. Never throws; empty when storage fails. */
export function readDismissed(storage: Storage | null = browserStorage()): string[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Remembers one more dismissed idea. If storage refuses, it only lasts for this visit. */
export function saveDismissed(ids: string[], storage: Storage | null = browserStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(ids.slice(-200)));
  } catch {
    // Nothing to do: the idea is hidden for this visit and may come back later.
  }
}
