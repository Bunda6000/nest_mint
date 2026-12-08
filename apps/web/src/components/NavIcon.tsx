/** The line icons of the menus, drawn as in the design: 24 × 24, a 1.8 stroke, no fill. */
const PATHS = {
  home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  bills: 'M3 5h18v16H3zM3 10h18M8 2v6M16 2v6',
  goals: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z',
  forecast: 'M3 17l6-6 4 4 8-9M15 6h6v6',
  coach: 'M4 4h16v12H8l-4 4z',
  expenses: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  income: 'M12 3v14M6 11l6 6 6-6M4 21h16',
  budget: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  categories: 'M3 12V4h8l10 10-8 8zM8 8h.01',
  import: 'M12 17V4M6 10l6-6 6 6M4 21h16',
  settings:
    'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4a2 2 0 1 0 0 4a2 2 0 0 0 0-4zM9 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4zM17 16a2 2 0 1 0 0 4a2 2 0 0 0 0-4z',
} as const;

export type NavIconName = keyof typeof PATHS;

export function NavIcon({ name, size = 22 }: { name: NavIconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The PennyPeak mark: a house in a rounded green square. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label="PennyPeak"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="10" style={{ fill: 'var(--logo-bg)' }} />
      <path
        d="M8 21v-9l8-5 8 5v9"
        fill="none"
        style={{ stroke: 'var(--logo-house)' }}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12 21v-5h8v5"
        fill="none"
        style={{ stroke: 'var(--logo-door)' }}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
