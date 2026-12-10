import { CURRENCY_CODES, type CurrencyCode } from '@pennypeak/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import type { MessageKey } from '../../i18n/messages';
import { currentLocale } from '../../i18n/language';
import { PageHeader } from '../../components/PageHeader';
import { useT } from '../../i18n/translate';
import { getCurrency } from '../../money';
import { type ThemePreference, useThemePreference } from '../../theme';
import { useAuth } from '../auth/AuthContext';
import { DeleteAccount } from './DeleteAccount';

/** "USD – US Dollar", named in the app's language. */
function currencyName(code: CurrencyCode): string {
  try {
    const name = new Intl.DisplayNames(currentLocale(), { type: 'currency' }).of(code);
    return name ? `${code} – ${name}` : code;
  } catch {
    return code;
  }
}

const THEMES: { value: ThemePreference; label: MessageKey; text: MessageKey }[] = [
  { value: 'light', label: 'set.themeLight', text: 'set.themeLightText' },
  { value: 'dark', label: 'set.themeDark', text: 'set.themeDarkText' },
  { value: 'system', label: 'set.themeSystem', text: 'set.themeSystemText' },
];

/** Currency (ADR-038): which currency amounts are shown in. Never converts anything. */
export function SettingsPage() {
  const { changeCurrency, logoutEverywhere } = useAuth();
  const { t } = useT();
  const [loggingOut, setLoggingOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const currency = getCurrency();
  const [theme, setTheme] = useThemePreference();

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
      <PageHeader backTo="/" backLabel={t('goals.home')} title={t('set.title')} />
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

      <fieldset className="mt-6">
        <legend className="font-display text-xl font-semibold text-gray-900">
          {t('set.appearance')}
        </legend>
        <div className="mt-3 flex flex-col gap-2">
          {THEMES.map((option) => (
            <label
              key={option.value}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-gray-200 bg-white px-4 has-checked:border-emerald-700 has-focus-visible:ring-2 has-focus-visible:ring-emerald-500"
            >
              <input
                type="radio"
                name="theme"
                value={option.value}
                checked={theme === option.value}
                onChange={() => setTheme(option.value)}
                className="size-5 accent-emerald-700"
              />
              <span>
                <span className="block font-medium text-gray-900">{t(option.label)}</span>
                <span className="block text-sm text-gray-600">{t(option.text)}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-gray-600">{t('set.themeNote')}</p>
      </fieldset>

      <h2 className="mt-6 font-display text-xl font-semibold text-gray-900">{t('set.security')}</h2>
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

      <DeleteAccount />

      <p className="mt-8 text-sm">
        <Link to="/privacy" className="text-emerald-700 underline">
          {t('legal.privacy')}
        </Link>
      </p>
    </section>
  );
}
