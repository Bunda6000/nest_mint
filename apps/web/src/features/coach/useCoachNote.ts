import type { CoachNoteEnvelope, CoachNoteResponse } from '@pennypeak/shared';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { hideNoteForToday, isNoteHidden, todayKey } from './noteStorage';

/**
 * Today's coach note. It is a nicety, so a failed load simply shows nothing, and "Not now" hides
 * it for the rest of the day on this device.
 */
export function useCoachNote(enabled = true) {
  const { authedGet } = useAuth();
  const [note, setNote] = useState<CoachNoteResponse | null>(null);
  const [hidden, setHidden] = useState(() => isNoteHidden());

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    authedGet<CoachNoteEnvelope>(`/coach/note?today=${todayKey()}`)
      .then((response) => active && setNote(response.note))
      .catch(() => active && setNote(null));
    return () => {
      active = false;
    };
  }, [authedGet, enabled]);

  const hide = useCallback(() => {
    hideNoteForToday();
    setHidden(true);
  }, []);

  return { note, hidden, hide };
}
