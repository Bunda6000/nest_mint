import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client';
import { FeedbackPage } from './FeedbackPage';

const auth = vi.hoisted(() => ({ authedSend: vi.fn() }));
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }));

const renderPage = (from?: string) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/feedback', state: from ? { from } : null }]}>
      <FeedbackPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  auth.authedSend.mockResolvedValue({ id: 'f1' });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('FeedbackPage', () => {
  it('sends the kind, the message and the screen it came from', async () => {
    renderPage('/coach');
    await userEvent.click(screen.getByLabelText('Bug'));
    await userEvent.type(screen.getByLabelText('Your message'), 'The Ask button does nothing');
    await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));

    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('POST', '/feedback', {
        kind: 'bug',
        message: 'The Ask button does nothing',
        page: '/coach',
      }),
    );
    expect(await screen.findByText('Thank you! Your feedback was sent.')).toBeTruthy();
  });

  it('suggests an idea by default and leaves the screen out when none was passed', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Your message'), 'Please add dark mode');
    await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));

    await waitFor(() =>
      expect(auth.authedSend).toHaveBeenCalledWith('POST', '/feedback', {
        kind: 'suggestion',
        message: 'Please add dark mode',
      }),
    );
  });

  it('does not send a message that is too short', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Your message'), 'Hi');
    await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(auth.authedSend).not.toHaveBeenCalled();
  });

  it('keeps the text and says so when sending fails', async () => {
    auth.authedSend.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Boom'));
    renderPage();
    await userEvent.type(screen.getByLabelText('Your message'), 'Something is wrong here');
    await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));

    expect((await screen.findByRole('alert')).textContent).toContain('The server had a problem');
    expect((screen.getByLabelText('Your message') as HTMLTextAreaElement).value).toBe(
      'Something is wrong here',
    );
  });
});
