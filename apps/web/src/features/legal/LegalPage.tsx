import { type ReactNode, useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { Logo } from '../../components/NavIcon';
import { useAuth } from '../auth/AuthContext';

/**
 * The frame of the public legal pages: readable without logging in and without the app's menus, so
 * Google Play's reviewers (and anyone else) can open them straight from a link.
 */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  const { state } = useAuth();
  const { hash } = useLocation();
  // A link such as /privacy#delete opens at that section (the router does not scroll by itself).
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  return (
    <main className="mx-auto max-w-2xl p-4 pb-16 md:p-8">
      <Link to={state.status === 'authenticated' ? '/' : '/welcome'} className="inline-flex">
        <Logo />
      </Link>
      <h1 className="mt-6 font-display text-2xl font-bold sm:text-3xl">{title}</h1>
      <div className="legal mt-4 flex flex-col gap-3 text-[15px] leading-relaxed text-gray-800">
        {children}
      </div>
    </main>
  );
}

/** A section heading inside a legal page. */
export function H2({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mt-6 scroll-mt-4 font-display text-xl font-semibold text-gray-900">
      {children}
    </h2>
  );
}

/** A bulleted list inside a legal page. */
export function List({ children }: { children: ReactNode }) {
  return <ul className="ml-5 flex list-disc flex-col gap-1.5">{children}</ul>;
}
