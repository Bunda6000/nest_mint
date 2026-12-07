import type { CreateGoalData, GoalsResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { errorKey } from '../../api/errorMessage';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { type Currency, useCurrency } from '../home/currency';
import { formatAmount } from '../home/kpi';
import { currentMonth } from '../spending/months';
import { GoalCard } from './GoalCard';
import { NewGoalForm } from './NewGoalForm';

const CURRENCIES: Currency[] = ['EUR', 'MKD'];

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: GoalsResponse };

/** Phase 2: savings goals with progress and the monthly amount needed. */
export function GoalsPage() {
  const { authedGet, authedSend } = useAuth();
  const { t } = useT();
  const [currency, setCurrency] = useCurrency();
  const month = currentMonth();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    authedGet<GoalsResponse>(showArchived ? '/goals?includeArchived=true' : '/goals')
      .then((data) => active && setLoad({ status: 'ready', data }))
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, attempt, showArchived]);

  async function run(change: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setProblem(null);
    try {
      await change();
      setAttempt((n) => n + 1);
      return true;
    } catch (error) {
      setProblem(
        error instanceof ApiError
          ? errorKey(error)
            ? t(errorKey(error)!)
            : (Object.values(error.details)[0] ?? error.message)
          : t('goals.problem'),
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  const goals = load.status === 'ready' ? load.data.goals : [];
  const active = goals.filter((g) => !g.archived);
  const pace = active.filter((g) => g.status !== 'done').reduce((sum, g) => sum + g.paceMkd, 0);

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4">
      <Link to="/" className="text-emerald-700 underline">
        {t('goals.home')}
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold">{t('goals.title')}</h1>
      {active.length > 0 && (
        <p data-testid="goals-summary" className="text-sm text-gray-600">
          {t(active.length === 1 ? 'goals.summaryOne' : 'goals.summary', {
            saved: formatAmount(
              active.reduce((sum, g) => sum + g.savedMkd, 0),
              currency,
              month,
            ),
            count: active.length,
          })}
          {pace > 0 && t('goals.summaryPace', { pace: formatAmount(pace, currency, month) })}
        </p>
      )}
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
          {t('goals.loading')}
        </p>
      )}
      {load.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          <LoadErrorText message="goals.loadError" />{' '}
          <button type="button" className="underline" onClick={() => setAttempt((n) => n + 1)}>
            {t('home.tryAgain')}
          </button>
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {problem}
        </p>
      )}

      {load.status === 'ready' && (
        <>
          {goals.length === 0 && !adding && (
            <p className="mt-4 text-gray-600">{t('goals.empty')}</p>
          )}
          <ul className="mt-4 flex flex-col gap-3">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                currency={currency}
                month={month}
                busy={busy}
                onContribute={(id, amountMkd, occurredOn) =>
                  run(() =>
                    authedSend('POST', `/goals/${id}/contributions`, { amountMkd, occurredOn }),
                  )
                }
                onArchive={(id, archived) =>
                  void run(() => authedSend('PATCH', `/goals/${id}`, { archived }))
                }
              />
            ))}
          </ul>

          {adding ? (
            <NewGoalForm
              busy={busy}
              onCancel={() => setAdding(false)}
              onCreate={async (data: CreateGoalData) => {
                const ok = await run(() => authedSend('POST', '/goals', data));
                if (ok) setAdding(false);
                return ok;
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-4 text-sm text-emerald-700 underline"
            >
              {t('goals.new')}
            </button>
          )}

          <label className="mt-4 flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            {t('goals.showArchived')}
          </label>
        </>
      )}
    </section>
  );
}
