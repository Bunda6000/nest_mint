import { type FormEvent, useState } from 'react';
import { ApiError } from '../../api/client';
import { errorText } from '../../api/errorMessage';
import { TextField } from '../../components/TextField';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';

/**
 * Deletes the account and all of its data (Google Play's account deletion rule,
 * docs/adr/040-account-deletion.md). Two steps: open the panel, then confirm with the password.
 */
export function DeleteAccount() {
  const { deleteAccount } = useAuth();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setPassword('');
    setPasswordError(undefined);
    setProblem(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (deleting) return;
    if (!password) return setPasswordError(t('del.password'));
    setPasswordError(undefined);
    setProblem(null);
    setDeleting(true);
    try {
      // On success the app leaves this screen, so there is nothing more to update here.
      await deleteAccount(password);
    } catch (error) {
      setDeleting(false);
      if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') {
        setPasswordError(t('del.wrongPassword'));
      } else {
        setProblem(errorText(error, t, 'del.failed'));
      }
    }
  }

  return (
    <div id="delete-account">
      <h2 className="mt-8 font-display text-xl font-semibold text-gray-900">{t('del.title')}</h2>
      <p className="mt-1 text-sm text-gray-600">{t('del.text')}</p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 rounded-xl border border-red-300 bg-white px-4 py-2 text-red-700 hover:bg-red-50"
        >
          {t('del.start')}
        </button>
      ) : (
        <form
          onSubmit={submit}
          noValidate
          className="mt-3 flex max-w-sm flex-col gap-3 rounded-2xl border-2 border-red-200 bg-red-50/40 p-4"
        >
          <p className="text-sm text-gray-800">{t('del.confirmText')}</p>
          <TextField
            label={t('del.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={passwordError}
          />
          {problem && (
            <p role="alert" className="text-sm text-red-700">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={deleting}
              className="min-h-11 rounded-xl bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {deleting ? t('del.deleting') : t('del.confirm')}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={close}
              className="min-h-11 rounded-xl border border-gray-300 bg-white px-4 py-2 hover:bg-gray-50 disabled:opacity-60"
            >
              {t('del.cancel')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
