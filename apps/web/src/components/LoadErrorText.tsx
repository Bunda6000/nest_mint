import type { MessageKey } from '../i18n/messages';
import { useT } from '../i18n/translate';
import { useOnlineStatus } from './useOnlineStatus';

/** A "could not load" message that says "no connection" instead when the device is offline. */
export function LoadErrorText({ message }: { message: MessageKey }) {
  const { t } = useT();
  const online = useOnlineStatus();
  return <>{t(online ? message : 'error.network')}</>;
}
