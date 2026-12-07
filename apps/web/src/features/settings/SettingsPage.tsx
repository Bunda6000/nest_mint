import type { ExchangeRateResponse, ExchangeRatesResponse } from '@nestmint/shared';
import { LoadErrorText } from '../../components/LoadErrorText';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { formatDay, localDay } from '../../format';
import { setRates } from '../../rates';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';

type Load =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: ExchangeRatesResponse };

/** NM-36: euro amounts are denars ÷ the rate in force on the day. Add a rate from a date onward. */
export function SettingsPage() {
  const { authedGet, authedSend, logoutEverywhere } = useAuth();
  const { t } = useT();
  const [loggingOut, setLoggingOut] = useState(false);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [day, setDay] = useState(localDay());
  const [rate, setRate] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    authedGet<ExchangeRatesResponse>('/settings/rates')
      .then((data) => {
        if (!active) return;
        setRates(data.rates);
        setLoad({ status: 'ready', data });
      })
      .catch(() => active && setLoad({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet, attempt]);

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await action();
      setAttempt((n) => n + 1);
    } catch (error) {
      setProblem(
        error instanceof ApiError
          ? (Object.values(error.details)[0] ?? error.message)
          : t('goals.problem'),
      );
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    const value = Number(rate.replace(',', '.'));
    if (rate.trim() === '' || !Number.isFinite(value)) return setProblem(t('set.enterRate'));
    void run(async () => {
      await authedSend<ExchangeRateResponse>('PUT', `/settings/rates/${day}`, { mkdPerEur: value });
      setRate('');
    });
  }

  return (
    <section className="mx-auto max-w-md md:max-w-3xl p-4">
      <Link to="/" className="text-emerald-700 underline">
        {t('goals.home')}
      </Link>
      <h1 className="mt-2 font-display text-xl font-bold text-gray-900">{t('set.title')}</h1>
      <p className="mt-1 text-sm text-gray-600">{t('set.intro')}</p>

      {load.status === 'loading' && (
        <p role="status" className="mt-4 text-gray-500">
          {t('home.loading')}
        </p>
      )}
      {load.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          <LoadErrorText message="set.loadError" />{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setLoad({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
          >
            {t('home.tryAgain')}
          </button>
        </p>
      )}

      {load.status === 'ready' && (
        <>
          <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm">
            <li className="flex justify-between p-3 text-gray-600">
              <span>{t('set.untilFirst')}</span>
              <span className="tabular-nums">
                {t('set.perEur', { rate: String(load.data.defaultMkdPerEur) })}
              </span>
            </li>
            {load.data.rates.map((entry) => (
              <li key={entry.effectiveFrom} className="flex items-center justify-between gap-2 p-3">
                <span>{t('set.from', { day: formatDay(entry.effectiveFrom) })}</span>
                <span className="tabular-nums">
                  {t('set.perEur', { rate: String(entry.mkdPerEur) })}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={t('set.deleteRate', { day: formatDay(entry.effectiveFrom) })}
                  onClick={() =>
                    void run(() => authedSend('DELETE', `/settings/rates/${entry.effectiveFrom}`))
                  }
                  className="text-red-700 underline"
                >
                  {t('exp.deleteBtn')}
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={add} className="mt-4 space-y-3 text-sm" noValidate>
            <label className="block">
              <span className="text-gray-700">{t('set.effectiveFrom')}</span>
              <input
                type="date"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="mt-1 block rounded-xl border border-gray-300 bg-white px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="text-gray-700">{t('set.rate')}</span>
              <input
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="mt-1 block w-32 rounded-xl border border-gray-300 bg-white px-3 py-2"
              />
            </label>
            {problem && (
              <p role="alert" className="text-red-700">
                {problem}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 text-white disabled:opacity-60"
            >
              {t('set.save')}
            </button>
          </form>
        </>
      )}

      <h2 className="mt-8 font-display text-xl font-semibold text-gray-900">{t('set.security')}</h2>
      <p className="mt-1 text-sm text-gray-600">{t('set.securityText')}</p>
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
