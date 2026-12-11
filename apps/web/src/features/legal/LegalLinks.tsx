import { Link } from 'react-router';
import { useT } from '../../i18n/translate';

/**
 * The privacy policy and the account deletion page, linked from screens anyone can open. The
 * sign-up screens leave the deletion link out: it only confuses someone who has no account yet.
 */
export function LegalLinks({ deletion = true }: { deletion?: boolean }) {
  const { t } = useT();
  return (
    <p className="mt-8 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
      <Link to="/privacy" className="underline hover:text-gray-700">
        {t('legal.privacy')}
      </Link>
      {deletion && (
        <Link to="/delete-account" className="underline hover:text-gray-700">
          {t('legal.deleteHelp')}
        </Link>
      )}
    </p>
  );
}
