import type { CategoryGroupResponse } from '@pennypeak/shared';
import type { ReactNode } from 'react';
import { useT } from '../../i18n/translate';

interface Props {
  id: string;
  groups: CategoryGroupResponse[];
  value: string;
  onChange: (value: string) => void;
  /** Extra choices before the categories, e.g. "Income" or "Skip". */
  extra?: ReadonlyArray<{ value: string; label: string }>;
  placeholder: string;
  children?: ReactNode;
}

export function CategorySelect({ id, groups, value, onChange, extra = [], placeholder }: Props) {
  const { category: label } = useT();
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2"
    >
      <option value="">{placeholder}</option>
      {extra.map((choice) => (
        <option key={choice.value} value={choice.value}>
          {choice.label}
        </option>
      ))}
      {groups.map((group) => (
        <optgroup key={group.id} label={label(group.name)}>
          {group.categories.map((category) => (
            <option key={category.id} value={category.id}>
              {label(category.name)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
