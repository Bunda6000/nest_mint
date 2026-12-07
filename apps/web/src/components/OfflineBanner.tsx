import { useT } from '../i18n/translate';
import { useOnlineStatus } from './useOnlineStatus';

/** A bar shown while the device is offline, so failed saves and loads are not a mystery. */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const { t } = useT();
  if (online) return null;
  return (
    <p role="status" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      {t('state.offline')}
    </p>
  );
}
