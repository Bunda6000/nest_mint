import { useEffect, useRef, useState } from 'react';
import { localDay } from '../../format';
import { useT } from '../../i18n/translate';
import { inLanguage, quoteForDay } from './quotes';

export const QUOTE_SEEN_KEY = 'pennypeak.quote.seen';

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
   * The card is skipped while the test suite runs, so it does not sit in front of every other
   * screen's tests. Its own tests set this.
   */
  force?: boolean;
}

/** The first time the app is opened in a day, a small card with one sentence about money with its author. */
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
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, today]);

  if (!open) return null;
  const quote = quoteForDay(today);

  return (
    <aside
      aria-label={t('quote.title')}
      className="fixed right-4 bottom-36 left-4 z-20 max-w-sm rounded-2xl border border-gray-200 bg-white p-4 shadow-lg sm:left-auto lg:right-8 lg:bottom-24"
    >
      <p className="text-xs font-medium tracking-wide text-emerald-700 uppercase">
        {t('quote.title')}
      </p>
      <blockquote className="mt-2 text-base leading-snug font-semibold text-gray-900">
        “{inLanguage(quote.text, language)}”
      </blockquote>
      <p className="mt-2 text-sm text-gray-600">— {inLanguage(quote.author, language)}</p>
      <button
        ref={close}
        type="button"
        onClick={() => setOpen(false)}
        className="mt-3 min-h-11 rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
      >
        {t('quote.close')}
      </button>
    </aside>
  );
}
