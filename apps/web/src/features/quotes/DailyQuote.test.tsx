import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetLanguage, setLanguage } from '../../i18n/language';
import { DailyQuote, QUOTE_SEEN_KEY } from './DailyQuote';
import { quoteForDay } from './quotes';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 6, 9, 0, 0)); // 6 Dec 2026, local time
});

afterEach(() => {
  cleanup();
  resetLanguage();
  localStorage.clear();
  vi.useRealTimers();
});

describe('DailyQuote', () => {
  it("shows today's quote and its author the first time the app is opened in a day", () => {
    render(<DailyQuote force />);
    const quote = quoteForDay('2026-12-06');
    expect(screen.getByRole('complementary', { name: 'Thought for today' })).toBeTruthy();
    expect(screen.getByText(`“${quote.text.en}”`)).toBeTruthy();
    expect(screen.getByText(`— ${quote.author.en}`)).toBeTruthy();
    expect(localStorage.getItem(QUOTE_SEEN_KEY)).toBe('2026-12-06');
  });

  it('closes with the button and with Escape', async () => {
    const user = userEvent.setup();
    render(<DailyQuote force />);
    await user.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('complementary')).toBeNull();

    cleanup();
    localStorage.clear();
    render(<DailyQuote force />);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('does not show again the same day, but does the next day', () => {
    localStorage.setItem(QUOTE_SEEN_KEY, '2026-12-06');
    render(<DailyQuote force />);
    expect(screen.queryByRole('complementary')).toBeNull();

    cleanup();
    vi.setSystemTime(new Date(2026, 11, 7, 9, 0, 0));
    render(<DailyQuote force />);
    expect(screen.getByRole('complementary')).toBeTruthy();
  });

  it('shows the sentence and the author in Macedonian', () => {
    setLanguage('mk');
    render(<DailyQuote force />);
    const quote = quoteForDay('2026-12-06');
    expect(screen.getByRole('complementary', { name: 'Мисла за денес' })).toBeTruthy();
    expect(screen.getByText(`“${quote.text.mk}”`)).toBeTruthy();
    expect(screen.getByText(`— ${quote.author.mk}`)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Во ред' })).toBeTruthy();
  });

  it('stays out of the way while the test suite runs unless forced', () => {
    render(<DailyQuote />);
    expect(screen.queryByRole('complementary')).toBeNull();
  });
});
