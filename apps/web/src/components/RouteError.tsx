import { Link } from 'react-router';
import { useT } from '../i18n/translate';

/** Shown instead of a blank screen when a page crashes while rendering. */
export function RouteError() {
  const { t } = useT();
  return (
    <section role="alert" className="mx-auto max-w-md p-4 md:p-6 text-center md:mt-24">
      <h1 className="font-display text-xl font-bold sm:text-2xl">{t('state.crashTitle')}</h1>
      <p className="mt-3 text-gray-600">{t('state.crashBody')}</p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
        >
          {t('state.reload')}
        </button>
        <a href="/" className="min-h-11 rounded-xl border border-gray-300 px-4 py-2">
          {t('state.goHome')}
        </a>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  const { t } = useT();
  return (
    <section className="mx-auto max-w-md p-4 md:p-6 text-center md:mt-24">
      <h1 className="font-display text-xl font-bold sm:text-2xl">{t('state.notFoundTitle')}</h1>
      <p className="mt-3 text-gray-600">{t('state.notFoundBody')}</p>
      <Link
        to="/"
        className="mt-6 inline-block min-h-11 rounded-xl bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
      >
        {t('state.goHome')}
      </Link>
    </section>
  );
}
