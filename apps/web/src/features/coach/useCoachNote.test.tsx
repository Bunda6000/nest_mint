import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCoachNote } from './useCoachNote';
import { todayKey } from './noteStorage';

const auth = vi.hoisted(() => ({ authedGet: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

afterEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('useCoachNote', () => {
  it("asks for the note of this device's own day", async () => {
    auth.authedGet.mockResolvedValue({ note: null });
    renderHook(() => useCoachNote());
    await waitFor(() =>
      expect(auth.authedGet).toHaveBeenCalledWith(`/coach/note?today=${todayKey()}`),
    );
  });
});
