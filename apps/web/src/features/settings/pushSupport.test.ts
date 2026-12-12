import { describe, expect, it } from 'vitest';
import { keyToBytes, pushSupported } from './pushSupport';

describe('pushSupported', () => {
  it('needs the service worker, push and notifications together', () => {
    expect(pushSupported({ serviceWorker: {}, PushManager: {}, Notification: {} })).toBe(true);
    expect(pushSupported({ serviceWorker: {}, PushManager: {} })).toBe(false);
    expect(pushSupported({})).toBe(false);
  });
});

describe('keyToBytes', () => {
  it('reads a URL-safe base64 key', () => {
    expect(Array.from(keyToBytes('AQID'))).toEqual([1, 2, 3]);
    expect(Array.from(keyToBytes('-_8'))).toEqual([251, 255]);
  });
});
