import { useT } from '../../i18n/translate';
import { amountMinorSchema, isoDateSchema } from '@pennypeak/shared';
import { type FormEvent, useId, useState } from 'react';
import { ApiError } from '../../api/client';
import { localDay } from '../../format';
import { editableAmount, parseAmount } from '../spending/amount';

export interface PaymentValues {
  paidOn: string;
  amountMinor: number;
}

interface BillPayFormProps {
  /** What the bill costs now: the amount the box starts with. */
  amountMinor: number;
  /** Called with checked values. Throw the ApiError to show the server's message in the form. */
  onPay: (values: PaymentValues) => Promise<void>;
  onCancel: () => void;
}

/** Confirm a payment: the day (today) and the amount (what the bill costs), both editable. */
export function BillPayForm({ amountMinor, onPay, onCancel }: BillPayFormProps) {
  const { t } = useT();
  const id = useId();
  const [amountText, setAmountText] = useState(editableAmount(amountMinor));
  const [day, setDay] = useState(localDay());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = parseAmount(amountText);
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setProblem(null);

    const found: Record<string, string> = {};
    const date = isoDateSchema.safeParse(day);
    if (!date.success) found.paidOn = date.error.issues[0]!.message;
    const amount = amountMinorSchema.safeParse(parsed.status === 'ok' ? parsed.value : undefined);
    if (!amount.success) found.amountMinor = amount.error.issues[0]!.message;
    if (parsed.status === 'invalid') found.amountMinor = parsed.message;
    if (!date.success || !amount.success || parsed.status === 'invalid') {
      setErrors(found);
      return;
    }
    setErrors({});

    setSaving(true);
    try {
      await onPay({ paidOn: date.data, amountMinor: amount.data });
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.details);
        setProblem(error.message);
      } else {
        setProblem(t('goals.problem'));
      }
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="mt-3 flex flex-col gap-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-day`} className="text-sm font-medium text-gray-700">
            {t('bills.paidOnLabel')}
          </label>
          <input
            id={`${id}-day`}
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value)}
            aria-invalid={errors.paidOn ? true : undefined}
            className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2"
          />
          {errors.paidOn && (
            <p role="alert" className="text-sm text-red-700">
              {errors.paidOn}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${id}-amount`} className="text-sm font-medium text-gray-700">
            {t('bills.amountPaid')}
          </label>
          <input
            id={`${id}-amount`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            aria-invalid={errors.amountMinor ? true : undefined}
            className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2"
          />
          {errors.amountMinor && (
            <p role="alert" className="text-sm text-red-700">
              {errors.amountMinor}
            </p>
          )}
        </div>
      </div>

      {problem && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {problem}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {saving ? t('common.saving') : t('bills.markAsPaid')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2 disabled:opacity-50"
        >
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
