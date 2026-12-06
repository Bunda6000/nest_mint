import {
  FORECAST_MAX_CUTS,
  type CategoriesResponse,
  type ScenarioData,
  type ScenarioResponse,
} from '@nestmint/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { formatMonthYear } from '../goals/goalText';
import type { Currency } from '../home/currency';
import { formatAmount } from '../home/kpi';
import { currentMonth } from '../spending/months';
import type { IdeaPreset } from './SavingsIdeas';

const parseInt10 = (value: string): number | null => {
  const cleaned = value.replace(/[ ,]/g, '');
  if (cleaned === '' || !/^-?\d+$/.test(cleaned)) return null;
  return Number(cleaned);
};

interface CutRow {
  categoryId: string;
  amount: string;
}

/** NM-61: "what happens if…": change income or spending and see the future recalculated. */
export function ScenarioPanel({
  months,
  preset,
  currency,
}: {
  months: number;
  preset?: IdeaPreset;
  currency: Currency;
}) {
  const { authedGet, authedSend } = useAuth();
  const { t } = useT();
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [incomePercent, setIncomePercent] = useState('');
  const [expenseChange, setExpenseChange] = useState('');
  const [cutRows, setCutRows] = useState<CutRow[]>([
    { categoryId: preset?.categoryId ?? '', amount: preset ? String(preset.amountMkd) : '' },
  ]);
  const changeRow = (index: number, change: Partial<CutRow>) =>
    setCutRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const [result, setResult] = useState<ScenarioResponse | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    authedGet<CategoriesResponse>('/categories')
      .then((data) => {
        if (!active) return;
        setCategories(
          data.groups.flatMap((g) => g.categories.map((c) => ({ id: c.id, name: c.name }))),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authedGet]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    const body: Partial<ScenarioData> & { months: number } = { months };
    if (incomePercent.trim() !== '') {
      const value = Number(incomePercent.replace(',', '.'));
      if (Number.isNaN(value)) return setProblem(t('forecast.errIncome'));
      body.incomeChangePercent = value;
    }
    if (expenseChange.trim() !== '') {
      const value = parseInt10(expenseChange);
      if (value === null) return setProblem(t('forecast.errSpending'));
      body.expenseChangeMkd = value;
    }
    const picked = cutRows.filter((row) => row.categoryId !== '');
    if (new Set(picked.map((row) => row.categoryId)).size < picked.length)
      return setProblem(t('forecast.errDuplicate'));
    if (picked.length > 0) {
      const cuts: NonNullable<ScenarioData['cuts']> = [];
      for (const row of picked) {
        const amount = parseInt10(row.amount);
        if (amount === null || amount <= 0) return setProblem(t('forecast.errCut'));
        cuts.push({ categoryId: row.categoryId, reduceMkd: amount });
      }
      body.cuts = cuts;
    }
    setBusy(true);
    try {
      setResult(await authedSend<ScenarioResponse>('POST', '/forecast/scenario', body));
    } catch (error) {
      setResult(null);
      setProblem(
        error instanceof ApiError
          ? (Object.values(error.details)[0] ?? error.message)
          : t('goals.problem'),
      );
    } finally {
      setBusy(false);
    }
  }

  const field = 'mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2';

  return (
    <section
      aria-label={t('forecast.whatIf')}
      className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm p-4"
    >
      <h2 className="font-display text-base font-semibold">{t('forecast.whatIfTitle')}</h2>
      <form onSubmit={submit} className="mt-2 flex flex-col gap-3 text-sm">
        <label>
          {t('forecast.income')}
          <input
            inputMode="decimal"
            placeholder={t('forecast.incomePh')}
            value={incomePercent}
            onChange={(e) => setIncomePercent(e.target.value)}
            className={field}
          />
        </label>
        <label>
          {t('forecast.spending')}
          <input
            inputMode="numeric"
            placeholder={t('forecast.spendingPh')}
            value={expenseChange}
            onChange={(e) => setExpenseChange(e.target.value)}
            className={field}
          />
        </label>
        {cutRows.map((row, index) => (
          <div key={index} className="flex items-end gap-2">
            <label className="flex-1">
              {index === 0 ? t('forecast.spendLess') : t('forecast.spendLessN', { n: index + 1 })}
              <select
                value={row.categoryId}
                onChange={(e) => changeRow(index, { categoryId: e.target.value })}
                className={field}
              >
                <option value="">—</option>
                {categories.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    disabled={cutRows.some((r, i) => i !== index && r.categoryId === c.id)}
                  >
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="w-32">
              {index === 0 ? t('forecast.by') : t('forecast.byN', { n: index + 1 })}
              <input
                inputMode="numeric"
                value={row.amount}
                onChange={(e) => changeRow(index, { amount: e.target.value })}
                className={field}
              />
            </label>
            {cutRows.length > 1 && (
              <button
                type="button"
                aria-label={t('forecast.removeCut', { n: index + 1 })}
                onClick={() => setCutRows((rows) => rows.filter((_, i) => i !== index))}
                className="mb-2 px-2 text-gray-600"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {cutRows.length < FORECAST_MAX_CUTS && (
          <button
            type="button"
            onClick={() => setCutRows((rows) => [...rows, { categoryId: '', amount: '' }])}
            className="self-start text-emerald-700 underline"
          >
            {t('forecast.addCategory')}
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="self-start min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 text-white disabled:opacity-60"
        >
          {t('forecast.calculate')}
        </button>
      </form>

      {problem && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {problem}
        </p>
      )}

      {result && <ScenarioResult result={result} months={months} currency={currency} />}
    </section>
  );
}

function ScenarioResult({
  result,
  months,
  currency,
}: {
  result: ScenarioResponse;
  months: number;
  currency: Currency;
}) {
  const { t } = useT();
  const money = (mkd: number) => formatAmount(mkd, currency, currentMonth());
  const { extraPerMonthMkd, extraSavedMkd } = result;
  const same = extraPerMonthMkd === 0;
  return (
    <div className="mt-4 text-sm" aria-label={t('forecast.result')}>
      <p>
        {same ? (
          t('forecast.same')
        ) : (
          <>
            <strong>
              {extraSavedMkd > 0 ? '+' : ''}
              {money(extraSavedMkd)}
            </strong>{' '}
            {t('forecast.overMonths', { months })}
          </>
        )}
      </p>
      {!same && (
        <p className="mt-1 text-gray-600">
          {t(extraPerMonthMkd > 0 ? 'forecast.calcMore' : 'forecast.calcLess', {
            amount: money(Math.abs(extraPerMonthMkd)),
            months,
            total: money(extraSavedMkd),
          })}
        </p>
      )}
      <p className="mt-2">
        {t('forecast.putAside', { months })} {money(result.baseline.totalNetMkd)} →{' '}
        <strong>{money(result.scenario.totalNetMkd)}</strong>
      </p>
      {result.scenario.endBalanceMkd !== null && result.baseline.endBalanceMkd !== null && (
        <p>
          {t('forecast.accountBalance')} {money(result.baseline.endBalanceMkd)} →{' '}
          <strong>{money(result.scenario.endBalanceMkd)}</strong>
        </p>
      )}
      {result.cuts.map((c) => (
        <p key={c.categoryId} className="text-gray-600">
          {t('forecast.cutLine', {
            name: c.categoryName,
            from: money(c.usualMkd),
            to: money(c.usualMkd - c.reduceMkd),
            yearly: money(c.reduceMkd * 12),
          })}
        </p>
      ))}

      {result.goals.length > 0 && (
        <div className="mt-3">
          <p className="font-medium">{t('forecast.goalsTitle')}</p>
          <ul className="mt-1 list-disc pl-5">
            {result.goals.map((g) => (
              <li key={g.goalId}>
                {g.name}:{' '}
                {g.scenarioCompletionMonth === null
                  ? t('forecast.noFinish')
                  : `${g.baselineCompletionMonth ? formatMonthYear(g.baselineCompletionMonth) : t('forecast.noDate')} → ${formatMonthYear(g.scenarioCompletionMonth)}`}
                {g.monthsSooner !== null && g.monthsSooner > 0 && (
                  <>
                    {' '}
                    {t(g.monthsSooner === 1 ? 'forecast.soonerOne' : 'forecast.soonerMany', {
                      n: g.monthsSooner,
                    })}
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.healthBefore.score !== null && result.healthAfter.score !== null && (
        <p className="mt-3">
          {t('forecast.health')} {result.healthBefore.score} →{' '}
          <strong>{result.healthAfter.score}</strong>
        </p>
      )}
    </div>
  );
}
