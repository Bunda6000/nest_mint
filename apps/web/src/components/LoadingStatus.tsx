import { useEffect, useState } from 'react';
import { useT } from '../i18n/translate';

const SLOW_AFTER_MS = 6000;

/** "Loading…", plus a reassurance once it has taken suspiciously long (slow network). */
export function LoadingStatus({ className = 'p-4 md:p-6 text-gray-600' }: { className?: string }) {
  const { t } = useT();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className={className} role="status">
      <p>{t('home.loading')}</p>
      {slow && <p className="mt-1 text-sm">{t('state.slow')}</p>}
    </div>
  );
}
