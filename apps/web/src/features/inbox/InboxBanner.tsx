import type { InboxResponse } from '@pennypeak/shared';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';

/** A link to the Review inbox with how many emails wait; nothing at all when none do or it cannot be loaded. */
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

  if (count === 0) return null;
  return (
    <Link
      to="/inbox"
      className="mt-3 flex min-h-11 items-center justify-between rounded-xl bg-emerald-50 px-4 text-sm font-medium text-emerald-900"
    >
      <span>{t('inbox.open')}</span>
      <span>{t('inbox.banner', { count })}</span>
    </Link>
  );
}
