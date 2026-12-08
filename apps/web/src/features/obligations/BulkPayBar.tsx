import { MAX_BULK_PAY, isoDateSchema } from '@pennypeak/shared';
import { errorText } from '../../api/errorMessage';
import { type FormEvent, useId, useState } from 'react';
import { localDay } from '../../format';
import { formatMoney } from '../../money';
import { useT } from '../../i18n/translate';

interface BulkPayBarProps {
  count: number;
  /** The bills' amounts added up. */
  totalMinor: number;
  /** Another action is open, so this one waits. */
  disabled: boolean;
  /** Called with the day. Throw the ApiError to show the server's message here. */
  onPay: (paidOn: string) => Promise<void>;
  /** Called when the day box opens or closes, so the rest of the page can wait. */
  onOpen: (open: boolean) => void;
}

/** "3 selected · 12,300 MKD": pay them all on one day, each for its own amount. */
export function BulkPayBar({ count, totalMinor, disabled, onPay, onOpen }: BulkPayBarProps) {
  const id = useId();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(localDay());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const tooMany = count > MAX_BULK_PAY;

  function toggle(next: boolean) {
    setOpen(next);
    setError(null);
    onOpen(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const date = isoDateSchema.safeParse(day);
    if (!date.success) {
      setError(date.error.issues[0]!.message);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onPay(date.data);
    } catch (caught) {
      setError(errorText(caught, t, 'goals.problem'));
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">
          <span className="font-medium">{t('bills.selected', { count })}</span> ·{' '}
          {formatMoney(totalMinor)}
        </p>
        {!open && (
          <button
            type="button"
            disabled={disabled || tooMany}
            onClick={() => toggle(true)}
            className="min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
          >
            {t('bills.markPaid')}
          </button>
        )}
      </div>
      {tooMany && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t('bills.atMost', { max: MAX_BULK_PAY })}
        </p>
      )}
      {open && (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="mt-3 flex flex-col gap-3"
        >
          <div>
            <label htmlFor={`${id}-day`} className="text-sm font-medium text-gray-700">
              {t('bills.paidOnLabel')}
            </label>
            <input
              id={`${id}-day`}
              type="date"
              value={day}
              onChange={(event) => setDay(event.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2"
            />
            <p className="mt-1 text-sm text-gray-600">{t('bills.ownAmount')}</p>
          </div>
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              {saving
                ? t('common.saving')
                : count === 1
                  ? t('bills.payOne')
                  : t('bills.payMany', { count })}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => toggle(false)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 disabled:opacity-50"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
