import { useEffect, useId, useRef, useState } from 'react';

export interface MultiSelectOption {
  value: string;
  label: string;
  /** Options with the same group name (next to each other) are listed under that heading. */
  group?: string;
}

interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  /** Shown on the button while nothing is chosen. */
  emptyText: string;
  /** Shown on the button when more than two are chosen, e.g. "4 categories". */
  manyText: (count: number) => string;
  /** Accessible name for a chip's remove button, e.g. "Remove Restaurants". */
  removeLabel: (name: string) => string;
  disabled?: boolean;
}

/** Splits the options into runs that share a group heading, keeping their order. */
function sections(options: MultiSelectOption[]) {
  const result: { group?: string; options: MultiSelectOption[] }[] = [];
  for (const option of options) {
    const last = result[result.length - 1];
    if (last && last.group === option.group) last.options.push(option);
    else result.push({ group: option.group, options: [option] });
  }
  return result;
}

/**
 * A dropdown where several options can be ticked. The chosen ones also show as removable chips
 * under the button, so what is selected stays visible without opening the list. Closes on
 * Escape, on a tap outside, and when focus leaves it.
 */
export function MultiSelect({
  label,
  options,
  value,
  onChange,
  emptyText,
  manyText,
  removeLabel,
  disabled,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const chosen = options.filter((o) => value.includes(o.value));
  const summary =
    chosen.length === 0
      ? emptyText
      : chosen.length <= 2
        ? chosen.map((o) => o.label).join(', ')
        : manyText(chosen.length);

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <span id={labelId} className="text-sm font-medium text-gray-700">
        {label}
      </span>
      <button
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="mt-1 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-300 bg-white px-3 text-left text-sm text-gray-900 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <span className={chosen.length === 0 ? 'text-gray-600' : ''}>{summary}</span>
        <span aria-hidden="true" className={`text-gray-500 transition ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-labelledby={labelId}
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
        >
          {sections(options).map((section, index) => (
            <div
              key={`${section.group ?? ''}-${index}`}
              role={section.group ? 'group' : undefined}
              aria-label={section.group}
            >
              {section.group && (
                <p
                  aria-hidden="true"
                  className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  {section.group}
                </p>
              )}
              {section.options.map((option) => (
                <label
                  key={option.value}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 hover:bg-gray-50 has-focus-visible:ring-2 has-focus-visible:ring-emerald-500"
                >
                  <input
                    type="checkbox"
                    checked={value.includes(option.value)}
                    onChange={() => toggle(option.value)}
                    className="size-5 shrink-0 accent-emerald-700"
                  />
                  <span className="text-sm text-gray-900">{option.label}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}

      {chosen.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {chosen.map((option) => (
            <span
              key={option.value}
              className="flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-3 pr-1 text-sm text-emerald-900"
            >
              {option.label}
              <button
                type="button"
                disabled={disabled}
                aria-label={removeLabel(option.label)}
                onClick={() => toggle(option.value)}
                className="grid size-6 place-items-center rounded-full hover:bg-emerald-100 disabled:opacity-60"
              >
                <span aria-hidden="true">×</span>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
