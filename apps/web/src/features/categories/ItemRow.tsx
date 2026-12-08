import { type ReactNode, useState } from 'react';
import { useT } from '../../i18n/translate';
import { swipeIcons } from '../../components/SwipeRow';
import { NameForm } from './NameForm';

interface ItemRowProps {
  name: string;
  /** A group's name is shown as a heading. */
  heading?: boolean;
  archived: boolean;
  /** Archived items cannot be changed here, only restored. */
  canRestore: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  busy: boolean;
  /** Extra sentence in the archive confirmation. */
  archiveNote?: string;
  onRename: (name: string) => Promise<boolean>;
  onMove: (direction: -1 | 1) => void;
  onArchive: () => void;
  onRestore: () => void;
  /** A drag handle, shown before the name. */
  handle?: ReactNode;
  /** Extra buttons next to Archive (move to group, merge). */
  children?: ReactNode;
}

export const smallButton =
  'min-h-10 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40';
const arrowButton =
  'flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-30';
const dangerButton =
  'min-h-10 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40';

/** One group or category in edit mode: the name and arrows on top, the actions below. */
export function ItemRow(props: ItemRowProps) {
  const { name, archived, busy } = props;
  const { t } = useT();
  const [renaming, setRenaming] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // A category's buttons stay tucked away until its row is tapped, so a long list stays short.
  const [open, setOpen] = useState(false);

  if (renaming) {
    return (
      <NameForm
        label={t('cat.newNameFor', { name })}
        submitLabel={t('cat.save')}
        initial={name}
        busy={busy}
        onSubmit={props.onRename}
        onCancel={() => setRenaming(false)}
      />
    );
  }

  const Name = props.heading ? 'h2' : 'span';
  const showActions = !archived && !confirming;
  const expanded = props.heading || open;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        {!archived && props.handle}
        <Name
          className={`min-w-0 break-words ${showActions ? '' : 'mr-auto'} ${
            props.heading ? 'font-display text-lg font-semibold text-emerald-900' : 'font-medium'
          } ${archived ? 'text-gray-400 line-through' : ''}`}
        >
          {name}
          {archived && (
            <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600 no-underline">
              {t('cat.archived')}
            </span>
          )}
        </Name>

        {showActions && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setRenaming(true)}
            aria-label={t('cat.renameName', { name })}
            className="-ml-1 mr-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 disabled:opacity-40"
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
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
            </svg>
          </button>
        )}

        {archived && props.canRestore && (
          <button
            type="button"
            disabled={busy}
            onClick={props.onRestore}
            aria-label={t('cat.restoreName', { name })}
            className={smallButton}
          >
            {t('cat.restore')}
          </button>
        )}

        {showActions && !props.heading && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={t('cat.optionsFor', { name })}
            onClick={() => setOpen((value) => !value)}
            className={arrowButton}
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
              className={open ? 'rotate-180' : ''}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        )}

        {showActions && (
          <div
            className={`flex gap-1 ${expanded ? '' : 'hidden'} ${
              props.heading ? '[@media(pointer:coarse)]:hidden' : ''
            }`}
          >
            <button
              type="button"
              disabled={busy || !props.canMoveUp}
              onClick={() => props.onMove(-1)}
              aria-label={t('cat.moveUp', { name })}
              className={arrowButton}
            >
              ▲
            </button>
            <button
              type="button"
              disabled={busy || !props.canMoveDown}
              onClick={() => props.onMove(1)}
              aria-label={t('cat.moveDown', { name })}
              className={arrowButton}
            >
              ▼
            </button>
          </div>
        )}

        {showActions && props.heading && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(true)}
            aria-label={t('cat.archiveName', { name })}
            className={`${arrowButton} text-red-700`}
          >
            {swipeIcons.archive}
          </button>
        )}
      </div>

      {showActions && !props.heading && (
        <div className={`flex flex-wrap items-center gap-2 ${expanded ? '' : 'hidden'}`}>
          {props.children}
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(true)}
            aria-label={t('cat.archiveName', { name })}
            className={`${dangerButton} ml-auto`}
          >
            {t('cat.archive')}
          </button>
        </div>
      )}

      {!archived && confirming && (
        <div
          role="group"
          aria-label={t('cat.archiveAsk', { name })}
          className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <span className="mr-auto">
            {t('cat.archiveText', { name, note: props.archiveNote ?? '' })}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setConfirming(false);
              props.onArchive();
            }}
            aria-label={t('cat.confirmArchive', { name })}
            className="min-h-9 rounded-xl bg-amber-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          >
            {t('cat.archive')}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={smallButton}>
            {t('common.cancel')}
          </button>
        </div>
      )}
    </div>
  );
}
