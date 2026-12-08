import type { CoachAnswerResponse } from '@pennypeak/shared';
import { useState } from 'react';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';

/** NM-80: ask a question in plain words; the answer comes with why and the numbers it rests on. */
export function AskCoach({ suggestions = [] }: { suggestions?: string[] }) {
  const { authedSend } = useAuth();
  const { t } = useT();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<CoachAnswerResponse | null>(null);
  const [failed, setFailed] = useState(false);

  async function send(text: string) {
    if (text.trim().length < 2) return;
    setFailed(false);
    try {
      setAnswer(await authedSend<CoachAnswerResponse>('POST', '/coach/ask', { question: text }));
    } catch {
      setFailed(true);
    }
  }

  function ask(event: React.FormEvent) {
    event.preventDefault();
    void send(question);
  }

  return (
    <section
      aria-label={t('forecast.coach.title')}
      className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm p-4 text-sm"
    >
      <h2 className="font-display text-base font-semibold">{t('forecast.coach.title')}</h2>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-col gap-2">
          {suggestions.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => {
                setQuestion(text);
                void send(text);
              }}
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-left hover:bg-gray-50"
            >
              {text}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={ask} className="mt-2 flex gap-2">
        <input
          aria-label={t('forecast.coach.question')}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t('forecast.coach.placeholder')}
          className="min-w-0 flex-1 rounded border px-2 py-1"
        />
        <button type="submit" className="rounded bg-emerald-700 px-3 py-1 text-white">
          {t('forecast.coach.ask')}
        </button>
      </form>
      {failed && <p className="mt-2 text-red-700">{t('forecast.coach.failed')}</p>}
      {answer && (
        <div className="mt-3">
          <p>{answer.answer}</p>
          <p className="mt-1 text-gray-600">{t('forecast.coach.why', { why: answer.why })}</p>
          {answer.facts.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-gray-600">
              {answer.facts.map((f) => (
                <li key={f.text}>{f.text}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
