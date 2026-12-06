import { useEffect, useRef, useState } from 'react';
import { localDay } from '../../format';
import { useT } from '../../i18n/translate';
import { quoteForDay } from './quotes';

export const QUOTE_SEEN_KEY = 'nestmint.quote.seen';

/** The day the quote was last shown on this device, or null. Storage can be missing or throw. */
function lastSeen(): string | null {
  try {
    return window.localStorage.getItem(QUOTE_SEEN_KEY);
  } catch {
    return null;
  }
}

function markSeen(day: string) {
  try {
    window.localStorage.setItem(QUOTE_SEEN_KEY, day);
  } catch {
    // Without storage the quote simply comes back at the next visit.
  }
}

interface DailyQuoteProps {
  /**
   * The popup is skipped while the test suite runs, so it does not sit in front of every other
   * screen's tests. Its own tests set this.
   */
  force?: boolean;
}

/** The first time the app is opened in a day, one sentence about money with its author. */
export function DailyQuote({ force = false }: DailyQuoteProps) {
  const { t, language } = useT();
  const today = localDay();
  const [open, setOpen] = useState(
    () => (force || import.meta.env.MODE !== 'test') && lastSeen() !== today,
  );
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    markSeen(today);
    close.current?.focus();
  }, [open, today]);

  if (!open) return null;
  const quote = quoteForDay(today);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => setOpen(false)}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('quote.title')}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <p className="text-xs font-medium tracking-wide text-emerald-700 uppercase">
          {t('quote.title')}
        </p>
        <blockquote className="mt-3 text-xl leading-snug font-semibold text-gray-900">
          “{quote.text[language]}”
        </blockquote>
        <p className="mt-3 text-sm text-gray-600">— {quote.author[language]}</p>
        <button
          ref={close}
          type="button"
          onClick={() => setOpen(false)}
          className="mt-6 w-full min-h-11 rounded-xl bg-emerald-700 shadow-sm hover:bg-emerald-800 px-4 py-2.5 font-medium text-white"
        >
          {t('quote.close')}
        </button>
      </div>
    </div>
  );
}
