import { Link } from 'react-router';
import type { MessageKey } from '../../i18n/messages';
import { useT } from '../../i18n/translate';

const STEPS: { to: string; label: MessageKey }[] = [
  { to: '/settings', label: 'start.currency' },
  { to: '/income', label: 'start.income' },
  { to: '/expenses/new', label: 'start.expense' },
  { to: '/goals', label: 'start.goal' },
];

/** Shown on a month with nothing in it, so a new person knows what to do first. */
export function GetStartedCard() {
  const { t } = useT();
  return (
    <section
      aria-labelledby="start-title"
      className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
    >
      <h2 id="start-title" className="font-display text-lg font-semibold text-emerald-900">
        {t('start.title')}
      </h2>
      <p className="mt-1 text-sm text-emerald-900">{t('start.intro')}</p>
      <ol className="mt-3 flex flex-col gap-2">
        {STEPS.map((step, index) => (
          <li key={step.to}>
            <Link
              to={step.to}
              className="flex min-h-11 items-center gap-3 rounded-xl bg-white px-3 text-sm font-medium text-gray-800 shadow-sm"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 text-xs text-white">
                {index + 1}
              </span>
              {t(step.label)}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
