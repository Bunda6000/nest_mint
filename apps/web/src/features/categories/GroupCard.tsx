import type { CategoryGroupResponse } from '@pennypeak/shared';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { type ReactNode, useState } from 'react';
import type { CategoryActions } from './categoryActions';
import { CategoryRelocate } from './CategoryRelocate';
import { useT } from '../../i18n/translate';
import { swipeIcons, SwipeRow } from '../../components/SwipeRow';
import { ItemRow } from './ItemRow';
import { NameForm } from './NameForm';
import { SortableItem } from './Sortable';

interface GroupCardProps {
  group: CategoryGroupResponse;
  /** Active groups, in order: decides which arrows are available. */
  position: { index: number; count: number } | null;
  actions: CategoryActions;
  /** The group's own drag handle, when groups can be reordered. */
  handle?: ReactNode;
  collapsed: boolean;
  onToggle: () => void;
}

/** A group with its categories in edit mode. */
export function GroupCard({
  group,
  position,
  actions,
  handle,
  collapsed,
  onToggle,
}: GroupCardProps) {
  const { t } = useT();
  const [adding, setAdding] = useState(false);
  const active = group.categories.filter((category) => !category.archived);
  const archivedItems = group.categories.filter((category) => category.archived);
  const activeCount = active.length;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active: moved, over }: DragEndEvent) {
    if (!over || moved.id === over.id) return;
    const ids = active.map((category) => category.id);
    const from = ids.indexOf(String(moved.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    void actions.reorderCategories(group.id, arrayMove(ids, from, to));
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border shadow-sm ${
        group.archived ? 'border-gray-200 bg-gray-50' : 'border-emerald-100 bg-white'
      }`}
    >
      <div
        className={`flex items-start gap-1 px-2 py-3 pr-4 ${group.archived ? 'bg-gray-100' : 'bg-emerald-50'}`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={t(collapsed ? 'cat.expand' : 'cat.collapse', { name: group.name })}
          className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-white/60"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={collapsed ? '-rotate-90' : ''}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <ItemRow
            heading
            handle={handle}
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
      </div>

      {collapsed ? (
        <p className="px-4 py-2 text-sm text-gray-600">
          {t(group.categories.length === 1 ? 'cat.countOne' : 'cat.countMany', {
            n: String(group.categories.length),
          })}
        </p>
      ) : (
        <>
          {!group.archived && group.categories.length === 0 && (
            <p className="px-4 pt-3 text-sm text-gray-600">{t('cat.emptyGroup')}</p>
          )}

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={active.map((c) => c.id)} strategy={verticalListSortingStrategy}>
              <ul className="flex flex-col divide-y divide-gray-100 px-4">
                {active.map((category, index) => (
                  <SortableItem
                    key={category.id}
                    id={category.id}
                    name={category.name}
                    className="bg-white"
                  >
                    {(rowHandle) => (
                      <SwipeRow
                        className="-mx-4"
                        contentClassName="px-4 py-2.5"
                        disabled={actions.busy || group.archived}
                        left={{
                          label: t('cat.archive'),
                          name: t('cat.archiveName', { name: category.name }),
                          icon: swipeIcons.archive,
                          onAction: () => void actions.setArchived('category', category.id, true),
                        }}
                      >
                        <ItemRow
                          handle={rowHandle}
                          name={category.name}
                          archived={false}
                          canRestore={!group.archived}
                          canMoveUp={index > 0}
                          canMoveDown={index < activeCount - 1}
                          busy={actions.busy}
                          onRename={(name) => actions.rename('category', category.id, name)}
                          onMove={(direction) =>
                            void actions.moveCategory(group.id, category.id, direction)
                          }
                          onArchive={() => void actions.setArchived('category', category.id, true)}
                          onRestore={() => void actions.setArchived('category', category.id, false)}
                        >
                          {!group.archived && (
                            <CategoryRelocate category={category} actions={actions} />
                          )}
                        </ItemRow>
                      </SwipeRow>
                    )}
                  </SortableItem>
                ))}
                {archivedItems.map((category) => (
                  <li key={category.id} className="py-2.5">
                    <ItemRow
                      name={category.name}
                      archived
                      canRestore={!group.archived}
                      canMoveUp={false}
                      canMoveDown={false}
                      busy={actions.busy}
                      onRename={(name) => actions.rename('category', category.id, name)}
                      onMove={() => undefined}
                      onArchive={() => undefined}
                      onRestore={() => void actions.setArchived('category', category.id, false)}
                    />
                  </li>
                ))}
              </ul>
            </SortableContext>
          </DndContext>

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
        </>
      )}
    </div>
  );
}
