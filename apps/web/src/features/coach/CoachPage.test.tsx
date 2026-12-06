import type { SavingsIdeaResponse } from '@nestmint/shared';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CoachPage } from './CoachPage';

const auth = vi.hoisted(() => ({ authedGet: vi.fn(), authedSend: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

const idea = (over: Partial<SavingsIdeaResponse> = {}): SavingsIdeaResponse => ({
  id: 'i1',
  kind: 'trim',
  categoryId: 'c1',
  categoryName: 'Restaurants',
  title: 'Spend 1,500 MKD less on Restaurants',
  why: 'Restaurants is 15% of your spending.',
  method: '15% of 10,000 = 1,500 a month',
  monthlyImpactMkd: 1_500,
  yearlyImpactMkd: 18_000,
  ...over,
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + JSON.stringify(location.state)}</p>;
}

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
  localStorage.setItem('nestmint.currency', 'MKD');
  auth.authedGet.mockResolvedValue({
    months: ['2026-10'],
    ideas: [idea(), idea({ id: 'i2', categoryId: 'c2', title: 'Groceries are rising' })],
    totalMonthlyMkd: 3_000,
    totalYearlyMkd: 36_000,
  });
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
    expect(hero.textContent).toContain('Spend 1,500 MKD less on Restaurants');
    expect(hero.textContent).toContain('15% of 10,000 = 1,500 a month');
    expect(screen.getByText('Groceries are rising')).toBeTruthy();
  });

  it('opens the what-if with the idea filled in', async () => {
    renderPage();
    const hero = await screen.findByLabelText('Biggest opportunity');
    await userEvent.click(hero.querySelector('button')!);
    expect((await screen.findByTestId('where')).textContent).toBe(
      '/forecast{"categoryId":"c1","amountMkd":1500}',
    );
  });

  it('hides an idea with "Not now" and remembers it', async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Hide “Groceries are rising” for now' }),
    );
    expect(screen.queryByText('Groceries are rising')).toBeNull();
    expect(JSON.parse(localStorage.getItem('nestmint.dismissedIdeas')!)).toEqual(['i2']);
  });

  it('says so when every idea is hidden', async () => {
    localStorage.setItem('nestmint.dismissedIdeas', JSON.stringify(['i1', 'i2']));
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
