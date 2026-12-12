import type { SavingsIdeasResponse } from '@pennypeak/shared';
import { useEffect, useState } from 'react';
import { useT } from '../../i18n/translate';
import { ideaText } from '../coach/ideaText';
import { useAuth } from '../auth/AuthContext';
import { formatMoney } from '../../money';
import { currentMonth } from '../spending/months';

export interface IdeaPreset {
  categoryId: string;
  amountMinor: number;
}

/** NM-70: where the money could be saved, each idea with why it was raised and how it was calculated. */
export function SavingsIdeas({ onTry }: { onTry: (preset: IdeaPreset) => void }) {
  const { authedGet } = useAuth();
  const { t, language, category } = useT();
  const [data, setData] = useState<SavingsIdeasResponse | null>(null);

  useEffect(() => {
    let active = true;
    authedGet<SavingsIdeasResponse>(`/insights/ideas?month=${currentMonth()}`)
      .then((value) => active && setData(value))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authedGet]);

  if (!data) return null;
  if (data.ideas.length === 0) {
    return (
      <section
        aria-label={t('forecast.ideas.title')}
        className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm p-4 text-sm"
      >
        <h2 className="font-display text-base font-semibold">{t('forecast.ideas.title')}</h2>
        <p className="mt-1 text-gray-600">{t('forecast.ideas.empty')}</p>
      </section>
    );
  }

  return (
    <section
      aria-label={t('forecast.ideas.title')}
      className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm p-4"
    >
      <h2 className="font-display text-base font-semibold">{t('forecast.ideas.title')}</h2>
      {data.totalMonthlyMinor > 0 && (
        <p className="mt-1 text-sm text-gray-700">
          {t('forecast.ideas.following')} <strong>{formatMoney(data.totalMonthlyMinor)}</strong>{' '}
          {t('forecast.ideas.aMonth')} <strong>{formatMoney(data.totalYearlyMinor)}</strong>{' '}
          {t('forecast.ideas.aYear')}
        </p>
      )}
      <ul className="mt-3 flex flex-col gap-3 text-sm">
        {data.ideas.map((idea) => {
          const text = ideaText(idea, { t, language, category });
          return (
            <li key={idea.id} className="rounded-xl bg-gray-50 p-3">
              <p className="font-medium">{text.title}</p>
              <p className="mt-1 text-gray-700">{text.why}</p>
              <p className="mt-1 text-gray-600">
                {t('forecast.ideas.calculation', { method: text.method })}
              </p>
              {idea.monthlyImpactMinor > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onTry({ categoryId: idea.categoryId, amountMinor: idea.monthlyImpactMinor })
                  }
                  aria-label={t('forecast.ideas.tryName', { title: text.title })}
                  className="mt-2 inline-flex min-h-10 items-center rounded-xl border border-emerald-500 bg-white px-3 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  {t('forecast.ideas.try')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
