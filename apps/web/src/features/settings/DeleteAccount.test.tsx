import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client';
import { DeleteAccount } from './DeleteAccount';

const auth = vi.hoisted(() => ({ deleteAccount: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderIt = () =>
  render(
    <MemoryRouter>
      <DeleteAccount />
    </MemoryRouter>,
  );

async function openAndType(password: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Delete my account…' }));
  if (password) await userEvent.type(screen.getByLabelText('Your password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Delete forever' }));
}

describe('DeleteAccount', () => {
  it('says what is deleted and asks before showing the password step', () => {
    renderIt();
    expect(screen.getByRole('heading', { name: 'Delete account' })).toBeTruthy();
    expect(screen.getByText(/cannot be undone/)).toBeTruthy();
    expect(screen.queryByLabelText('Your password')).toBeNull();
  });

  it('deletes with the password typed in', async () => {
    auth.deleteAccount.mockResolvedValue(undefined);
    renderIt();
    await openAndType('my-secret-password');
    expect(auth.deleteAccount).toHaveBeenCalledWith('my-secret-password');
  });

  it('needs the password and sends nothing without it', async () => {
    renderIt();
    await openAndType('');
    expect(auth.deleteAccount).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Your password').getAttribute('aria-invalid')).toBe('true');
  });

  it('says so when the password is wrong, and lets the user try again', async () => {
    auth.deleteAccount.mockRejectedValue(
      new ApiError(403, 'INVALID_CREDENTIALS', 'That password is not right.'),
    );
    renderIt();
    await openAndType('wrong');
    expect(await screen.findByText('That password is not right.')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Delete forever' }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('explains a dropped connection', async () => {
    auth.deleteAccount.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'offline'));
    renderIt();
    await openAndType('my-secret-password');
    expect((await screen.findByRole('alert')).textContent).toMatch(/server/i);
  });

  it('can be cancelled', async () => {
    renderIt();
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account…' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Your password')).toBeNull();
  });
});
