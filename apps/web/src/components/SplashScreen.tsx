import { useEffect, useState } from 'react';
import { useT } from '../i18n/translate';
import { SpinningCoin } from './SpinningCoin';

const SLOW_AFTER_MS = 6000;

/**
 * The first screen while the session is being checked: the gold coin turning above the name, and
 * the slow-network note after a while. It matches the start-up screen in index.html, so the
 * hand-over from one to the other can't be seen. Still readable as "Loading…".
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
      className="fixed inset-0 flex flex-col items-center justify-center gap-5 bg-gray-50 text-emerald-700"
    >
      <SpinningCoin />
      <p className="pp-wordmark">PennyPeak</p>
      <p className="sr-only">{t('home.loading')}</p>
      {slow && <p className="text-sm text-gray-600">{t('state.slow')}</p>}
    </div>
  );
}
