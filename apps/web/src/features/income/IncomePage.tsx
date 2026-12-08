import type { CreateIncomeData, IncomeResponse, IncomesResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { errorText } from '../../api/errorMessage';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { IncomeForm } from './IncomeForm';
import { useUndoable } from '../../components/useUndoable';
import { IncomeItem } from './IncomeItem';

type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

export function IncomePage() {
  const { authedGet, authedSend } = useAuth();
  const { t } = useT();
  const [list, setList] = useState<Load<IncomesResponse>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    authedGet<IncomesResponse>('/income')
      .then((data) => active && setList({ status: 'ready', data }))
      .catch(() => active && setList({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, attempt]);

  const reload = () => setAttempt((n) => n + 1);

  async function add(values: CreateIncomeData) {
    await authedSend<IncomeResponse>('POST', '/income', values);
    setAdding(false);
    setProblem(null);
    reload();
  }

  async function edit(id: string, values: CreateIncomeData) {
    // The type cannot change, so only the fields that belong to it are sent.
    const body =
      values.recurrence === 'monthly'
        ? {
            name: values.name,
            amountMinor: values.amountMinor,
            startMonth: values.startMonth,
            endMonth: values.endMonth ?? null,
            payDay: values.payDay,
          }
        : { name: values.name, amountMinor: values.amountMinor, receivedOn: values.receivedOn };
    await authedSend('PATCH', `/income/${id}`, body);
    setProblem(null);
    reload();
  }

  const undoable = useUndoable();

  async function remove(id: string) {
    try {
      await authedSend('DELETE', `/income/${id}`);
      setProblem(null);
    } catch (error) {
      // Already gone (for example deleted on another device): the refreshed list shows that.
      if (!(error instanceof ApiError && error.status === 404)) {
        setProblem(errorText(error, t, 'inc.deleteFailed'));
      }
    }
    reload();
  }

  const busy = adding || editing;

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4 md:p-6">
      <Link to="/" className="text-sm text-emerald-700 underline">
        {t('inc.back')}
      </Link>
      <h1 className="mt-3 font-display text-xl font-bold sm:text-2xl">{t('inc.title')}</h1>

      {adding ? (
        <div className="mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm p-4">
          <p className="mb-3 font-medium">{t('inc.addTitle')}</p>
          <IncomeForm submitLabel={t('inc.save')} onSave={add} onCancel={() => setAdding(false)} />
        </div>
      ) : (
        <button
          type="button"
          disabled={editing}
          onClick={() => setAdding(true)}
          className="mt-4 w-full min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-3 font-medium text-white disabled:opacity-50"
        >
          {t('inc.add')}
        </button>
      )}

      {problem && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {problem}
        </p>
      )}

      {list.status === 'loading' && (
        <p className="mt-6 text-gray-600" role="status">
          {t('home.loading')}
        </p>
      )}

      {list.status === 'error' && (
        <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>
            <LoadErrorText message="inc.loadError" />
          </p>
          <button
            type="button"
            onClick={() => {
              setList({ status: 'loading' });
              reload();
            }}
            className="mt-2 rounded-xl border border-red-300 px-3 py-1.5 hover:bg-red-100"
          >
            {t('home.tryAgain')}
          </button>
        </div>
      )}

      {list.status === 'ready' &&
        (list.data.incomes.length === 0 ? (
          <p className="mt-6 text-sm text-gray-600">{t('inc.empty')}</p>
        ) : (
          <ul className="mt-6 flex flex-col divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            {list.data.incomes
              .filter((income) => income.id !== undoable.hiddenId)
              .map((income) => (
                <IncomeItem
                  key={income.id}
                  income={income}
                  locked={busy}
                  onEditing={setEditing}
                  onEdit={(values) => edit(income.id, values)}
                  onDelete={() => remove(income.id)}
                  onSwipeDelete={() =>
                    undoable.defer({
                      id: income.id,
                      message: t('inc.deletedToast'),
                      commit: () => remove(income.id),
                    })
                  }
                />
              ))}
          </ul>
        ))}
      {undoable.toast}
    </section>
  );
}
