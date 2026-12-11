import { useSyncExternalStore } from 'react';

/** The four styles beside the classic look. Each is built on light or dark, see STYLE_MODE. */
export const STYLES = ['glass', 'minted', 'ledger', 'blocks'] as const;
export type Style = (typeof STYLES)[number];
/** The look on the page: "classic" is the plain Ink & Gold look. */
export type Look = 'classic' | Style;

/** What the person chose. "system" follows the phone's own light/dark setting; a style sets both. */
export type ThemePreference = 'light' | 'dark' | 'system' | Style;
export type ResolvedTheme = 'light' | 'dark';

export const THEME_KEY = 'pennypeak-theme';
const CHANGED = 'pennypeak-theme-changed';
const PREFERENCES: readonly string[] = ['light', 'dark', 'system', ...STYLES];

/** Frosted Peak and Minted sit on the dark colours, Paper Ledger and Peak Blocks on the light. */
export const STYLE_MODE: Record<Style, ResolvedTheme> = {
  glass: 'dark',
  minted: 'dark',
  ledger: 'light',
  blocks: 'light',
};

/** The browser bar colour, matched to each look's page background. */
const META_COLOR: Record<Look, Record<ResolvedTheme, string>> = {
  classic: { light: '#faf6ea', dark: '#000000' },
  glass: { light: '#1f1c19', dark: '#1f1c19' },
  minted: { light: '#24211d', dark: '#24211d' },
  ledger: { light: '#f4efe3', dark: '#f4efe3' },
  blocks: { light: '#f3eee4', dark: '#f3eee4' },
};

const isStyle = (value: string): value is Style => (STYLES as readonly string[]).includes(value);

export function getPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored !== null && PREFERENCES.includes(stored)) return stored as ThemePreference;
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
  if (preference === 'system') return systemTheme();
  return isStyle(preference) ? STYLE_MODE[preference] : preference;
}

export function lookOf(preference: ThemePreference): Look {
  return isStyle(preference) ? preference : 'classic';
}

/**
 * Puts the theme on the page: data-theme (light or dark) for the colours, data-look for a style's
 * own surfaces, and the browser bar colour.
 */
export function applyTheme(preference: ThemePreference = getPreference()): ResolvedTheme {
  const resolved = resolveTheme(preference);
  const look = lookOf(preference);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  if (look === 'classic') delete root.dataset.look;
  else root.dataset.look = look;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', META_COLOR[look][resolved]);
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
