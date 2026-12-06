import type { ReactNode } from 'react';
import { useT } from '../../i18n/translate';
import type { MessageKey } from '../../i18n/messages';

export type HomeTab = 'bills' | 'health' | 'trend';

const TABS: { id: HomeTab; label: MessageKey }[] = [
  { id: 'bills', label: 'home.tab.bills' },
  { id: 'health', label: 'home.tab.health' },
  { id: 'trend', label: 'home.tab.trend' },
];

interface HomeTabBarProps {
  active: HomeTab;
  onChange: (tab: HomeTab) => void;
}

/** Phones show one of the lower sections at a time; wider screens show all of them, so no bar there. */
export function HomeTabBar({ active, onChange }: HomeTabBarProps) {
  const { t } = useT();
  return (
    <div role="tablist" aria-label={t('home.tabs')} className="mt-4 flex gap-2 md:hidden">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`home-tab-${tab.id}`}
          aria-selected={active === tab.id}
          aria-controls={`home-panel-${tab.id}`}
          onClick={() => onChange(tab.id)}
          className="min-h-11 flex-1 rounded-full bg-gray-100 px-3 text-sm font-medium text-gray-700 aria-selected:bg-emerald-700 aria-selected:text-white"
        >
          {t(tab.label)}
        </button>
      ))}
    </div>
  );
}

interface HomePanelProps {
  id: HomeTab;
  active: HomeTab;
  children: ReactNode;
}

/** One section of the page: always shown from the md breakpoint up, on a phone only while its tab is chosen. */
export function HomePanel({ id, active, children }: HomePanelProps) {
  return (
    <div
      role="tabpanel"
      id={`home-panel-${id}`}
      aria-labelledby={`home-tab-${id}`}
      data-active={active === id}
      className={active === id ? '' : 'hidden md:block'}
    >
      {children}
    </div>
  );
}
