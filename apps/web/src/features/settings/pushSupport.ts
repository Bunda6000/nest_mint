/** True when this browser can show notifications from a server (service worker, push, notifications). */
export function pushSupported(
  env: { serviceWorker?: unknown; PushManager?: unknown; Notification?: unknown } = {
    serviceWorker: typeof navigator === 'undefined' ? undefined : navigator.serviceWorker,
    PushManager: typeof window === 'undefined' ? undefined : window.PushManager,
    Notification: typeof window === 'undefined' ? undefined : window.Notification,
  },
): boolean {
  return Boolean(env.serviceWorker && env.PushManager && env.Notification);
}

/** The server's VAPID key (URL-safe base64) as the bytes the browser wants. */
export function keyToBytes(key: string): Uint8Array<ArrayBuffer> {
  const padded = key + '='.repeat((4 - (key.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
