import { fieldErrors, loginSchema } from '@pennypeak/shared';
import { type FormEvent, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { errorText } from '../../api/errorMessage';
import { TextField } from '../../components/TextField';
import { useT } from '../../i18n/translate';
import { LegalLinks } from '../legal/LegalLinks';
import { useAuth } from './AuthContext';
import { PublicHeader } from './PublicHeader';

type Errors = Record<string, string>;

export function LoginPage() {
  const { state, login } = useAuth();
  const { t } = useT();
  const location = useLocation();
  const from = (location.state as { from?: unknown } | null)?.from;
  // Only paths inside the app, never an address someone put into the link.
  const returnTo = typeof from === 'string' && /^\/(?!\/)/.test(from) ? from : '/';
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  if (state.status === 'authenticated') return <Navigate to={returnTo} replace />;

  const update = (field: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login(parsed.data);
    } catch (error) {
      setErrors({
        form: errorText(error, t, 'auth.somethingWrong'),
      });
      setSubmitting(false);
    }
  }

  return (
    <>
      <PublicHeader />
      <section className="mx-auto max-w-sm p-4 md:p-6">
        <h1 className="font-display text-xl font-bold sm:text-2xl">{t('auth.logIn')}</h1>
        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          {state.status === 'anonymous' && state.deleted && !errors.form && (
            <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
              {t('del.done')}
            </p>
          )}
          {state.status === 'anonymous' && state.expired && !errors.form && (
            <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {t('state.sessionExpired')}
            </p>
          )}
          {errors.form && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {errors.form}
            </p>
          )}
          <TextField
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={update('email')}
            error={errors.email}
          />
          <TextField
            label={t('auth.password')}
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={update('password')}
            error={errors.password}
          />
          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {submitting ? t('auth.loggingIn') : t('auth.logIn')}
          </button>
        </form>
        <p className="mt-4 text-sm">
          <Link to="/forgot-password" className="text-emerald-700 underline">
            {t('auth.forgot')}
          </Link>
        </p>
        <p className="mt-6 text-sm text-gray-600">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="text-emerald-700 underline">
            {t('auth.createOne')}
          </Link>
        </p>
        <LegalLinks deletion={false} />
      </section>
    </>
  );
}
