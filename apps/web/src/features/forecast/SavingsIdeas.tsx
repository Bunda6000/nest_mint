import type { SavingsIdeasResponse } from '@nestmint/shared';
import { useEffect, useState } from 'react';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import type { Currency } from '../home/currency';
import { formatAmount } from '../home/kpi';
import { currentMonth } from '../spending/months';

export interface IdeaPreset {
  categoryId: string;
  amountMkd: number;
}

/** NM-70: where the money could be saved, each idea with why it was raised and how it was calculated. */
export function SavingsIdeas({
  onTry,
  currency,
}: {
  onTry: (preset: IdeaPreset) => void;
  currency: Currency;
}) {
  const { authedGet } = useAuth();
  const { t } = useT();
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
      {data.totalMonthlyMkd > 0 && (
        <p className="mt-1 text-sm text-gray-700">
          {t('forecast.ideas.following')}{' '}
          <strong>{formatAmount(data.totalMonthlyMkd, currency, currentMonth())}</strong>{' '}
          {t('forecast.ideas.aMonth')}{' '}
          <strong>{formatAmount(data.totalYearlyMkd, currency, currentMonth())}</strong>{' '}
          {t('forecast.ideas.aYear')}
        </p>
      )}
      <ul className="mt-3 flex flex-col gap-3 text-sm">
        {data.ideas.map((idea) => (
          <li key={idea.id} className="rounded-xl bg-gray-50 p-3">
            <p className="font-medium">{idea.title}</p>
            <p className="mt-1 text-gray-700">{idea.why}</p>
            <p className="mt-1 text-gray-500">
              {t('forecast.ideas.calculation', { method: idea.method })}
            </p>
            {idea.monthlyImpactMkd > 0 && (
              <button
                type="button"
                onClick={() =>
                  onTry({ categoryId: idea.categoryId, amountMkd: idea.monthlyImpactMkd })
                }
                aria-label={t('forecast.ideas.tryName', { title: idea.title })}
                className="mt-2 text-emerald-700 underline"
              >
                {t('forecast.ideas.try')}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
