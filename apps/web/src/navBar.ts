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

/** Pins or unpins a screen. Pinning is refused when the bar is full; the last pin cannot be removed. */
export function togglePin(to: string, all: string[], current: string[]): void {
  if (current.includes(to)) {
    if (current.length > 1) saveBar(all.filter((item) => item !== to && current.includes(item)));
  } else if (current.length < BAR_SLOTS) {
    saveBar(all.filter((item) => item === to || current.includes(item)));
  }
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
