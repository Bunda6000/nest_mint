import { useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/messages';
import { useT } from '../i18n/translate';
import { MUTATED_EVENT, type MutatedDetail } from '../api/mutated';

const SHOW_MS = 3000;

/** A short confirmation ("Saved", "Deleted", "Marked as paid") after a change succeeds. */
export function Toaster() {
  const { t } = useT();
  const [message, setMessage] = useState<MessageKey | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function onMutated(event: Event) {
      // A tiny buzz on phones that support it, so a save is felt as well as seen.
      if (typeof navigator.vibrate === 'function') navigator.vibrate(12);
      setMessage((event as CustomEvent<MutatedDetail>).detail.message);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(null), SHOW_MS);
    }
    window.addEventListener(MUTATED_EVENT, onMutated);
    return () => {
      window.removeEventListener(MUTATED_EVENT, onMutated);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[72px] z-30 flex justify-center px-4 lg:bottom-6 lg:pl-60"
    >
      {message && (
        <p
          data-testid="toast"
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm text-white shadow-lg"
        >
          {t(message)}
        </p>
      )}
    </div>
  );
}
