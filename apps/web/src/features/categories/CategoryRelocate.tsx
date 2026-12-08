import type { CategoryGroupResponse, CategoryResponse } from '@pennypeak/shared';
import { useState } from 'react';
import type { MessageKey } from '../../i18n/messages';
import { useT } from '../../i18n/translate';
import type { CategoryActions } from './categoryActions';
import { smallButton as small } from './ItemRow';

interface Props {
  category: CategoryResponse;
  actions: CategoryActions;
}

/** Move a category to another group, or merge it into another category (NM-38, NM-39). */
export function CategoryRelocate({ category, actions }: Props) {
  const { t } = useT();
  const [mode, setMode] = useState<'move' | 'merge' | null>(null);
  const [choice, setChoice] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);

  const groups: CategoryGroupResponse[] = actions.groups.filter((g) => !g.archived);
  const moveTargets = groups.filter((g) => g.id !== category.groupId);
  const mergeTargets = groups.flatMap((g) =>
    g.categories
      .filter((c) => !c.archived && c.id !== category.id)
      .map((c) => ({ ...c, group: g })),
  );

  function close() {
    setMode(null);
    setChoice('');
    setConfirm(null);
  }

  if (mode === null) {
    return (
      <>
        <button
          type="button"
          disabled={actions.busy || moveTargets.length === 0}
          onClick={() => setMode('move')}
          aria-label={t('cat.moveToName', { name: category.name })}
          className={small}
        >
          {t('cat.moveTo')}
        </button>
        <button
          type="button"
          disabled={actions.busy || mergeTargets.length === 0}
          onClick={() => setMode('merge')}
          aria-label={t('cat.mergeIntoName', { name: category.name })}
          className={small}
        >
          {t('cat.mergeInto')}
        </button>
      </>
    );
  }

  const options =
    mode === 'move'
      ? moveTargets.map((g) => ({ id: g.id, label: g.name }))
      : mergeTargets.map((c) => ({ id: c.id, label: `${c.group.name} › ${c.name}` }));

  return (
    <div
      role="group"
      aria-label={
        mode === 'move'
          ? t('cat.moveGroupLabel', { name: category.name })
          : t('cat.mergeLabel', { name: category.name })
      }
      className="flex w-full basis-full flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm"
    >
      {confirm === null ? (
        <>
          <select
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
            aria-label={mode === 'move' ? t('cat.targetGroup') : t('cat.mergeTarget')}
            className="min-h-9 rounded-xl border border-gray-300 bg-white px-2 py-1"
          >
            <option value="">{t('cat.choose')}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={actions.busy || choice === ''}
            className={small}
            onClick={async () => {
              if (mode === 'move') {
                if (await actions.moveToGroup(category.id, choice)) close();
                return;
              }
              const usage = await actions.usage(category.id);
              const target = options.find((o) => o.id === choice)?.label ?? '';
              if (usage) {
                const count = (n: number, one: MessageKey, many: MessageKey) =>
                  t(n === 1 ? one : many, { n: String(n) });
                setConfirm(
                  t('cat.mergeText', {
                    expenses: count(usage.transactions, 'cat.expenseOne', 'cat.expenseMany'),
                    bills: count(usage.obligations, 'cat.billOne', 'cat.billMany'),
                    target,
                    name: category.name,
                  }),
                );
              }
            }}
          >
            {mode === 'move' ? t('cat.move') : t('cat.continue')}
          </button>
        </>
      ) : (
        <>
          <span className="mr-auto">{confirm}</span>
          <button
            type="button"
            disabled={actions.busy}
            aria-label={t('cat.confirmMerge', { name: category.name })}
            className="min-h-9 rounded-xl bg-amber-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
            onClick={async () => {
              if (await actions.merge(category.id, choice)) close();
            }}
          >
            {t('cat.merge')}
          </button>
        </>
      )}
      <button type="button" onClick={close} className={small}>
        {t('common.cancel')}
      </button>
    </div>
  );
}
