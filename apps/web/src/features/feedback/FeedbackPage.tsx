import {
  FEEDBACK_KINDS,
  FEEDBACK_MAX_ATTACHMENTS,
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MIN_LENGTH,
  type FeedbackKind,
  type FeedbackResponse,
  feedbackSchema,
} from '@pennypeak/shared';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { errorText } from '../../api/errorMessage';
import { PageHeader } from '../../components/PageHeader';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { preparePicture } from './preparePicture';

/** The screen the person came from, passed along by the "Send feedback" link. Only app paths count. */
function cameFrom(state: unknown): string | undefined {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/') ? from.slice(0, 200) : undefined;
}

/** Suggestions and bug reports. They are emailed to the owner and kept in the database. */
export function FeedbackPage() {
  const { authedSend } = useAuth();
  const { t } = useT();
  const location = useLocation();
  const page = cameFrom(location.state);
  const [kind, setKind] = useState<FeedbackKind>('suggestion');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  /** Pictures ready to send: JPEG as base64. */
  const [pictures, setPictures] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(
      0,
      FEEDBACK_MAX_ATTACHMENTS - pictures.length,
    );
    event.target.value = '';
    if (files.length === 0) return;
    setError(undefined);
    setReading(true);
    try {
      const ready: string[] = [];
      for (const file of files) ready.push(await preparePicture(file));
      setPictures((current) => [...current, ...ready].slice(0, FEEDBACK_MAX_ATTACHMENTS));
    } catch {
      setError(t('fb.attach.failed'));
    } finally {
      setReading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const parsed = feedbackSchema.safeParse({ kind, message, page });
    if (!parsed.success) {
      return setError(t('fb.tooShort', { min: FEEDBACK_MIN_LENGTH }));
    }
    setError(undefined);
    setSending(true);
    try {
      const body = pictures.length
        ? { ...parsed.data, attachments: pictures.map((data) => ({ data })) }
        : parsed.data;
      await authedSend<FeedbackResponse>('POST', '/feedback', body);
      setSent(true);
      setMessage('');
      setPictures([]);
    } catch (e) {
      setError(errorText(e, t, 'fb.failed'));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md p-4 md:max-w-xl">
      <PageHeader backTo="/settings" backLabel={t('goals.home')} title={t('fb.title')} />

      {sent ? (
        <div role="status" className="mt-4 rounded-2xl bg-emerald-50 p-4 text-emerald-900">
          <p>{t('fb.thanks')}</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-3 min-h-10 rounded-xl border border-emerald-600 bg-white px-3 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            {t('fb.another')}
          </button>
        </div>
      ) : (
        <form className="mt-2 flex flex-col gap-4" onSubmit={submit} noValidate>
          <p className="text-sm text-gray-600">{t('fb.intro')}</p>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-gray-800">{t('fb.kind')}</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {FEEDBACK_KINDS.map((option) => (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm ${
                    kind === option
                      ? 'border-emerald-600 bg-emerald-50 font-medium text-emerald-900'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="feedback-kind"
                    value={option}
                    checked={kind === option}
                    onChange={() => setKind(option)}
                    className="accent-emerald-700"
                  />
                  {t(`fb.kind.${option}`)}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1">
            <label htmlFor="feedback-message" className="text-sm font-medium text-gray-800">
              {t('fb.message')}
            </label>
            <textarea
              id="feedback-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={FEEDBACK_MAX_LENGTH}
              rows={7}
              placeholder={t('fb.placeholder')}
              aria-invalid={Boolean(error)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-right text-xs text-gray-500">
              {t('fb.count', { n: message.length, max: FEEDBACK_MAX_LENGTH })}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-gray-800">{t('fb.attach.title')}</p>
            <p className="text-xs text-gray-600">
              {t('fb.attach.hint', { n: FEEDBACK_MAX_ATTACHMENTS })}
            </p>
            {pictures.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {pictures.map((data, index) => (
                  <li key={data.slice(-40) + index} className="relative">
                    <img
                      src={`data:image/jpeg;base64,${data}`}
                      alt={t('fb.attach.alt', { n: index + 1 })}
                      className="h-20 w-20 rounded-xl border border-gray-300 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPictures((current) => current.filter((_, i) => i !== index))
                      }
                      aria-label={t('fb.attach.remove', { n: index + 1 })}
                      className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-gray-800 text-sm text-white shadow hover:bg-gray-900"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              onChange={pick}
              aria-label={t('fb.attach.add')}
              className="hidden"
              data-testid="feedback-file"
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={reading || pictures.length >= FEEDBACK_MAX_ATTACHMENTS}
              className="min-h-11 self-start rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-60"
            >
              {t(reading ? 'fb.attach.reading' : 'fb.attach.add')}
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <p className="text-xs text-gray-600">{t('fb.reply')}</p>
          <button
            type="submit"
            disabled={sending}
            className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 font-medium text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
          >
            {t(sending ? 'fb.sending' : 'fb.send')}
          </button>
        </form>
      )}
    </section>
  );
}
