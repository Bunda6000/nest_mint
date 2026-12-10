import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from './serviceWorker';

function fakeNavigator(register = vi.fn().mockResolvedValue({ scope: '/' })) {
  return { nav: { serviceWorker: { register } } as unknown as Navigator, register };
}

describe('registerServiceWorker', () => {
  it('registers /sw.js for the whole app and always checks for a new worker', async () => {
    const { nav, register } = fakeNavigator();
    await registerServiceWorker(nav, true);
    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/', updateViaCache: 'none' });
  });

  it('does nothing in development', async () => {
    const { nav, register } = fakeNavigator();
    expect(await registerServiceWorker(nav, false)).toBeUndefined();
    expect(register).not.toHaveBeenCalled();
  });

  it('does nothing when the browser has no service workers', async () => {
    expect(await registerServiceWorker({} as Navigator, true)).toBeUndefined();
  });

  it('does not break the app when registering fails', async () => {
    const { nav } = fakeNavigator(vi.fn().mockRejectedValue(new Error('blocked')));
    expect(await registerServiceWorker(nav, true)).toBeUndefined();
  });
});
