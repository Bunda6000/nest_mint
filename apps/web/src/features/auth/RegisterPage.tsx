import {
  fieldErrors,
  PASSWORD_MIN_LENGTH,
  registerSchema,
  type UserResponse,
} from '@pennypeak/shared';
import { errorKey } from '../../api/errorMessage';
import { useT } from '../../i18n/translate';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { ApiError, apiPost } from '../../api/client';
import { TextField } from '../../components/TextField';
import { LegalLinks } from '../legal/LegalLinks';

type Errors = Record<string, string>;

export function RegisterPage() {
  const { t } = useT();
  const [values, setValues] = useState({ email: '', displayName: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<UserResponse | null>(null);

  const update = (field: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      setCreated(await apiPost<UserResponse>('/auth/register', parsed.data));
    } catch (error) {
      setErrors(
        error instanceof ApiError
          ? { form: errorKey(error) ? t(errorKey(error)!) : error.message, ...error.details }
          : { form: t('auth.somethingWrong') },
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <section className="mx-auto max-w-sm p-4 md:p-6 md:mt-20" aria-live="polite">
        <h1 className="font-display text-xl font-bold sm:text-2xl">{t('reg.created')}</h1>
        <p className="mt-2 text-gray-600">
          {t('reg.welcome', {
            name: created.displayName ? `, ${created.displayName}` : '',
            email: created.email,
          })}
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 font-medium text-white"
        >
          {t('auth.logIn')}
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-sm p-4 md:p-6 md:mt-20">
      <h1 className="font-display text-xl font-bold sm:text-2xl">{t('reg.title')}</h1>
      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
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
          label={t('reg.name')}
          autoComplete="name"
          value={values.displayName}
          onChange={update('displayName')}
          error={errors.displayName}
        />
        <TextField
          label={t('auth.password')}
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={update('password')}
          error={errors.password}
          hint={t('reg.hint', { n: PASSWORD_MIN_LENGTH })}
        />
        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {submitting ? t('reg.creating') : t('reg.create')}
        </button>
      </form>
      <p className="mt-6 text-sm text-gray-600">
        {t('reg.haveAccount')}{' '}
        <Link to="/login" className="text-emerald-700 underline">
          {t('auth.logIn')}
        </Link>
      </p>
      <LegalLinks />
    </section>
  );
}
