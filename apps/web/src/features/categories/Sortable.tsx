import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';
import { useT } from '../../i18n/translate';

interface SortableItemProps {
  id: string;
  /** What the handle announces, e.g. the item's name. */
  name: string;
  className?: string;
  /** Gets the drag handle to place inside the row. */
  children: (handle: ReactNode) => ReactNode;
}

/** A list item that can be dragged by its handle, or moved with the keyboard (Space, arrows, Space). */
export function SortableItem({ id, name, className = '', children }: SortableItemProps) {
  const { t } = useT();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      aria-label={t('cat.drag', { name })}
      {...attributes}
      {...listeners}
      className="flex h-10 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 active:cursor-grabbing"
    >
      <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden="true">
        {[3, 9, 15].flatMap((y) =>
          [3, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />),
        )}
      </svg>
    </button>
  );
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${className} ${isDragging ? 'relative z-10 rounded-2xl bg-white shadow-lg' : ''}`}
    >
      {children(handle)}
    </li>
  );
}
