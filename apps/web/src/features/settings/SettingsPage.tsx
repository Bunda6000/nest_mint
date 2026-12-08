import { CURRENCY_CODES, type CurrencyCode } from '@nestmint/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { currentLocale } from '../../i18n/language';
import { useT } from '../../i18n/translate';
import { getCurrency } from '../../money';
import { useAuth } from '../auth/AuthContext';

/** "USD – US Dollar", named in the app's language. */
function currencyName(code: CurrencyCode): string {
  try {
    const name = new Intl.DisplayNames(currentLocale(), { type: 'currency' }).of(code);
    return name ? `${code} – ${name}` : code;
  } catch {
    return code;
  }
}

/** Currency (ADR-038): which currency amounts are shown in. Never converts anything. */
export function SettingsPage() {
  const { changeCurrency, logoutEverywhere } = useAuth();
  const { t } = useT();
  const [loggingOut, setLoggingOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const currency = getCurrency();

  async function pick(next: CurrencyCode) {
    if (saving || next === currency) return;
    setSaving(true);
    setMessage(null);
    try {
      await changeCurrency(next);
      setMessage({ text: t('set.currencySaved'), ok: true });
    } catch {
      setMessage({ text: t('set.currencyFailed'), ok: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4">
      <Link to="/" className="text-emerald-700 underline">
        {t('goals.home')}
      </Link>
      <h1 className="mt-2 font-display text-xl font-bold text-gray-900">{t('set.title')}</h1>
      <p className="mt-1 text-sm text-gray-600">{t('set.intro')}</p>

      <label className="mt-4 block text-sm">
        <span className="text-gray-700">{t('set.currencyLabel')}</span>
        <select
          value={currency}
          disabled={saving}
          onChange={(event) => void pick(event.target.value as CurrencyCode)}
          className="mt-1 block w-full max-w-xs rounded-xl border border-gray-300 bg-white px-3 py-2"
        >
          {CURRENCY_CODES.map((code) => (
            <option key={code} value={code}>
              {currencyName(code)}
            </option>
          ))}
        </select>
      </label>
      <p
        role={message && !message.ok ? 'alert' : 'status'}
        className={`mt-1 min-h-5 text-sm ${message && !message.ok ? 'text-red-700' : 'text-gray-600'}`}
      >
        {message?.text ?? ''}
      </p>

      <h2 className="mt-8 font-display text-xl font-semibold text-gray-900">{t('set.security')}</h2>
      <p className="mt-1 text-sm text-gray-600">{t('set.securityText')}</p>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {problem}
        </p>
      )}
      <button
        type="button"
        disabled={loggingOut}
        onClick={() => {
          setLoggingOut(true);
          logoutEverywhere().catch(() => {
            setLoggingOut(false);
            setProblem(t('set.logoutFailed'));
          });
        }}
        className="mt-3 rounded-xl border border-gray-300 bg-white px-4 py-2 hover:bg-gray-50 disabled:opacity-60"
      >
        {t('set.logoutAll')}
      </button>
    </section>
  );
}
