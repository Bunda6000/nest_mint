import type { CategoriesResponse, CategoryUsageResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { errorText } from '../../api/errorMessage';
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { useAuth } from '../auth/AuthContext';
import type { CategoryActions, ItemKind } from './categoryActions';
import { GroupCard } from './GroupCard';
import { NameForm } from './NameForm';
import { SortableItem } from './Sortable';
import { useT } from '../../i18n/translate';

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: CategoriesResponse };

const itemPath = (kind: ItemKind, id: string) =>
  kind === 'group' ? `/categories/groups/${id}` : `/categories/${id}`;

/** The ids with the item at `index` swapped with its neighbour. */
function swapped(ids: string[], id: string, direction: -1 | 1): string[] | null {
  const index = ids.indexOf(id);
  const other = index + direction;
  if (index < 0 || other < 0 || other >= ids.length) return null;
  const next = [...ids];
  [next[index], next[other]] = [next[other]!, next[index]!];
  return next;
}

export function CategoriesPage() {
  const { authedGet, authedSend } = useAuth();
  const { t, category: label } = useT();
  const [editing, setEditing] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [addingGroup, setAddingGroup] = useState(false);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** The last thing archived, so one tap can bring it back. */
  const [undo, setUndo] = useState<{ kind: ItemKind; id: string; name: string } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);
  /** Groups folded to just their title, in both the plain list and the editor. */
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const includeArchived = editing && showArchived;

  useEffect(() => {
    let active = true;
    authedGet<CategoriesResponse>(
      includeArchived ? '/categories?includeArchived=true' : '/categories',
    )
      .then((data) => active && setLoad({ status: 'ready', data }))
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, includeArchived, attempt]);

  /** Runs a change, shows its error, and reloads the list when it worked or the list was out of date. */
  async function run(change: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setProblem(null);
    try {
      await change();
      setAttempt((n) => n + 1);
      return true;
    } catch (error) {
      setProblem(errorText(error, t, 'goals.problem'));
      if (error instanceof ApiError && error.code === 'CONFLICT') setAttempt((n) => n + 1);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const groups = load.status === 'ready' ? load.data.groups : [];
  const activeGroupIds = groups.filter((g) => !g.archived).map((g) => g.id);
  const allCollapsed = groups.length > 0 && groups.every((g) => collapsed.includes(g.id));
  const toggle = (id: string) =>
    setCollapsed((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));

  /** Shows a new order at once, then saves it; the list is reloaded if saving failed. */
  async function reorder(
    apply: (data: CategoriesResponse) => CategoriesResponse,
    save: () => Promise<unknown>,
  ) {
    setLoad((now) => (now.status === 'ready' ? { status: 'ready', data: apply(now.data) } : now));
    if (!(await run(save))) setAttempt((n) => n + 1);
  }

  function onGroupDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = activeGroupIds.indexOf(String(active.id));
    const to = activeGroupIds.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    void actions.reorderGroups(arrayMove(activeGroupIds, from, to));
  }

  const actions: CategoryActions = {
    busy,
    groups,
    reorderGroups: (ids) =>
      reorder(
        (data) => ({
          ...data,
          groups: [
            ...ids.map((id) => data.groups.find((g) => g.id === id)!),
            ...data.groups.filter((g) => !ids.includes(g.id)),
          ],
        }),
        () => authedSend('PUT', '/categories/groups/order', { ids }),
      ).then(() => true),
    reorderCategories: (groupId, ids) =>
      reorder(
        (data) => ({
          ...data,
          groups: data.groups.map((g) =>
            g.id !== groupId
              ? g
              : {
                  ...g,
                  categories: [
                    ...ids.map((id) => g.categories.find((c) => c.id === id)!),
                    ...g.categories.filter((c) => !ids.includes(c.id)),
                  ],
                },
          ),
        }),
        () => authedSend('PUT', `/categories/groups/${groupId}/order`, { ids }),
      ).then(() => true),
    addGroup: (name) => run(() => authedSend('POST', '/categories/groups', { name })),
    addCategory: (groupId, name) => run(() => authedSend('POST', '/categories', { groupId, name })),
    rename: (kind, id, name) => run(() => authedSend('PATCH', itemPath(kind, id), { name })),
    setArchived: async (kind, id, archived) => {
      const done = await run(() => authedSend('PATCH', itemPath(kind, id), { archived }));
      if (done && archived) {
        const name =
          kind === 'group'
            ? groups.find((g) => g.id === id)?.name
            : groups.flatMap((g) => g.categories).find((c) => c.id === id)?.name;
        setUndo({ kind, id, name: name ?? '' });
      }
      return done;
    },
    moveToGroup: (categoryId, groupId) =>
      run(() => authedSend('PATCH', `/categories/${categoryId}`, { groupId })),
    usage: async (categoryId) => {
      setProblem(null);
      try {
        return await authedGet<CategoryUsageResponse>(`/categories/${categoryId}/usage`);
      } catch (error) {
        setProblem(errorText(error, t, 'goals.problem'));
        return null;
      }
    },
    merge: (sourceId, targetId) =>
      run(() =>
        authedSend('POST', `/categories/${sourceId}/merge`, { targetCategoryId: targetId }),
      ),
    moveGroup: async (id, direction) => {
      const ids = swapped(activeGroupIds, id, direction);
      return ids ? run(() => authedSend('PUT', '/categories/groups/order', { ids })) : false;
    },
    moveCategory: async (groupId, id, direction) => {
      const group = groups.find((g) => g.id === groupId);
      const current = (group?.categories ?? []).filter((c) => !c.archived).map((c) => c.id);
      const ids = swapped(current, id, direction);
      return ids
        ? run(() => authedSend('PUT', `/categories/groups/${groupId}/order`, { ids }))
        : false;
    },
  };

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4 md:p-6">
      <Link to="/" className="text-sm text-emerald-700 underline">
        {t('inc.back')}
      </Link>
      <div className="sticky top-0 z-10 -mx-4 mt-1 flex items-center justify-between gap-4 bg-gray-50/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:px-0">
        <h1 className="font-display text-xl font-bold sm:text-2xl">{t('cat.title')}</h1>
        {load.status === 'ready' && (
          <button
            type="button"
            onClick={() => {
              setEditing((value) => !value);
              setProblem(null);
              setAddingGroup(false);
            }}
            className={`min-h-10 rounded-xl px-4 text-sm font-medium ${
              editing
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'border border-gray-300 bg-white hover:bg-gray-50'
            }`}
          >
            {editing ? t('cat.done') : t('cat.edit')}
          </button>
        )}
      </div>

      {load.status === 'ready' && groups.length > 1 && (
        <button
          type="button"
          onClick={() => setCollapsed(allCollapsed ? [] : groups.map((g) => g.id))}
          className="mt-1 min-h-10 text-sm font-medium text-emerald-700 underline"
        >
          {t(allCollapsed ? 'cat.expandAll' : 'cat.collapseAll')}
        </button>
      )}

      {load.status === 'loading' && (
        <p className="mt-6 text-gray-600" role="status">
          {t('cat.loading')}
        </p>
      )}

      {load.status === 'error' && (
        <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>
            <LoadErrorText message="cat.loadError" />
          </p>
          <button
            type="button"
            onClick={() => {
              setLoad({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
            className="mt-2 rounded-xl border border-red-300 px-3 py-1.5 hover:bg-red-100"
          >
            {t('home.tryAgain')}
          </button>
        </div>
      )}

      {load.status === 'ready' && editing && (
        <label className="mt-4 flex items-center gap-2 text-sm text-gray-700 accent-emerald-700">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(event) => setShowArchived(event.target.checked)}
          />
          {t('cat.showArchived')}
        </label>
      )}

      {problem && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {problem}
        </p>
      )}

      {load.status === 'ready' && !editing && (
        <ul className="mt-6 flex flex-col gap-4">
          {groups.map((group) => (
            <li
              key={group.id}
              className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm"
            >
              <div className="relative bg-emerald-50">
                <h2 className="flex min-h-12 items-center pl-10 pr-12 font-display text-lg font-semibold text-emerald-900">
                  {label(group.name)}
                </h2>
                <button
                  type="button"
                  onClick={() => toggle(group.id)}
                  aria-expanded={!collapsed.includes(group.id)}
                  aria-label={t(collapsed.includes(group.id) ? 'cat.expand' : 'cat.collapse', {
                    name: label(group.name),
                  })}
                  className="absolute inset-0 flex items-center px-4 text-emerald-900"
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
                    className={collapsed.includes(group.id) ? '-rotate-90' : ''}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-600">
                  {group.categories.length}
                </span>
              </div>
              {!collapsed.includes(group.id) && (
                <ul className="flex flex-wrap gap-2 p-4">
                  {group.categories.map((category) => (
                    <li
                      key={category.id}
                      className="rounded-full border border-emerald-100 bg-emerald-50/50 px-3 py-1.5 text-sm text-gray-800"
                    >
                      {label(category.name)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {load.status === 'ready' && editing && (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onGroupDragEnd}
          >
            <SortableContext items={activeGroupIds} strategy={verticalListSortingStrategy}>
              <ul className="mt-4 flex flex-col gap-4">
                {groups.map((group) => {
                  const index = activeGroupIds.indexOf(group.id);
                  const card = (handle?: ReactNode) => (
                    <GroupCard
                      group={group}
                      position={index >= 0 ? { index, count: activeGroupIds.length } : null}
                      actions={actions}
                      handle={handle}
                      collapsed={collapsed.includes(group.id)}
                      onToggle={() => toggle(group.id)}
                    />
                  );
                  return group.archived ? (
                    <li key={group.id}>{card()}</li>
                  ) : (
                    <SortableItem key={group.id} id={group.id} name={group.name}>
                      {(handle) => card(handle)}
                    </SortableItem>
                  );
                })}
              </ul>
            </SortableContext>
          </DndContext>
          <div className="mt-4">
            {addingGroup ? (
              <NameForm
                label={t('cat.newGroup')}
                submitLabel={t('cat.add')}
                busy={busy}
                onSubmit={actions.addGroup}
                onCancel={() => setAddingGroup(false)}
              />
            ) : (
              <button
                type="button"
                onClick={() => setAddingGroup(true)}
                className="flex min-h-11 w-full items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-white text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                {t('cat.addGroup')}
              </button>
            )}
          </div>
        </>
      )}
      {undo && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[132px] z-30 mx-auto flex max-w-md items-center rounded-2xl bg-gray-900 py-1.5 pl-4 pr-1.5 text-sm text-gray-50 shadow-lg lg:bottom-20"
        >
          <span className="mr-auto">{t('cat.archivedToast', { name: label(undo.name) })}</span>
          <button
            type="button"
            onClick={() => {
              const item = undo;
              setUndo(null);
              void actions.setArchived(item.kind, item.id, false);
            }}
            className="min-h-11 rounded-xl px-4 font-semibold text-emerald-500"
          >
            {t('cat.undo')}
          </button>
        </div>
      )}
    </section>
  );
}
