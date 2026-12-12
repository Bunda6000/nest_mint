import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hideNoteForToday } from '../coach/noteStorage';
import { CoachNoteStrip } from './CoachNoteStrip';

const auth = vi.hoisted(() => ({ authedGet: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

const note = {
  month: '2026-12',
  status: 'under',
  plannedMinor: 150_000,
  spentMinor: 40_000,
  expectedMinor: 58_065,
  gapMinor: 18_065,
  monthSharePercent: 39,
  projectedMinor: 103_333,
  projectedLeftMinor: 46_667,
  daysElapsed: 12,
  goal: null,
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

const renderIt = () =>
  render(
    <MemoryRouter>
      <CoachNoteStrip enabled />
    </MemoryRouter>,
  );

describe('CoachNoteStrip', () => {
  it('links to the Coach page with one line from the note', async () => {
    auth.authedGet.mockResolvedValue({ note });
    renderIt();
    const strip = await screen.findByTestId('coach-strip');
    expect(strip.getAttribute('href')).toBe('/coach');
    expect(strip.textContent).toContain('under your spending pace');
  });

  it('shows nothing without a note, after "Not now" today, or when loading fails', async () => {
    auth.authedGet.mockResolvedValue({ note: null });
    renderIt();
    await waitFor(() => expect(auth.authedGet).toHaveBeenCalled());
    expect(screen.queryByTestId('coach-strip')).toBeNull();
    cleanup();

    auth.authedGet.mockResolvedValue({ note });
    hideNoteForToday();
    renderIt();
    await waitFor(() => expect(auth.authedGet).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('coach-strip')).toBeNull();
    cleanup();

    localStorage.clear();
    auth.authedGet.mockRejectedValue(new Error('offline'));
    renderIt();
    await waitFor(() => expect(auth.authedGet).toHaveBeenCalledTimes(3));
    expect(screen.queryByTestId('coach-strip')).toBeNull();
  });
});
