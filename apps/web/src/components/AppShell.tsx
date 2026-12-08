import { type ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../features/auth/AuthContext';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { type MessageKey } from '../i18n/messages';
import { useT } from '../i18n/translate';
import { OfflineBanner } from './OfflineBanner';
import { Toaster } from './Toaster';
import { Logo, NavIcon, type NavIconName } from './NavIcon';

interface NavItem {
  to: string;
  label: MessageKey;
  icon: NavIconName;
  end?: boolean;
}

/** The main screens. On phones four of them sit in the bottom bar, the rest are under "More". */
const TABS: NavItem[] = [
  { to: '/', label: 'nav.home', icon: 'home', end: true },
  { to: '/bills', label: 'nav.bills', icon: 'bills' },
  { to: '/goals', label: 'nav.goals', icon: 'goals' },
  { to: '/forecast', label: 'nav.forecast', icon: 'forecast' },
  { to: '/coach', label: 'nav.coach', icon: 'coach' },
];

/** The four screens on the phone bar; the fifth slot is "More", which opens the full list. */
const BAR: NavItem[] = [TABS[0]!, TABS[1]!, TABS[2]!, TABS[4]!];

/** Less frequent screens, grouped under "More" in the side and phone menus. */
const MORE: NavItem[] = [
  { to: '/income', label: 'nav.income', icon: 'income' },
  { to: '/budget', label: 'nav.budget', icon: 'budget' },
  { to: '/categories', label: 'nav.categories', icon: 'categories' },
  { to: '/import', label: 'nav.import', icon: 'import' },
  { to: '/settings', label: 'nav.settings', icon: 'settings' },
];

/** Screens where the floating add button is hidden. */
const NO_ADD_BUTTON = ['/expenses/new', '/bills/scan', '/bills/import', '/import', '/settings'];

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[52px] flex-col items-center justify-center gap-[3px] px-1 text-center text-[11px] ${
    isActive ? 'font-semibold text-emerald-700' : 'font-medium text-gray-600'
  }`;

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm ${
    isActive ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-gray-700 hover:bg-gray-100'
  }`;

/**
 * The frame of every logged-in screen. Phones: a top bar with a menu button and a bar of the five main screens at the bottom. Desktop (lg and up):
 * a fixed side menu, so every screen is one click away and the content gets the rest of the width.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { state, logout } = useAuth();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  // Not on the screens that are forms themselves, where the button would sit on top of the fields.
  const showAdd = !NO_ADD_BUTTON.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const name = state.status === 'authenticated' ? (state.user.displayName ?? state.user.email) : '';

  return (
    <div className="min-h-screen">
      <div className="lg:pl-60">
        <OfflineBanner />
      </div>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3 lg:hidden">
        <span className="flex items-center gap-2">
          <Logo />
          <span className="font-display text-lg font-bold tracking-tight">NestMint</span>
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen((value) => !value)}
          aria-label={t(open ? 'nav.closeMenu' : 'nav.menu')}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-gray-300 bg-white"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
          </svg>
        </button>
      </header>

      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}
      <aside
        id="main-menu"
        className={`${open ? 'fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-y-auto rounded-t-2xl shadow-2xl' : 'hidden'} border-t bg-white px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:max-h-none lg:overflow-visible lg:rounded-none lg:shadow-none lg:border-t-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-10 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-b-0 lg:px-4 lg:py-6`}
      >
        <p className="hidden items-center gap-2.5 px-2 lg:flex">
          <Logo size={34} />
          <span className="font-display text-[21px] font-bold tracking-tight">NestMint</span>
        </p>
        <nav aria-label={t('nav.main')} className="mt-1 flex flex-col gap-1 lg:mt-6">
          {TABS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={linkClass}
              onClick={() => setOpen(false)}
            >
              <NavIcon name={link.icon} size={20} />
              {t(link.label)}
            </NavLink>
          ))}
          <p className="mt-3 px-3 text-xs font-medium tracking-wide text-gray-600 uppercase">
            {t('nav.more')}
          </p>
          {MORE.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={linkClass}
              onClick={() => setOpen(false)}
            >
              <NavIcon name={link.icon} size={20} />
              {t(link.label)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 flex flex-col gap-3 border-t pt-4 lg:mt-auto">
          <p className="truncate px-3 text-xs text-gray-600">{name}</p>
          <div className="flex items-center justify-between gap-2 px-3">
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-50"
            >
              {t('common.logOut')}
            </button>
            <LanguageSwitch />
          </div>
        </div>
      </aside>

      <main className="pb-36 lg:pb-0 lg:pl-60">{children}</main>
      <Toaster />
      {showAdd && !open && (
        <Link
          to="/expenses/new"
          aria-label={t('home.addExpense')}
          className="fixed right-4 bottom-20 z-30 flex min-h-12 items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 font-medium text-white shadow-lg hover:bg-emerald-800 lg:right-8 lg:bottom-8"
        >
          <span aria-hidden="true" className="text-xl leading-none">
            +
          </span>
          <span className="hidden sm:inline">{t('home.addExpense')}</span>
        </Link>
      )}

      <nav
        aria-label={t('nav.quick')}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-white px-1 pt-1 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden"
      >
        {BAR.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={tabClass}>
            <NavIcon name={tab.icon} />
            <span>{t(tab.label)}</span>
          </NavLink>
        ))}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen((value) => !value)}
          className={tabClass({ isActive: open })}
        >
          <NavIcon name="settings" />
          <span>{t('nav.more')}</span>
        </button>
      </nav>
    </div>
  );
}
