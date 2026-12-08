/** The address the app is served from since the rename to PennyPeak. */
const PRODUCTION_WEB_ORIGIN = 'https://pennypeak.vercel.app';

/**
 * WEB_ORIGIN may list several comma-separated origins (e.g. two web domains). In production the
 * PennyPeak address is always allowed, first, even if WEB_ORIGIN still lists only the old one:
 * a missing origin makes every login renewal fail with 403 and logs users out on every visit.
 */
export function allowedOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const listed = (env.WEB_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (env.NODE_ENV !== 'production') return listed;
  return [PRODUCTION_WEB_ORIGIN, ...listed.filter((origin) => origin !== PRODUCTION_WEB_ORIGIN)];
}
