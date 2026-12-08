import { type ReactNode, useState } from 'react';
import { NavLink } from 'react-router';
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

/** The five screens used most, always one tap away on phones. */
const TABS: NavItem[] = [
  { to: '/', label: 'nav.home', icon: 'home', end: true },
  { to: '/bills', label: 'nav.bills', icon: 'bills' },
  { to: '/goals', label: 'nav.goals', icon: 'goals' },
  { to: '/forecast', label: 'nav.forecast', icon: 'forecast' },
  { to: '/coach', label: 'nav.coach', icon: 'coach' },
];

/** Less frequent screens, grouped under "More" in the side and phone menus. */
const MORE: NavItem[] = [
  { to: '/income', label: 'nav.income', icon: 'income' },
  { to: '/budget', label: 'nav.budget', icon: 'budget' },
  { to: '/categories', label: 'nav.categories', icon: 'categories' },
  { to: '/import', label: 'nav.import', icon: 'import' },
  { to: '/settings', label: 'nav.settings', icon: 'settings' },
];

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
  const name = state.status === 'authenticated' ? (state.user.displayName ?? state.user.email) : '';

  return (
    <div className="min-h-screen bg-gray-50">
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
          className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm"
        >
          {t(open ? 'nav.closeMenu' : 'nav.menu')}
        </button>
      </header>

      <aside
        id="main-menu"
        className={`${open ? 'block' : 'hidden'} border-b bg-white px-4 py-3 lg:fixed lg:inset-y-0 lg:left-0 lg:z-10 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-b-0 lg:px-4 lg:py-6`}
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
          <p className="mt-3 px-3 text-xs font-medium tracking-wide text-gray-500 uppercase">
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
          <p className="truncate px-3 text-xs text-gray-500">{name}</p>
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

      <main className="pb-20 lg:pb-0 lg:pl-60">{children}</main>
      <Toaster />

      <nav
        aria-label={t('nav.quick')}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-white px-1 pt-1 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden"
      >
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={tabClass}>
            <NavIcon name={tab.icon} />
            <span>{t(tab.label)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
