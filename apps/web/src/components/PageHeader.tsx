import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface PageHeaderProps {
  /** Where the back arrow goes. */
  backTo: string;
  /** What screen readers call the back arrow, e.g. "← Back". */
  backLabel: string;
  title: ReactNode;
  /** Icon buttons on the right. */
  actions?: ReactNode;
}

/** The icon-button look used in the header's action slot. */
export const headerButton =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100';

/** One slim row for every sub-screen: back arrow, title, and a few icon actions. Stays in view. */
export function PageHeader({ backTo, backLabel, title, actions }: PageHeaderProps) {
  return (
    <div className="sticky top-0 z-10 -mx-4 flex items-center gap-1 bg-gray-50/95 px-2 py-1 backdrop-blur md:static md:mx-0 md:px-0">
      <Link
        to={backTo}
        aria-label={backLabel}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </Link>
      <h1 className="mr-auto min-w-0 font-display text-xl font-bold sm:text-2xl">{title}</h1>
      {actions}
    </div>
  );
}
