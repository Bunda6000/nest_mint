import { useEffect, useState } from 'react';
import { useT } from '../i18n/translate';

const SLOW_AFTER_MS = 6000;

/**
 * The first screen while the session is being checked: the name over a ring that fills, three
 * dots that rise in turn, and the slow-network note after a while. Still readable as "Loading…".
 */
export function SplashScreen() {
  const { t } = useT();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      role="status"
      className="fixed inset-0 flex flex-col items-center justify-center gap-5 bg-gray-50 text-emerald-900"
    >
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-emerald-100" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-800 motion-safe:animate-spin" />
        <div className="absolute inset-4 rounded-full bg-emerald-700 motion-safe:animate-pulse" />
      </div>
      <p className="font-semibold tracking-tight text-2xl">PennyPeak</p>
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 rounded-full bg-emerald-600 motion-safe:animate-bounce"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
      <p className="sr-only">{t('home.loading')}</p>
      {slow && <p className="text-sm text-gray-600">{t('state.slow')}</p>}
    </div>
  );
}
