import { useSyncExternalStore } from 'react';

/** What the person chose. "system" follows the phone's own light/dark setting. */
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_KEY = 'pennypeak-theme';
const CHANGED = 'pennypeak-theme-changed';
const META_COLOR: Record<ResolvedTheme, string> = { light: '#faf6ea', dark: '#000000' };

export function getPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    // Storage can be blocked (private mode); the default still works.
  }
  return 'system';
}

function systemTheme(): ResolvedTheme {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? systemTheme() : preference;
}

/** Puts the theme on the page: the data-theme attribute the colours hang on, and the browser bar colour. */
export function applyTheme(preference: ThemePreference = getPreference()): ResolvedTheme {
  const resolved = resolveTheme(preference);
  document.documentElement.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLOR[resolved]);
  return resolved;
}

export function setPreference(preference: ThemePreference): void {
  try {
    localStorage.setItem(THEME_KEY, preference);
  } catch {
    // Not saved, but it still applies until the page is closed.
  }
  applyTheme(preference);
  window.dispatchEvent(new Event(CHANGED));
}

/** Applies the saved theme now and keeps following the phone while "system" is chosen. */
export function startTheme(): void {
  applyTheme();
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (getPreference() === 'system') {
      applyTheme('system');
      window.dispatchEvent(new Event(CHANGED));
    }
  });
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** The chosen preference and a setter, re-rendering when it changes. */
export function useThemePreference(): [ThemePreference, (next: ThemePreference) => void] {
  const preference = useSyncExternalStore(subscribe, getPreference, () => 'system' as const);
  return [preference, setPreference];
}
