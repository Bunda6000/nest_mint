import type { CategoryGroupResponse } from '@nestmint/shared';
import { useState } from 'react';
import type { CategoryActions } from './categoryActions';
import { CategoryRelocate } from './CategoryRelocate';
import { useT } from '../../i18n/translate';
import { ItemRow } from './ItemRow';
import { NameForm } from './NameForm';

interface GroupCardProps {
  group: CategoryGroupResponse;
  /** Active groups, in order: decides which arrows are available. */
  position: { index: number; count: number } | null;
  actions: CategoryActions;
}

/** A group with its categories in edit mode. */
export function GroupCard({ group, position, actions }: GroupCardProps) {
  const { t } = useT();
  const [adding, setAdding] = useState(false);
  const active = group.categories.filter((category) => !category.archived);
  const activeCount = active.length;

  return (
    <li
      className={`overflow-hidden rounded-2xl border shadow-sm ${
        group.archived ? 'border-gray-200 bg-gray-50' : 'border-emerald-100 bg-white'
      }`}
    >
      <div className={`px-4 py-3 ${group.archived ? 'bg-gray-100' : 'bg-emerald-50'}`}>
        <ItemRow
          heading
          name={group.name}
          archived={group.archived}
          canRestore
          canMoveUp={position !== null && position.index > 0}
          canMoveDown={position !== null && position.index < position.count - 1}
          busy={actions.busy}
          archiveNote={
            activeCount > 0
              ? t(activeCount === 1 ? 'cat.archiveNoteOne' : 'cat.archiveNoteMany', {
                  n: String(activeCount),
                })
              : ''
          }
          onRename={(name) => actions.rename('group', group.id, name)}
          onMove={(direction) => void actions.moveGroup(group.id, direction)}
          onArchive={() => void actions.setArchived('group', group.id, true)}
          onRestore={() => void actions.setArchived('group', group.id, false)}
        />
      </div>

      {!group.archived && group.categories.length === 0 && (
        <p className="px-4 pt-3 text-sm text-gray-600">{t('cat.emptyGroup')}</p>
      )}

      <ul className="flex flex-col divide-y divide-gray-100 px-4">
        {group.categories.map((category) => {
          const index = active.findIndex((candidate) => candidate.id === category.id);
          return (
            <li key={category.id} className="py-2.5">
              <ItemRow
                name={category.name}
                archived={category.archived}
                canRestore={!group.archived}
                canMoveUp={index > 0}
                canMoveDown={index >= 0 && index < activeCount - 1}
                busy={actions.busy}
                onRename={(name) => actions.rename('category', category.id, name)}
                onMove={(direction) => void actions.moveCategory(group.id, category.id, direction)}
                onArchive={() => void actions.setArchived('category', category.id, true)}
                onRestore={() => void actions.setArchived('category', category.id, false)}
              >
                {!category.archived && !group.archived && (
                  <CategoryRelocate category={category} actions={actions} />
                )}
              </ItemRow>
            </li>
          );
        })}
      </ul>

      {!group.archived && (
        <div className="border-t border-gray-100 p-4">
          {adding ? (
            <NameForm
              label={t('cat.newCategoryIn', { name: group.name })}
              submitLabel={t('cat.add')}
              busy={actions.busy}
              onSubmit={(name) => actions.addCategory(group.id, name)}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              aria-label={t('cat.addCategoryTo', { name: group.name })}
              className="flex min-h-10 w-full items-center justify-center rounded-xl border border-dashed border-emerald-300 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
            >
              {t('cat.addCategory')}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
