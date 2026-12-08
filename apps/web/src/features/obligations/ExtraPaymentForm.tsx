import {
  type CreateExtraPaymentData,
  createExtraPaymentSchema,
  EXTRA_PAYMENT_EFFECTS,
  type ExtraPaymentEffect,
  fieldErrors,
  type ObligationResponse,
} from '@pennypeak/shared';
import { useT } from '../../i18n/translate';
import { type FormEvent, useState } from 'react';
import { ApiError } from '../../api/client';
import { localDay } from '../../format';
import { parseAmount } from '../spending/amount';
import { extraEffectLabel } from './loanText';

interface ExtraPaymentFormProps {
  loan: ObligationResponse;
  /** Called with checked values. Throw the ApiError to show the server's message in the form. */
  onSave: (values: CreateExtraPaymentData) => Promise<void>;
  onCancel: () => void;
}

const input = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2';
const label = 'text-sm font-medium text-gray-700';
const chip =
  'flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm has-checked:border-emerald-700 has-checked:bg-emerald-50 has-focus-visible:ring-2 has-focus-visible:ring-emerald-500';

function FieldError({ message }: { message: string | undefined }) {
  return message ? (
    <p role="alert" className="text-sm text-red-700">
      {message}
    </p>
  ) : null;
}

/** Money paid on top of the regular payments, and what it should do to the loan. */
export function ExtraPaymentForm({ loan, onSave, onCancel }: ExtraPaymentFormProps) {
  const { t } = useT();
  const [paidOn, setPaidOn] = useState(localDay());
  const [amountText, setAmountText] = useState('');
  const [effect, setEffect] = useState<ExtraPaymentEffect>('shorten');
  const [newPaymentText, setNewPaymentText] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const amount = parseAmount(amountText);
  const newPayment = parseAmount(newPaymentText);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setProblem(null);

    const result = createExtraPaymentSchema.safeParse({
      paidOn,
      amountMinor: amount.status === 'ok' ? amount.value : undefined,
      effect,
      ...(effect === 'lower_payment'
        ? { newMonthlyPaymentMinor: newPayment.status === 'ok' ? newPayment.value : undefined }
        : {}),
    });
    const found: Record<string, string> = result.success ? {} : fieldErrors(result.error);
    if (amount.status === 'invalid') found.amountMinor = amount.message;
    if (effect === 'lower_payment' && newPayment.status === 'invalid') {
      found.newMonthlyPaymentMinor = newPayment.message;
    }
    if (!result.success || amount.status === 'invalid' || found.newMonthlyPaymentMinor) {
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
          <label htmlFor="extra-date" className={label}>
            {t('exf.paidOn')}
          </label>
          <input
            id="extra-date"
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
          <label htmlFor="extra-amount" className={label}>
            {t('exf.amount')}
          </label>
          <input
            id="extra-amount"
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

      <fieldset>
        <legend className={label}>{t('exf.what')}</legend>
        <div className="mt-2 flex flex-col gap-2">
          {EXTRA_PAYMENT_EFFECTS.map((value) => (
            <label key={value} className={chip}>
              <input
                type="radio"
                name="extra-effect"
                value={value}
                checked={effect === value}
                onChange={() => {
                  setEffect(value);
                  setErrors({});
                }}
              />
              {extraEffectLabel(value)}
            </label>
          ))}
        </div>
        <FieldError message={errors.effect} />
      </fieldset>

      {effect === 'lower_payment' && (
        <div>
          <label htmlFor="extra-new-payment" className={label}>
            {t('exf.newPayment')}
          </label>
          <input
            id="extra-new-payment"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={newPaymentText}
            onChange={(event) => setNewPaymentText(event.target.value)}
            aria-invalid={errors.newMonthlyPaymentMinor ? true : undefined}
            className={input}
          />
          <FieldError message={errors.newMonthlyPaymentMinor} />
        </div>
      )}

      <p className="text-sm text-gray-600">{t('exf.note', { category: loan.categoryName })}</p>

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
          {saving ? t('common.saving') : t('exf.save')}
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
