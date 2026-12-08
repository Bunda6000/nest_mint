import {
  type ObligationResponse,
  type PayOffLoanData,
  fieldErrors,
  payOffLoanSchema,
} from '@pennypeak/shared';
import { useT } from '../../i18n/translate';
import { type FormEvent, useState } from 'react';
import { ApiError } from '../../api/client';
import { localDay } from '../../format';
import { formatMoney } from '../../money';
import { parseAmount } from '../spending/amount';
import { estimateStillOwed } from './loanText';

interface PayOffFormProps {
  loan: ObligationResponse;
  onSave: (values: PayOffLoanData) => Promise<void>;
  onCancel: () => void;
}

const input = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2';
const label = 'text-sm font-medium text-gray-700';

function FieldError({ message }: { message: string | undefined }) {
  return message ? (
    <p role="alert" className="text-sm text-red-700">
      {message}
    </p>
  ) : null;
}

/** Pays the whole loan off: the day and the amount the bank asks for. */
export function PayOffForm({ loan, onSave, onCancel }: PayOffFormProps) {
  const { t } = useT();
  const [paidOn, setPaidOn] = useState(localDay());
  const [amountText, setAmountText] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const amount = parseAmount(amountText);
  const estimate = estimateStillOwed(loan, localDay().slice(0, 7));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setProblem(null);
    const result = payOffLoanSchema.safeParse({
      paidOn,
      amountMinor: amount.status === 'ok' ? amount.value : undefined,
    });
    const found: Record<string, string> = result.success ? {} : fieldErrors(result.error);
    if (amount.status === 'invalid') found.amountMinor = amount.message;
    if (!result.success || amount.status === 'invalid') {
      setErrors(found);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSave(result.data);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.details);
        setProblem(error.message);
      } else {
        setProblem(t('goals.problem'));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="payoff-date" className={label}>
            {t('exf.paidOn')}
          </label>
          <input
            id="payoff-date"
            type="date"
            value={paidOn}
            max={localDay()}
            onChange={(event) => setPaidOn(event.target.value)}
            aria-invalid={errors.paidOn ? true : undefined}
            className={input}
          />
          <FieldError message={errors.paidOn} />
        </div>
        <div>
          <label htmlFor="payoff-amount" className={label}>
            {t('pof.amount')}
          </label>
          <input
            id="payoff-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            aria-invalid={errors.amountMinor ? true : undefined}
            className={input}
          />
          <FieldError message={errors.amountMinor} />
        </div>
      </div>
      {estimate !== null && (
        <p className="text-sm text-gray-600">
          {t('pof.estimate', { amount: formatMoney(estimate) })}
        </p>
      )}
      <p className="text-sm text-gray-600">{t('pof.note')}</p>
      {errors.form && (
        <p role="alert" className="text-sm text-red-700">
          {errors.form}
        </p>
      )}
      {problem && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {problem}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-3 text-base font-medium text-white disabled:opacity-50"
        >
          {saving ? t('common.saving') : t('pof.save')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-base disabled:opacity-50"
        >
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
