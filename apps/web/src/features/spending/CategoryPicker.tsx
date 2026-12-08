import type { CategoryGroupResponse } from '@pennypeak/shared';
import { useId, useState } from 'react';
import { useT } from '../../i18n/translate';

interface CategoryPickerProps {
  groups: CategoryGroupResponse[];
  value: string;
  onChange: (categoryId: string) => void;
  error?: string | undefined;
}

const select =
  'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 disabled:bg-gray-50 disabled:text-gray-400';
const label = 'text-sm font-medium text-gray-700';

function groupOf(groups: CategoryGroupResponse[], categoryId: string): string {
  if (categoryId === '') return '';
  return groups.find((g) => g.categories.some((c) => c.id === categoryId))?.id ?? '';
}

/**
 * Two single-select dropdowns: the category (group) first, then the subcategory inside it.
 * The value stays the subcategory id. Groups with nothing to pick are left out.
 */
export function CategoryPicker({ groups, value, onChange, error }: CategoryPickerProps) {
  const { category: name, t } = useT();
  const id = useId();
  const [groupId, setGroupId] = useState(() => groupOf(groups, value));
  const [seenValue, setSeenValue] = useState(value);

  // Follows the value when it is set from outside (adjust state while rendering).
  if (value !== seenValue) {
    setSeenValue(value);
    setGroupId(groupOf(groups, value));
  }

  const available = groups.filter((group) => group.categories.length > 0);
  const items = available.find((group) => group.id === groupId)?.categories ?? [];

  function pickGroup(next: string) {
    setGroupId(next);
    if (next === groupId) return;
    const only = available.find((group) => group.id === next)?.categories;
    // A group with one subcategory has nothing left to choose, so that one is selected.
    onChange(only?.length === 1 ? only[0]!.id : '');
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor={`${id}-group`} className={label}>
          {t('exp.category')}
        </label>
        <select
          id={`${id}-group`}
          value={groupId}
          onChange={(event) => pickGroup(event.target.value)}
          aria-invalid={error && groupId === '' ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={select}
        >
          <option value="">{t('cat.choose')}</option>
          {available.map((group) => (
            <option key={group.id} value={group.id}>
              {name(group.name)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-item`} className={label}>
          {t('exp.subcategory')}
        </label>
        <select
          id={`${id}-item`}
          value={items.some((c) => c.id === value) ? value : ''}
          disabled={groupId === ''}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error && groupId !== '' ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={select}
        >
          <option value="">{t('cat.choose')}</option>
          {items.map((category) => (
            <option key={category.id} value={category.id}>
              {name(category.name)}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-700 sm:col-span-2">
          {error}
        </p>
      )}
    </div>
  );
}
