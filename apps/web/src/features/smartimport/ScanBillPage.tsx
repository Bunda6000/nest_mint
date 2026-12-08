import type { CommitImportResponse } from '@pennypeak/shared';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { localDay } from '../../format';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { parseMinor } from '../spending/amount';
import { readInvoiceText } from './invoiceText';
import { readPdf } from './readPdf';
import { readPhoto } from './readPhoto';
import { CategorySelect } from './CategorySelect';
import { merchantKey } from './merchant';
import { useSmartData } from './useSmartData';

type Step =
  | { name: 'pick' }
  | { name: 'reading' }
  | { name: 'review'; readFailed: boolean }
  | { name: 'done'; result: CommitImportResponse };

const input = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2';
const primary =
  'min-h-11 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50';

/**
 * Scan a bill: the photo is read on this device and never uploaded. The person checks what was
 * read, answers which category it belongs to, and only the confirmed expense is saved.
 */
export function ScanBillPage() {
  const { authedSend } = useAuth();
  const { t } = useT();
  const data = useSmartData();
  const [step, setStep] = useState<Step>({ name: 'pick' });
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<{
    reference: string | null;
    dueDate: string | null;
  } | null>(null);
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(localDay());
  const [picked, setPicked] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const previewRef = useRef<string | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  // The photo is dropped from memory as soon as it is not needed.
  const discard = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreview(null);
    setFileName(null);
  };
  useEffect(() => discard, []);

  const key = merchantKey(merchant);
  const rule = data.status === 'ready' && key ? data.rules.get(key) : undefined;

  // When the merchant is one the app has learned, its category is chosen for the person.
  const learnedCategory = rule?.type === 'expense' ? (rule.categoryId ?? '') : '';
  const remembered = picked === null && learnedCategory !== '';
  const categoryId = picked ?? learnedCategory;
  const setCategoryId = setPicked;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    discard();
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (isPdf) {
      setFileName(file.name);
    } else {
      setFileName(null);
      const url = URL.createObjectURL(file);
      previewRef.current = url;
      setPreview(url);
    }
    setInvoice(null);
    setStep({ name: 'reading' });
    try {
      const bill = readInvoiceText(await (isPdf ? readPdf(file) : readPhoto(file)));
      setMerchant(bill.merchant);
      setAmount(bill.amount === null ? '' : String(bill.amount).replace('.', ','));
      // An expense cannot be in the future, and an invoice's own date is often its due date.
      setDay(bill.date && bill.date <= localDay() ? bill.date : localDay());
      setInvoice(bill.isInvoice ? { reference: bill.reference, dueDate: bill.dueDate } : null);
      setStep({ name: 'review', readFailed: bill.amount === null && !bill.merchant });
    } catch {
      setStep({ name: 'review', readFailed: true });
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const minor = parseMinor(amount);
    if (minor === null || minor < 1) return setError(t('scan.errAmount'));
    if (!categoryId) return setError(t('scan.errCategory'));
    setSaving(true);
    setError(null);
    try {
      const result = await authedSend<CommitImportResponse>('POST', '/smart-import/commit', {
        expenses: [
          {
            categoryId,
            amountMinor: minor,
            occurredOn: day,
            note: [merchant.trim(), invoice?.reference].filter(Boolean).join(' · ').slice(0, 200),
          },
        ],
        rules: remember && key.length >= 2 ? [{ key, type: 'expense', categoryId }] : [],
      });
      discard();
      setStep({ name: 'done', result });
    } catch {
      setError(t('scan.errSave'));
    } finally {
      setSaving(false);
    }
  }

  function again() {
    discard();
    setMerchant('');
    setAmount('');
    setPicked(null);
    setStep({ name: 'pick' });
  }

  return (
    <section className="mx-auto max-w-md p-4 md:p-6">
      <Link to="/bills?tab=expenses" className="text-sm text-emerald-700 underline">
        {t('exp.backBills')}
      </Link>
      <h1 className="mt-3 font-display text-xl font-bold sm:text-2xl">{t('scan.title')}</h1>
      <p className="mt-1 text-sm text-gray-600">{t('scan.privacy')}</p>

      {data.status === 'loading' && (
        <p className="mt-6 text-gray-600" role="status">
          {t('home.loading')}
        </p>
      )}
      {data.status === 'error' && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {t('scan.errLoad')}
        </p>
      )}

      {data.status === 'ready' && step.name === 'pick' && (
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-700">{t('scan.choose')}</p>
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            data-testid="bill-camera"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <input
            ref={galleryInput}
            type="file"
            accept="image/*,application/pdf"
            hidden
            data-testid="bill-gallery"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => cameraInput.current?.click()}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 font-medium text-white hover:bg-emerald-800"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 11a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z" />
              </svg>
              {t('scan.takePhoto')}
            </button>
            <button
              type="button"
              onClick={() => galleryInput.current?.click()}
              className="flex min-h-12 flex-1 items-center justify-center rounded-xl border border-emerald-700 bg-white px-4 font-medium text-emerald-700 hover:bg-emerald-50"
            >
              {t('scan.fromGallery')}
            </button>
          </div>
          <p className="mt-3 text-xs text-gray-600">{t('scan.hint')}</p>
        </div>
      )}

      {step.name === 'reading' && (
        <p className="mt-6 text-gray-600" role="status">
          {t('scan.reading')}
        </p>
      )}

      {data.status === 'ready' && step.name === 'review' && (
        <form
          onSubmit={save}
          className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          {step.readFailed && (
            <p role="status" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {t('scan.readFailed')}
            </p>
          )}
          {fileName && (
            <p className="mb-4 truncate rounded-xl bg-gray-100 p-3 text-sm text-gray-800">
              {t('scan.fileName', { name: fileName })}
            </p>
          )}
          {invoice && (invoice.reference || invoice.dueDate) && (
            <p className="mb-3 text-sm text-gray-700">
              {[
                invoice.reference && t('scan.invoiceRef', { ref: invoice.reference }),
                invoice.dueDate && t('scan.invoiceDue', { due: invoice.dueDate }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {preview && (
            <img
              src={preview}
              alt={t('scan.photoAlt')}
              className="mb-4 max-h-48 w-full rounded-xl object-contain"
            />
          )}
          <p className="text-sm font-medium text-gray-800">{t('scan.check')}</p>

          <label htmlFor="scan-merchant" className="mt-3 block text-sm font-medium text-gray-700">
            {t('scan.merchant')}
          </label>
          <input
            id="scan-merchant"
            className={input}
            value={merchant}
            maxLength={60}
            onChange={(e) => setMerchant(e.target.value)}
          />

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label htmlFor="scan-amount" className="block text-sm font-medium text-gray-700">
                {t('scan.amount')}
              </label>
              <input
                id="scan-amount"
                inputMode="decimal"
                className={input}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          <label htmlFor="scan-day" className="mt-3 block text-sm font-medium text-gray-700">
            {t('scan.date')}
          </label>
          <input
            id="scan-day"
            type="date"
            max={localDay()}
            className={input}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />

          <label htmlFor="scan-category" className="mt-3 block text-sm font-medium text-gray-700">
            {key ? t('scan.question', { merchant: merchant.trim() }) : t('scan.questionPlain')}
          </label>
          <div className="mt-1">
            <CategorySelect
              id="scan-category"
              groups={data.groups}
              value={categoryId}
              onChange={setCategoryId}
              placeholder={t('scan.choosePlaceholder')}
            />
          </div>
          {remembered && <p className="mt-1 text-xs text-emerald-800">{t('scan.remembered')}</p>}

          {key && (
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              {t('scan.remember')}
            </label>
          )}

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={saving} className={primary}>
              {saving ? t('scan.saving') : t('scan.save')}
            </button>
            <button
              type="button"
              onClick={again}
              className="min-h-11 rounded-xl border border-gray-300 bg-white px-4 text-sm"
            >
              {t('scan.cancel')}
            </button>
          </div>
        </form>
      )}

      {step.name === 'done' && (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900"
        >
          <p className="font-medium">
            {step.result.expensesAdded > 0 ? t('scan.doneAdded') : t('scan.doneDuplicate')}
          </p>
          <p className="mt-1">{t('scan.doneDiscarded')}</p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={again} className={primary}>
              {t('scan.another')}
            </button>
            <Link
              to="/bills?tab=expenses"
              className="inline-flex min-h-11 items-center rounded-xl border border-gray-300 bg-white px-4"
            >
              {t('scan.toBills')}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
