import type { CategoryGroupResponse, CategoryResponse, GroupResponse } from '@pennypeak/shared';
import { MAX_CATEGORY_NAME_LENGTH } from '@pennypeak/shared';
import { useEffect, useId, useRef, useState } from 'react';
import { useT } from '../../i18n/translate';

interface Props {
  id: string;
  groups: CategoryGroupResponse[];
  value: string;
  onChange: (value: string) => void;
  /** Extra choices before the categories, e.g. "Income" or "Skip". */
  extra?: ReadonlyArray<{ value: string; label: string }>;
  placeholder: string;
  /** Every group, empty ones too. With `onCreate`, it lets the list offer "+ Add new category". */
  allGroups?: CategoryGroupResponse[];
  onCreate?: (groupId: string, name: string) => Promise<CategoryResponse>;
  /** With this, the group choice also offers "+ New group…". */
  onCreateGroup?: (name: string) => Promise<GroupResponse>;
  /** Colours the field: nothing chosen yet, filled in by the app, or chosen by the person. */
  tone?: 'empty' | 'suggested' | 'set';
}

const NEW_GROUP = '__new-group__';

/** Lower case without accents, so "cafe" finds "Café". */
function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

const TONES = {
  none: 'border-gray-300',
  empty: 'border-amber-500 bg-amber-50',
  suggested: 'border-sky-500 bg-sky-50',
  set: 'border-emerald-600 bg-emerald-50',
} as const;

const ROW =
  'flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-gray-900 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-emerald-500';

/**
 * Picks one category. Opens a list with a search box, so a long list is quick to narrow down,
 * and (when `onCreate` is given) a "+ Add new category" row that adds one without leaving.
 */
