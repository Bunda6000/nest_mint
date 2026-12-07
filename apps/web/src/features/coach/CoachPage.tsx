import type { SavingsIdeaResponse, SavingsIdeasResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { AskCoach } from '../forecast/AskCoach';
import { type Currency, useCurrency } from '../home/currency';
import { formatAmount } from '../home/kpi';
import { currentMonth } from '../spending/months';
import { readDismissed, saveDismissed } from './dismissed';

const CURRENCIES: Currency[] = ['EUR', 'MKD'];

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: SavingsIdeasResponse };

/** Phase 4/5: the coach in one place: the biggest opportunity, more ideas, and a box to ask. */
export function CoachPage() {
  const { authedGet } = useAuth();
  const { t } = useT();
  const navigate = useNavigate();
  const [currency, setCurrency] = useCurrency();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [dismissed, setDismissed] = useState<string[]>(() => readDismissed());
  const month = currentMonth();
  const money = (mkd: number) => formatAmount(mkd, currency, month);

  useEffect(() => {
    let active = true;
    authedGet<SavingsIdeasResponse>(`/insights/ideas?month=${month}`)
      .then((data) => active && setLoad({ status: 'ready', data }))
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, month, attempt]);

  const ideas = load.status === 'ready' ? load.data.ideas : [];
  const visible = ideas.filter((idea) => !dismissed.includes(idea.id));
  const hero = visible.find((idea) => idea.monthlyImpactMkd > 0) ?? null;
  const others = visible.filter((idea) => idea !== hero);

  const tryIt = (idea: SavingsIdeaResponse) =>
    navigate('/forecast', {
      state: { categoryId: idea.categoryId, amountMkd: idea.monthlyImpactMkd },
    });
  const dismiss = (idea: SavingsIdeaResponse) => {
    const next = [...dismissed, idea.id];
    setDismissed(next);
    saveDismissed(next);
  };

  const suggestions = [
    t('coach.chip.save'),
    t('coach.chip.score'),
    t('coach.chip.goals'),
    t('coach.chip.first'),
  ];

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4">
      <Link to="/" className="text-emerald-700 underline">
        {t('goals.home')}
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold">{t('coach.title')}</h1>
      <p className="text-sm text-gray-600">{t('coach.subtitle')}</p>

      <div role="group" aria-label={t('home.currency')} className="mt-3 flex gap-2">
        {CURRENCIES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={currency === option}
            onClick={() => setCurrency(option)}
            className="rounded-full border border-gray-200 bg-white px-3 py-1 text-sm text-gray-700 aria-pressed:border-emerald-700 aria-pressed:bg-emerald-700 aria-pressed:text-white"
          >
            {option}
          </button>
        ))}
      </div>

      {load.status === 'loading' && (
        <p role="status" className="mt-4 text-gray-500">
          {t('home.loading')}
        </p>
      )}
      {load.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          <LoadErrorText message="coach.loadError" />{' '}
          <button type="button" className="underline" onClick={() => setAttempt((n) => n + 1)}>
            {t('home.tryAgain')}
          </button>
        </p>
      )}

      {load.status === 'ready' && (
        <>
          {hero && (
            <section
              aria-label={t('coach.hero')}
              className="mt-4 rounded-2xl bg-emerald-800 p-5 text-white"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100">
                {t('coach.hero')}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold">{hero.title}</h2>
              <p className="mt-1 text-emerald-50">{hero.why}</p>
              <p className="mt-1 text-sm text-emerald-100">
                {t('forecast.ideas.calculation', { method: hero.method })}
              </p>
              <button
                type="button"
                onClick={() => tryIt(hero)}
                className="mt-3 rounded-xl bg-white px-4 py-2 font-medium text-emerald-800"
              >
                {t('forecast.ideas.try')}
              </button>
            </section>
          )}

          {visible.length === 0 && (
            <p className="mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm p-4 text-gray-700">
              {ideas.length === 0 ? t('forecast.ideas.empty') : t('coach.noneLeft')}
            </p>
          )}

          {others.length > 0 && (
            <div className="mt-6">
              <h2 className="font-display text-base font-semibold">{t('coach.more')}</h2>
              <ul className="mt-2 flex flex-col gap-3">
                {others.map((idea) => (
                  <li
                    key={idea.id}
                    className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4 text-sm"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-medium">{idea.title}</h3>
                      {idea.monthlyImpactMkd > 0 && (
                        <span className="whitespace-nowrap font-semibold text-emerald-800">
                          {t('coach.impact', { amount: money(idea.monthlyImpactMkd) })}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-gray-700">{idea.why}</p>
                    <p className="mt-1 rounded bg-gray-50 px-2 py-1 text-gray-600">
                      {t('forecast.ideas.calculation', { method: idea.method })}
                    </p>
                    <div className="mt-2 flex gap-3">
                      {idea.monthlyImpactMkd > 0 && (
                        <button
                          type="button"
                          onClick={() => tryIt(idea)}
                          aria-label={t('forecast.ideas.tryName', { title: idea.title })}
                          className="text-emerald-700 underline"
                        >
                          {t('forecast.ideas.try')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => dismiss(idea)}
                        aria-label={t('coach.notNowName', { title: idea.title })}
                        className="text-gray-600 underline"
                      >
                        {t('coach.notNow')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hero && (
            <p className="mt-2">
              <button
                type="button"
                onClick={() => dismiss(hero)}
                aria-label={t('coach.notNowName', { title: hero.title })}
                className="text-sm text-gray-600 underline"
              >
                {t('coach.notNow')}
              </button>
            </p>
          )}
        </>
      )}

      <p className="mt-6 text-xs text-gray-500">{t('coach.disclaimer')}</p>
      <AskCoach suggestions={suggestions} />
    </section>
  );
}
