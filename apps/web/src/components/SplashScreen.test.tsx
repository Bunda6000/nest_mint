import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SplashScreen } from './SplashScreen';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('start-up screen', () => {
  it('shows the turning coin above the name and still reads as loading', () => {
    render(<SplashScreen />);
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('PennyPeak');
    expect(status.textContent).toContain('Loading…');
    const coin = screen.getByTestId('spinning-coin');
    expect(coin.getAttribute('aria-hidden')).toBe('true');
    // Two faces and the seven discs of the rim, the same coin as in index.html.
    expect(coin.querySelectorAll('.pp-coin-face')).toHaveLength(2);
    expect(coin.querySelectorAll('.pp-coin-edge')).toHaveLength(36);
  });

  it('puts the coin on the page clock so it carries on from the first screen', () => {
    const animation = { startTime: null as number | null };
    const getAnimations = vi.fn(() => [animation]);
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      value: getAnimations,
      configurable: true,
    });
    try {
      render(<SplashScreen />);
      expect(getAnimations).toHaveBeenCalledWith({ subtree: true });
      expect(animation.startTime).toBe(0);
    } finally {
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
    }
  });
});
