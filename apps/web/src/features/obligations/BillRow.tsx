import { errorText } from '../../api/errorMessage';
import type { BillResponse } from '@pennypeak/shared';
import { useState } from 'react';
import { formatDay } from '../../format';
import { formatMoney } from '../../money';
import { currentLocale } from '../../i18n/language';
import { useT } from '../../i18n/translate';
import { swipeIcons, SwipeRow } from '../../components/SwipeRow';
import { BillDetailsForm, type BillDetailsValues } from './BillDetailsForm';
import { BillPayForm, type PaymentValues } from './BillPayForm';
import { describeLate, formatDueDate } from './obligationText';

interface BillRowProps {
  bill: BillResponse;
  /** The phone's own day, "YYYY-MM-DD". */
  today: string;
  selected: boolean;
  /** Another action (a row, or paying several) is open, so this row waits. */
  locked: boolean;
  onSelect: (selected: boolean) => void;
  /** Called when this row opens or closes a form. */
  onOpen: (open: boolean) => void;
  onPay: (values: PaymentValues) => Promise<void>;
  onSaveDetails: (values: BillDetailsValues) => Promise<void>;
  onUndo: () => Promise<void>;
}

type Mode = 'view' | 'pay' | 'details' | 'undo';

const small =
  'rounded-xl border border-gray-300 bg-white px-2 py-1 text-sm hover:bg-gray-50 disabled:opacity-40';

/** One bill: what it is and costs, and what can be done with it (pay, enter details, undo). */
export function BillRow(props: BillRowProps) {
  const { bill, today, locked } = props;
  const { t } = useT();
  const [mode, setMode] = useState<Mode>('view');
  const [problem, setProblem] = useState<string | null>(null);
  const [undoing, setUndoing] = useState(false);
  const paid = bill.status === 'paid';

  const open = (next: Mode) => {
    setMode(next);
    setProblem(null);
    props.onOpen(next !== 'view');
  };
  const close = () => open('view');

  const late = bill.status === 'overdue' ? describeLate(bill.dueDate, today) : '';

  async function undo() {
    if (undoing) return;
    setUndoing(true);
    setProblem(null);
    try {
      await props.onUndo();
    } catch (error) {
      setProblem(errorText(error, t, 'goals.problem'));
      setUndoing(false);
    }
  }

  return (
    <SwipeRow
      as="li"
      contentClassName="p-3"
      disabled={locked || mode !== 'view'}
      left={
        paid
          ? {
              label: t('bills.undo'),
              name: t('bills.undoName', { name: bill.obligationName }),
              icon: swipeIcons.undo,
              tone: 'light',
              onAction: () => open('undo'),
            }
          : {
              label: t('bills.details'),
              name: t('bills.detailsName', { name: bill.obligationName }),
              icon: swipeIcons.info,
              tone: 'light',
              onAction: () => open('details'),
            }
      }
      right={
        paid
          ? undefined
          : {
              label: t('bills.pay'),
              name: t('bills.payName', { name: bill.obligationName }),
              icon: swipeIcons.check,
              tone: 'dark',
              onAction: () => open('pay'),
            }
      }
    >
      <div className="flex items-start gap-3">
        {!paid && (
          <input
            type="checkbox"
            checked={props.selected}
            disabled={locked || mode !== 'view'}
            onChange={(event) => props.onSelect(event.target.checked)}
            aria-label={t('bills.select', { name: bill.obligationName, date: formatDueDate(bill) })}
            className="mt-1 size-4 shrink-0"
          />
        )}
        <div
          aria-hidden="true"
          className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-gray-100 leading-none"
        >
          <span className="text-base font-semibold">{Number(bill.dueDate.slice(8))}</span>
          <span className="mt-0.5 text-[10px] uppercase text-gray-600">
            {new Intl.DateTimeFormat(currentLocale(), { month: 'short', timeZone: 'UTC' }).format(
              new Date(`${bill.dueDate}T00:00:00Z`),
            )}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{bill.obligationName}</p>
          <p className="text-xs text-gray-600">
            {paid
              ? t('bills.paidOn', { date: formatDay(bill.paidOn!) })
              : t('bills.dueOn', { date: formatDueDate(bill) })}
            {` · ${bill.payee ?? bill.categoryName}`}
          </p>
          {late && (
            <p className="mt-0.5 inline-block rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
              {late}
            </p>
          )}
          {bill.invoiceRef && (
            <p className="text-xs text-gray-600">{t('bills.invoice', { ref: bill.invoiceRef })}</p>
          )}
          {!paid && bill.actualAmountMinor !== null && (
            <p className="text-xs text-gray-600">
              {t('bills.actualNote', { amount: formatMoney(bill.expectedAmountMinor) })}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-medium">{formatMoney(bill.amountMinor)}</p>
        </div>
      </div>

      {mode === 'view' && (
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          {paid ? (
            <button
              type="button"
              disabled={locked}
              onClick={() => open('undo')}
              aria-label={t('bills.undoName', { name: bill.obligationName })}
              className={small}
            >
              {t('bills.undo')}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={locked}
                onClick={() => open('details')}
                aria-label={t('bills.detailsName', { name: bill.obligationName })}
                className={small}
              >
                {t('bills.details')}
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={() => open('pay')}
                aria-label={t('bills.payName', { name: bill.obligationName })}
                className="min-h-11 rounded-xl border border-emerald-700 bg-white px-4 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
              >
                {t('bills.pay')}
              </button>
            </>
          )}
        </div>
      )}

      {mode === 'pay' && (
        <BillPayForm
          amountMinor={bill.amountMinor}
          onPay={async (values) => {
            await props.onPay(values);
            props.onOpen(false);
          }}
          onCancel={close}
        />
      )}

      {mode === 'details' && (
        <BillDetailsForm
          expectedAmountMinor={bill.expectedAmountMinor}
          actualAmountMinor={bill.actualAmountMinor}
          invoiceRef={bill.invoiceRef}
          onSave={async (values) => {
            await props.onSaveDetails(values);
            close();
          }}
          onCancel={close}
        />
      )}

      {mode === 'undo' && (
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm">
          <p>{t('bills.undoAsk', { amount: formatMoney(bill.amountMinor) })}</p>
          {problem && (
            <p role="alert" className="mt-2 text-red-700">
              {problem}
            </p>
          )}
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              disabled={undoing}
              onClick={() => void undo()}
              className="rounded-xl bg-amber-700 px-3 py-1.5 font-medium text-white disabled:opacity-50"
            >
              {undoing ? t('bills.undoing') : t('bills.undoYes')}
            </button>
            <button
              type="button"
              disabled={undoing}
              onClick={close}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              {t('bills.keep')}
            </button>
          </div>
        </div>
      )}
    </SwipeRow>
  );
}
