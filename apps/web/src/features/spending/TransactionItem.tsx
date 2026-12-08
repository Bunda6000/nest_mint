import type { CategoryGroupResponse, TransactionResponse } from '@pennypeak/shared';
import { useState } from 'react';
import { formatDay } from '../../format';
import { formatMoney } from '../../money';
import { groupsForEdit } from './editGroups';
import { ExpenseForm, type ExpenseValues } from './ExpenseForm';
import { useT } from '../../i18n/translate';
import { swipeIcons, SwipeRow } from '../../components/SwipeRow';

interface TransactionItemProps {
  transaction: TransactionResponse;
  groups: CategoryGroupResponse[];
  /** Another row is being edited, or a change is in progress. */
  locked: boolean;
  onEdit: (values: ExpenseValues) => Promise<void>;
  onDelete: () => Promise<void>;
  /** Swipe-to-delete: hides the row and offers Undo before anything is really deleted. */
  onSwipeDelete: () => void;
  onCategoryUnavailable: () => void;
  /** Called when this row starts or stops being edited. */
  onEditing: (editing: boolean) => void;
}

const small =
  'rounded-xl border border-gray-300 bg-white px-2 py-1 text-sm hover:bg-gray-50 disabled:opacity-40';

/** One transaction in the list: view, edit in place, or delete after a confirmation. */
export function TransactionItem(props: TransactionItemProps) {
  const { transaction: t, locked } = props;
  const { category: label, t: tr } = useT();
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view');
  const [deleting, setDeleting] = useState(false);

  if (mode === 'edit') {
    return (
      <li className="p-3">
        <p className="mb-3 font-medium">{tr('exp.edit')}</p>
        <ExpenseForm
          groups={groupsForEdit(props.groups, t.categoryId)}
          initial={{
            amountMinor: t.amountMinor,
            categoryId: t.categoryId,
            occurredOn: t.occurredOn,
            note: t.note,
          }}
          submitLabel={tr('exp.saveChanges')}
          onSave={async (values) => {
            await props.onEdit(values);
            setMode('view');
            props.onEditing(false);
          }}
          onCategoryUnavailable={props.onCategoryUnavailable}
          onCancel={() => {
            setMode('view');
            props.onEditing(false);
          }}
        />
      </li>
    );
  }

  const summary = `${label(t.categoryName)}, ${formatMoney(t.amountMinor)}, ${formatDay(t.occurredOn)}`;

  return (
    <SwipeRow
      as="li"
      contentClassName="p-3"
      disabled={locked || mode !== 'view'}
      left={{
        label: tr('exp.deleteBtn'),
        name: tr('exp.deleteName', { summary }),
        icon: swipeIcons.trash,
        onAction: props.onSwipeDelete,
      }}
      right={{
        label: tr('exp.editBtn'),
        name: tr('exp.editName', { summary }),
        icon: swipeIcons.edit,
        tone: 'gold',
        onAction: () => {
          setMode('edit');
          props.onEditing(true);
        },
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium">{label(t.categoryName)}</p>
          {t.kind === 'cash_withdrawal' && (
            <p className="text-xs font-medium text-emerald-700">{tr('exp.cashWithdrawal')}</p>
          )}
          {t.note && <p className="truncate text-sm text-gray-600">{t.note}</p>}
          <p className="text-xs text-gray-600">{formatDay(t.occurredOn)}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-medium">{formatMoney(t.amountMinor)}</p>
        </div>
      </div>

      {mode === 'confirm' ? (
        <div
          role="alertdialog"
          aria-label={tr('exp.deleteAsk', { summary })}
          className="mt-3 rounded-xl bg-red-50 p-3 text-sm"
        >
          <p className="text-red-800">{tr('exp.deleteText')}</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                setDeleting(true);
                void props.onDelete().finally(() => {
                  setDeleting(false);
                  setMode('view');
                });
              }}
              className="rounded-xl bg-red-700 px-3 py-1.5 text-white disabled:opacity-50"
            >
              {deleting ? tr('exp.deleting') : tr('exp.deleteYes')}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setMode('view')}
              className={small}
            >
              {tr('exp.keep')}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            disabled={locked}
            aria-label={tr('exp.editName', { summary })}
            onClick={() => {
              setMode('edit');
              props.onEditing(true);
            }}
            className={small}
          >
            {tr('exp.editBtn')}
          </button>
          <button
            type="button"
            disabled={locked}
            aria-label={tr('exp.deleteName', { summary })}
            onClick={() => setMode('confirm')}
            className={small}
          >
            {tr('exp.deleteBtn')}
          </button>
        </div>
      )}
    </SwipeRow>
  );
}
