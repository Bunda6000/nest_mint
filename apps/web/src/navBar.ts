import { useSyncExternalStore } from 'react';

const KEY = 'nestmint-bar';
const CHANGED = 'nestmint-bar-changed';
/** The bottom bar has five slots; the last is always "More". */
export const BAR_SLOTS = 4;
export const DEFAULT_BAR = ['/', '/bills', '/goals', '/coach'];

function read(valid: string[]): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(parsed)) {
      const kept = parsed.filter(
        (to, index): to is string =>
          typeof to === 'string' && valid.includes(to) && parsed.indexOf(to) === index,
      );
      if (kept.length > 0) return kept.slice(0, BAR_SLOTS);
    }
  } catch {
    // Storage can be blocked or hold something odd; the default still works.
  }
  return DEFAULT_BAR;
}

let cached: { raw: string | null; value: string[] } | null = null;

/** The screens pinned to the phone's bottom bar, in the order the main list shows them. */
export function getBar(valid: string[]): string[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (cached && cached.raw === raw) return cached.value;
  cached = { raw, value: read(valid) };
  return cached.value;
}

export function saveBar(next: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not saved, but the page keeps it until it is closed.
  }
  cached = null;
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * The bar after pinning or unpinning a screen, or null when nothing may change: the bar is full, or
 * it is the last pin. A new pin goes at the end; the user's own order is kept.
 */
export function pinned(to: string, current: string[]): string[] | null {
  if (current.includes(to)) {
    return current.length > 1 ? current.filter((item) => item !== to) : null;
  }
  return current.length < BAR_SLOTS ? [...current, to] : null;
}

/** The bar after moving one pinned screen a step left (-1) or right (1). */
export function moved(to: string, by: -1 | 1, current: string[]): string[] {
  const from = current.indexOf(to);
  const target = from + by;
  if (from < 0 || target < 0 || target >= current.length) return current;
  const next = [...current];
  [next[from], next[target]] = [next[target]!, next[from]!];
  return next;
}

function subscribe(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener('storage', listener);
  };
}

export function useBar(valid: string[]): string[] {
  return useSyncExternalStore(
    subscribe,
    () => getBar(valid),
    () => DEFAULT_BAR,
  );
}
