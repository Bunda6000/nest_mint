import { fieldErrors, passwordResetConfirmSchema } from '@pennypeak/shared';
import { errorText } from '../../api/errorMessage';
import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { apiPost } from '../../api/client';
import { TextField } from '../../components/TextField';
import { useT } from '../../i18n/translate';

/** NM-40: the page the emailed link opens. All sessions end once the password is changed. */
export function ResetPasswordPage() {
  const { t } = useT();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = passwordResetConfirmSchema.safeParse({ token, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    try {
      await apiPost('/auth/password-reset/confirm', parsed.data);
      setDone(true);
    } catch (e) {
      setErrors({
        form: errorText(e, t, 'auth.somethingWrong'),
      });
    }
  }

  return (
    <section className="mx-auto max-w-sm p-4 md:p-6 md:mt-20">
      <h1 className="font-display text-xl font-bold sm:text-2xl">{t('auth.resetTitle')}</h1>
      {done ? (
        <p className="mt-6 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {t('auth.passwordChanged')}{' '}
          <Link to="/login" className="underline">
            {t('auth.logIn')}
          </Link>
        </p>
      ) : (
        <form className="mt-6 flex flex-col gap-4" onSubmit={submit} noValidate>
          {(errors.form ?? errors.token) && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {errors.form ?? errors.token}{' '}
              <Link to="/forgot-password" className="underline">
                {t('auth.askNewLink')}
              </Link>
            </p>
          )}
          <TextField
            label={t('auth.newPassword')}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2 font-medium text-white"
          >
            {t('auth.changePassword')}
          </button>
        </form>
      )}
    </section>
  );
}
