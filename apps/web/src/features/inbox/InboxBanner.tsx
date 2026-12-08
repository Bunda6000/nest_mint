import type { InboxResponse } from '@pennypeak/shared';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';

/** A link to the Review inbox, always there so the screen can be found; shows how many emails wait. */
export function InboxBanner() {
  const { authedGet } = useAuth();
  const { t } = useT();
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    authedGet<InboxResponse>('/inbox')
      .then((inbox) => active && setCount(Array.isArray(inbox?.items) ? inbox.items.length : 0))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authedGet]);

  return (
    <Link
      to="/inbox"
      className="mt-3 flex min-h-11 items-center justify-between rounded-xl bg-emerald-50 px-4 text-sm font-medium text-emerald-900"
    >
      <span>{t('inbox.open')}</span>
      <span>{count > 0 ? t('inbox.banner', { count }) : t('inbox.emptyShort')}</span>
    </Link>
  );
}
