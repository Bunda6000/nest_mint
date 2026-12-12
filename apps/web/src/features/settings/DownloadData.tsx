import type { ExportResponse } from '@pennypeak/shared';
import { useState } from 'react';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { downloadText, incomeCsv, transactionsCsv } from './exportCsv';

type Kind = 'expenses' | 'income';

/** "Download my data": the person's own expenses and income as spreadsheet files. */
export function DownloadData() {
  const { authedGet } = useAuth();
  const { t } = useT();
  const [busy, setBusy] = useState<Kind | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function download(kind: Kind) {
    setBusy(kind);
    setMessage(null);
    try {
      const data = await authedGet<ExportResponse>('/export');
      const day = data.exportedAt.slice(0, 10);
      if (kind === 'expenses') {
        downloadText(`pennypeak-expenses-${day}.csv`, transactionsCsv(data));
        setMessage({ text: t('data.done', { n: data.transactions.length }), ok: true });
      } else {
        downloadText(`pennypeak-income-${day}.csv`, incomeCsv(data));
        setMessage({ text: t('data.done', { n: data.income.length }), ok: true });
      }
    } catch {
      setMessage({ text: t('data.failed'), ok: false });
    } finally {
      setBusy(null);
    }
  }

  const button =
    'min-h-11 rounded-xl border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-60';

  return (
    <section aria-labelledby="data-title" className="mt-6">
      <h2 id="data-title" className="font-display text-xl font-semibold text-gray-900">
        {t('data.title')}
      </h2>
      <p className="mt-1 text-sm text-gray-600">{t('data.intro')}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void download('expenses')}
          className={button}
        >
          {t('data.expenses')}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void download('income')}
          className={button}
        >
          {t('data.income')}
        </button>
      </div>
      <p
        role={message && !message.ok ? 'alert' : 'status'}
        className={`mt-2 min-h-5 text-sm ${message && !message.ok ? 'text-red-700' : 'text-gray-600'}`}
      >
        {message?.text ?? ''}
      </p>
    </section>
  );
}
