import type { SavingsIdeaResponse } from '@pennypeak/shared';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CoachPage } from './CoachPage';

const auth = vi.hoisted(() => ({
  authedGet: vi.fn(),
  authedSend: vi.fn(),
  state: { status: 'authenticated', user: { displayName: 'Filip', email: 'f@example.com' } },
}));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

const idea = (over: Partial<SavingsIdeaResponse> = {}): SavingsIdeaResponse => ({
  id: 'i1',
  kind: 'trim',
  categoryId: 'c1',
  categoryName: 'Restaurants',
  title: 'Spend MKD 1,500 less on Restaurants',
  why: 'Restaurants is 15% of your spending.',
  method: '15% of 10,000 = 1,500 a month',
  params: {},
  monthlyImpactMinor: 150_000,
  yearlyImpactMinor: 1_800_000,
  ...over,
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + JSON.stringify(location.state)}</p>;
}

let serverDismissed: string[] = [];

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/coach']}>
      <Routes>
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/forecast" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  serverDismissed = [];
  auth.authedGet.mockImplementation(async (path: string) =>
    path === '/coach/note'
      ? { note: null }
      : path === '/coach/dismissed-ideas'
        ? { ids: serverDismissed }
        : {
            level: 'balanced',
            counts: { fewer: 1, balanced: 2, more: 3 },
            trimStartMinor: { fewer: 12_800, balanced: 8_000, more: 4_800 },
            months: ['2026-10'],
            ideas: [idea(), idea({ id: 'i2', categoryId: 'c2', title: 'Groceries are rising' })],
            totalMonthlyMinor: 300_000,
            totalYearlyMinor: 3_600_000,
          },
  );
  auth.authedSend.mockResolvedValue({
    answer: 'Start with Restaurants.',
    why: 'Because.',
    facts: [],
    provider: 'rules',
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe('CoachPage', () => {
  it('shows the biggest opportunity first, with its calculation', async () => {
    renderPage();
    const hero = await screen.findByLabelText('Biggest opportunity');
    expect(hero.textContent).toContain('Spend MKD 1,500 less on Restaurants');
    expect(hero.textContent).toContain('15% of 10,000 = 1,500 a month');
    expect(screen.getByText('Groceries are rising')).toBeTruthy();
  });

  it('links to the idea settings with the current level', async () => {
    renderPage();
    const link = await screen.findByRole('link', { name: 'Tune ideas · Balanced' });
    expect(link.getAttribute('href')).toBe('/settings#coach-ideas');
  });

  it('opens the what-if with the idea filled in', async () => {
    renderPage();
    const hero = await screen.findByLabelText('Biggest opportunity');
    await userEvent.click(hero.querySelector('button')!);
    expect((await screen.findByTestId('where')).textContent).toBe(
      '/forecast{"categoryId":"c1","amountMinor":150000}',
    );
  });

  it('hides an idea with "Not now" and remembers it', async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Hide “Groceries are rising” for now' }),
    );
    expect(screen.queryByText('Groceries are rising')).toBeNull();
    expect(JSON.parse(localStorage.getItem('pennypeak.dismissedIdeas')!)).toEqual(['i2']);
  });

  it('tells the server about "Not now", and brings it back on Undo', async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Hide “Groceries are rising” for now' }),
    );
    expect(auth.authedSend).toHaveBeenCalledWith('PUT', '/coach/dismissed-ideas', { ids: ['i2'] });
    await userEvent.click(await screen.findByRole('button', { name: /undo/i }));
    expect(auth.authedSend).toHaveBeenCalledWith('DELETE', '/coach/dismissed-ideas', {
      ids: ['i2'],
    });
    expect(await screen.findByText('Groceries are rising')).toBeTruthy();
  });

  it('hides what another device put aside', async () => {
    serverDismissed = ['i2'];
    renderPage();
    await screen.findByLabelText('Biggest opportunity');
    await waitFor(() => expect(screen.queryByText('Groceries are rising')).toBeNull());
    expect(JSON.parse(localStorage.getItem('pennypeak.dismissedIdeas')!)).toEqual(['i2']);
  });

  it('sends up what only this device had put aside', async () => {
    localStorage.setItem('pennypeak.dismissedIdeas', JSON.stringify(['i2']));
    renderPage();
    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('PUT', '/coach/dismissed-ideas', {
        ids: ['i2'],
      }),
    );
  });

  it('says so when every idea is hidden', async () => {
    localStorage.setItem('pennypeak.dismissedIdeas', JSON.stringify(['i1', 'i2']));
    renderPage();
    expect(await screen.findByText(/No ideas left for now/)).toBeTruthy();
  });

  it('answers a suggested question with one tap', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Will I reach my goals?' }));
    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('POST', '/coach/ask', {
        question: 'Will I reach my goals?',
      }),
    );
    expect(await screen.findByText('Start with Restaurants.')).toBeTruthy();
  });
});