export function CategorySelect({
  id,
  groups,
  value,
  onChange,
  extra = [],
  placeholder,
  allGroups,
  onCreate,
  onCreateGroup,
  tone,
}: Props) {
  const { t, category: label } = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [groupId, setGroupId] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const panelId = useId();

  const selected =
    extra.find((choice) => choice.value === value)?.label ??
    groups
      .flatMap((g) => g.categories)
      .map((c) => (c.id === value ? label(c.name) : null))
      .find((name) => name !== null) ??
    '';

  const needle = plain(query.trim());
  const shownExtra = extra.filter((choice) => plain(choice.label).includes(needle));
  const shownGroups = groups
    .map((g) => ({
      group: g,
      categories: g.categories.filter((c) => plain(label(c.name)).includes(needle)),
    }))
    .filter((entry) => entry.categories.length > 0);
  const firstMatch = shownExtra[0]?.value ?? shownGroups[0]?.categories[0]?.id;
  const canAdd = Boolean(onCreate && allGroups && allGroups.length > 0);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  useEffect(() => {
    if (open) (adding ? nameInput.current : search.current)?.focus();
  }, [open, adding]);

  function openList() {
    setQuery('');
    setAdding(false);
    setFailed(false);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setAdding(false);
  }

  function choose(next: string) {
    onChange(next);
    close();
    trigger.current?.focus();
  }

  function startAdding() {
    const current = groups.find((g) => g.categories.some((c) => c.id === value));
    setNewName(query.trim().slice(0, MAX_CATEGORY_NAME_LENGTH));
    setGroupId(current?.id ?? allGroups?.[0]?.id ?? (onCreateGroup ? NEW_GROUP : ''));
    setNewGroupName('');
    setFailed(false);
    setAdding(true);
  }

  async function create() {
    const name = newName.trim();
    const makingGroup = groupId === NEW_GROUP;
    if (!name || !groupId || !onCreate || busy) return;
    if (makingGroup && (newGroupName.trim() === '' || !onCreateGroup)) return;
    const sameGroup = makingGroup
      ? allGroups?.find((g) => plain(label(g.name)) === plain(newGroupName.trim()))
      : undefined;
    const target = sameGroup?.id ?? groupId;
    const same = allGroups
      ?.find((g) => g.id === target)
      ?.categories.find((c) => plain(label(c.name)) === plain(name));
    if (same) return choose(same.id);
    setBusy(true);
    setFailed(false);
    try {
      let useGroup = target;
      if (makingGroup && !sameGroup) {
        const group = await onCreateGroup!(newGroupName.trim());
        useGroup = group.id;
        // If adding the category fails, a retry goes into this group instead of making another.
        setGroupId(group.id);
      }
      const created = await onCreate(useGroup, name);
      choose(created.id);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          close();
          trigger.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        id={id}
        data-tone={tone}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close() : openList())}
        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left ${TONES[tone ?? 'none']}`}
      >
        <span className={selected ? '' : 'text-gray-600'}>{selected || placeholder}</span>
        <span aria-hidden="true" className={`text-gray-500 transition ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>

      {open && (
        <div id={panelId} className="mt-1 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
          {adding ? (
            <div className="space-y-2 p-2">
              <label className="block text-sm font-medium text-gray-700">
                {t('catsel.newName')}
                <input
                  ref={nameInput}
                  type="text"
                  value={newName}
                  maxLength={MAX_CATEGORY_NAME_LENGTH}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void create();
                    }
                  }}
                  className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                {t('catsel.group')}
                <select
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900"
                >
                  {(allGroups ?? []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {label(g.name)}
                    </option>
                  ))}
                  {onCreateGroup && <option value={NEW_GROUP}>{t('catsel.newGroupOption')}</option>}
                </select>
              </label>
              {groupId === NEW_GROUP && (
                <label className="block text-sm font-medium text-gray-700">
                  {t('catsel.newGroupName')}
                  <input
                    type="text"
                    value={newGroupName}
                    maxLength={MAX_CATEGORY_NAME_LENGTH}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void create();
                      }
                    }}
                    className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900"
                  />
                </label>
              )}
              {failed && (
                <p role="alert" className="text-sm text-red-700">
                  {t('catsel.failed')}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="min-h-11 flex-1 rounded-xl border border-gray-300 px-3 text-sm"
                >
                  {t('catsel.back')}
                </button>
                <button
                  type="button"
                  disabled={
                    busy ||
                    newName.trim() === '' ||
                    (groupId === NEW_GROUP && newGroupName.trim() === '')
                  }
                  onClick={() => void create()}
                  className="min-h-11 flex-1 rounded-xl bg-emerald-700 px-3 text-sm font-medium text-white disabled:opacity-60"
                >
                  {t('catsel.create')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <input
                ref={search}
                type="search"
                value={query}
                placeholder={t('catsel.search')}
                aria-label={t('catsel.search')}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (firstMatch !== undefined) choose(firstMatch);
                  }
                }}
                className="mb-1 min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900"
              />
              <div role="listbox" aria-label={placeholder} className="max-h-64 overflow-auto">
                {canAdd && (
                  <button
                    type="button"
                    onClick={startAdding}
                    className={`${ROW} font-medium text-emerald-800`}
                  >
                    {t('catsel.addNew')}
                  </button>
                )}
                {shownExtra.map((choice) => (
                  <button
                    key={choice.value}
                    type="button"
                    role="option"
                    aria-selected={choice.value === value}
                    onClick={() => choose(choice.value)}
                    className={`${ROW} ${choice.value === value ? 'font-semibold' : ''}`}
                  >
                    {choice.label}
                  </button>
                ))}
                {shownGroups.map(({ group, categories }) => (
                  <div key={group.id} role="group" aria-label={label(group.name)}>
                    <p
                      aria-hidden="true"
                      className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-600"
                    >
                      {label(group.name)}
                    </p>
                    {categories.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        role="option"
                        aria-selected={category.id === value}
                        onClick={() => choose(category.id)}
                        className={`${ROW} ${category.id === value ? 'font-semibold' : ''}`}
                      >
                        {label(category.name)}
                      </button>
                    ))}
                  </div>
                ))}
                {shownExtra.length === 0 && shownGroups.length === 0 && (
                  <p className="px-3 py-3 text-sm text-gray-600">
                    {t('catsel.noMatch', { q: query.trim() })}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
