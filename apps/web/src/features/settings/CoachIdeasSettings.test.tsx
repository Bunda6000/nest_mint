import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CoachIdeasSettings } from './CoachIdeasSettings';

const auth = vi.hoisted(() => ({ authedGet: vi.fn(), authedSend: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

const ideas = {
  level: 'balanced',
  counts: { fewer: 1, balanced: 4, more: 6 },
  trimStartMinor: { fewer: 12_800, balanced: 8_000, more: 4_800 },
  months: [],
  ideas: [],
  totalMonthlyMinor: 0,
  totalYearlyMinor: 0,
};
const categories = {
  groups: [
    {
      id: 'g',
      name: 'Home',
      archived: false,
      categories: [
        { id: 'c1', groupId: 'g', name: 'Groceries', archived: false },
        { id: 'c2', groupId: 'g', name: 'Restaurants', archived: false },
        { id: 'c3', groupId: 'g', name: 'Old', archived: true },
      ],
    },
  ],
};

beforeEach(() => {
  auth.authedGet.mockImplementation(async (path: string) =>
    path === '/insights/settings'
      ? { level: 'balanced', excludedCategoryIds: ['c1'] }
      : path === '/categories'
        ? categories
        : ideas,
  );
  auth.authedSend.mockImplementation(async (_m: string, _p: string, body: unknown) => body);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderIt = () =>
  render(
    <MemoryRouter>
      <CoachIdeasSettings />
    </MemoryRouter>,
  );

describe('CoachIdeasSettings', () => {
  it('shows the three levels with Balanced chosen, the example amounts and the live count', async () => {
    renderIt();
    const balanced = (await screen.findByRole('radio', { name: /Balanced/ })) as HTMLInputElement;
    expect(balanced.checked).toBe(true);
    expect(screen.getByText(/Trims start at about .*80 a month/)).toBeTruthy();
    expect(screen.getByText(/Trims start at about .*128 a month/)).toBeTruthy();
    expect(screen.getByText('At this level you would see 4 ideas right now.')).toBeTruthy();
  });

  it('shows the excluded categories as chips and ticked boxes in the dropdown', async () => {
    renderIt();
    const button = await screen.findByRole('button', { name: 'Never suggest cuts in' });
    expect(button.textContent).toContain('Groceries');
    expect(screen.getByRole('button', { name: 'Remove Groceries' })).toBeTruthy();
    await userEvent.click(button);
    expect((screen.getByRole('checkbox', { name: 'Groceries' }) as HTMLInputElement).checked).toBe(
      true,
    );
    expect(
      (screen.getByRole('checkbox', { name: 'Restaurants' }) as HTMLInputElement).checked,
    ).toBe(false);
    expect(screen.queryByRole('checkbox', { name: 'Old' })).toBeNull();
  });

  it('saves a new level straight away and reloads the counts', async () => {
    renderIt();
    await userEvent.click(await screen.findByRole('radio', { name: /More ideas/ }));
    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('PUT', '/insights/settings', {
        level: 'more',
        excludedCategoryIds: ['c1'],
      }),
    );
    expect(await screen.findByText('Saved.')).toBeTruthy();
  });

  it('saves a ticked category together with the level', async () => {
    renderIt();
    await userEvent.click(await screen.findByRole('button', { name: 'Never suggest cuts in' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Restaurants' }));
    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('PUT', '/insights/settings', {
        level: 'balanced',
        excludedCategoryIds: ['c1', 'c2'],
      }),
    );
  });

  it('puts the choice back and says so when saving fails', async () => {
    auth.authedSend.mockRejectedValue(new Error('no'));
    renderIt();
    await userEvent.click(await screen.findByRole('radio', { name: /Fewer ideas/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Could not save');
    expect((screen.getByRole('radio', { name: /Balanced/ }) as HTMLInputElement).checked).toBe(
      true,
    );
  });

  it('says so when the settings cannot be loaded', async () => {
    auth.authedGet.mockRejectedValue(new Error('offline'));
    renderIt();
    expect((await screen.findByRole('alert')).textContent).toContain('Could not load');
  });

  it('removes a category with its chip', async () => {
    renderIt();
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Groceries' }));
    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('PUT', '/insights/settings', {
        level: 'balanced',
        excludedCategoryIds: [],
      }),
    );
  });
});
