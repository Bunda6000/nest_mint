import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetLanguage, setLanguage } from '../../i18n/language';
import { SettingsPage } from './SettingsPage';

const auth = vi.hoisted(() => ({
  changeCurrency: vi.fn(),
  logoutEverywhere: vi.fn(),
  deleteAccount: vi.fn(),
  // The coach settings section loads its own data; these tests are about the rest of the page.
  authedGet: vi.fn(() => new Promise(() => {})),
  authedSend: vi.fn(),
}));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  resetLanguage();
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  );

describe('SettingsPage', () => {
  it('offers MKD and the ten most traded currencies, starting on the current one', () => {
    renderPage();
    const select = screen.getByLabelText('Currency') as HTMLSelectElement;
    const codes = Array.from(select.options).map((o) => o.value);
    expect(codes).toEqual([
      'USD',
      'EUR',
      'JPY',
      'GBP',
      'CNY',
      'AUD',
      'CAD',
      'CHF',
      'HKD',
      'SGD',
      'MKD',
    ]);
    expect(select.value).toBe('MKD');
  });

  it('saves the chosen currency and says so, without any conversion', async () => {
    auth.changeCurrency.mockResolvedValue(undefined);
    renderPage();
    await userEvent.selectOptions(screen.getByLabelText('Currency'), 'GBP');
    expect(auth.changeCurrency).toHaveBeenCalledWith('GBP');
    expect(await screen.findByText('Saved.')).toBeTruthy();
  });

  it('says so when saving fails', async () => {
    auth.changeCurrency.mockRejectedValue(new Error('offline'));
    renderPage();
    await userEvent.selectOptions(screen.getByLabelText('Currency'), 'GBP');
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Could not save the currency. Please try again.',
    );
  });

  it('logs out everywhere on request', async () => {
    auth.logoutEverywhere.mockResolvedValue(undefined);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Log out everywhere' }));
    expect(auth.logoutEverywhere).toHaveBeenCalledTimes(1);
  });
});

describe('SettingsPage account deletion and privacy', () => {
  it('offers to delete the account and links the privacy policy', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Delete my account…' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Privacy policy' }).getAttribute('href')).toBe(
      '/privacy',
    );
  });
});

describe('SettingsPage in Macedonian', () => {
  it('shows the headings and the buttons in Macedonian', () => {
    setLanguage('mk');
    renderPage();
    expect(screen.getByRole('heading', { name: 'Валута' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Одјавете се насекаде' })).toBeTruthy();
  });
});

describe('SettingsPage styles', () => {
  it('offers the four styles beside the classic themes and applies the one picked', async () => {
    localStorage.clear();
    setLanguage('en');
    renderPage();
    for (const name of [/Frosted Peak/, /Minted/, /Paper Ledger/, /Peak Blocks/]) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
    await userEvent.click(screen.getByRole('radio', { name: /Frosted Peak/ }));
    expect(document.documentElement.dataset.look).toBe('glass');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(screen.getByRole('radio', { name: /^Light/ }));
    expect(document.documentElement.dataset.look).toBeUndefined();
    localStorage.clear();
  });
});
