import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GetStartedCard, START_KEY } from './GetStartedCard';

const auth = vi.hoisted(() => ({ authedGet: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

function answer({ income = false, expense = false, goal = false }) {
  auth.authedGet.mockImplementation(async (path: string) => {
    if (path === '/income') return { incomes: income ? [{ id: 'i1' }] : [] };
    if (path.startsWith('/transactions')) return { transactions: expense ? [{ id: 't1' }] : [] };
    if (path === '/goals') return { goals: goal ? [{ id: 'g1' }] : [] };
    throw new Error(`unexpected ${path}`);
  });
}

function renderCard() {
  return render(
    <MemoryRouter>
      <GetStartedCard />
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.removeItem(START_KEY));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('GetStartedCard', () => {
  it('shows a brand-new person three steps, each a link', async () => {
    answer({});
    renderCard();
    expect(await screen.findByRole('heading', { name: 'Get started' })).toBeTruthy();
    expect(screen.getByText('Three quick steps to see your money clearly.')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Add your monthly income/ }).getAttribute('href')).toBe(
      '/income',
    );
    expect(screen.getByRole('link', { name: /Log your first expense/ }).getAttribute('href')).toBe(
      '/expenses/new',
    );
    expect(screen.getByRole('link', { name: /Set a savings goal/ }).getAttribute('href')).toBe(
      '/goals',
    );
  });

  it('ticks off a step that is done and stays for the rest', async () => {
    answer({ income: true });
    renderCard();
    expect(await screen.findByText('1 of 3 done. Keep going!')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Add your monthly income/ })).toBeNull();
    expect(screen.getByText('(done)')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Log your first expense/ })).toBeTruthy();
  });

  it('goes away for good once every step is done', async () => {
    answer({ income: true, expense: true, goal: true });
    const { container } = renderCard();
    await waitFor(() => expect(localStorage.getItem(START_KEY)).toBe('done'));
    expect(container.textContent).toBe('');
  });

  it('can be hidden, and stays hidden', async () => {
    answer({});
    renderCard();
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Hide' }));
    expect(screen.queryByRole('heading', { name: 'Get started' })).toBeNull();
    expect(localStorage.getItem(START_KEY)).toBe('hidden');

    cleanup();
    renderCard();
    expect(screen.queryByRole('heading', { name: 'Get started' })).toBeNull();
    expect(auth.authedGet).toHaveBeenCalledTimes(3);
  });

  it('stays away when it cannot tell what is done', async () => {
    auth.authedGet.mockRejectedValue(new Error('offline'));
    const { container } = renderCard();
    await waitFor(() => expect(auth.authedGet).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });
});
