import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client';
import { FeedbackPage } from './FeedbackPage';

const picture = vi.hoisted(() => ({ preparePicture: vi.fn() }));
vi.mock('./preparePicture', () => picture);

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

  describe('pictures', () => {
    const png = () => new File(['x'], 'shot.png', { type: 'image/png' });

    it('sends the chosen pictures with the message', async () => {
      picture.preparePicture.mockResolvedValue('QUJD');
      renderPage('/goals');
      await userEvent.upload(screen.getByTestId('feedback-file'), png());
      expect(await screen.findByAltText('Picture 1')).toBeTruthy();
      await userEvent.type(screen.getByLabelText('Your message'), 'See the picture');
      await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));

      await waitFor(() =>
        expect(auth.authedSend).toHaveBeenCalledWith('POST', '/feedback', {
          kind: 'suggestion',
          message: 'See the picture',
          page: '/goals',
          attachments: [{ data: 'QUJD' }],
        }),
      );
    });

    it('lets a picture be removed before sending', async () => {
      picture.preparePicture.mockResolvedValue('QUJD');
      renderPage();
      await userEvent.upload(screen.getByTestId('feedback-file'), png());
      await userEvent.click(await screen.findByRole('button', { name: 'Remove picture 1' }));
      expect(screen.queryByAltText('Picture 1')).toBeNull();
    });

    it('says so when a picture cannot be read, and keeps the form', async () => {
      picture.preparePicture.mockRejectedValue(new Error('bad'));
      renderPage();
      await userEvent.upload(screen.getByTestId('feedback-file'), png());
      expect((await screen.findByRole('alert')).textContent).toMatch(/could not be read/i);
    });

    it('stops at three pictures', async () => {
      picture.preparePicture.mockResolvedValue('QUJD');
      renderPage();
      await userEvent.upload(screen.getByTestId('feedback-file'), [png(), png(), png(), png()]);
      expect(await screen.findAllByRole('img')).toHaveLength(3);
      expect(
        (screen.getByRole('button', { name: 'Add a picture' }) as HTMLButtonElement).disabled,
      ).toBe(true);
    });
  });
});
