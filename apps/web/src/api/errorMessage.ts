import type { MessageKey } from '../i18n/messages';
import { ApiError } from './client';

/**
 * The message key that best explains a failed request to the user: no connection, timeout,
 * permission denied, too many requests or a server fault. Anything else (a validation message
 * from the API, say) is `null`, and the caller shows the API's own message or its fallback.
 */
export function errorKey(error: unknown): MessageKey | null {
  if (!(error instanceof ApiError)) return null;
  if (error.code === 'TIMEOUT') return 'error.timeout';
  if (error.status === 0) return 'error.network';
  if (error.status === 403) return 'error.forbidden';
  if (error.status === 429) return 'error.rateLimited';
  if (error.status >= 500) return 'error.server';
  return null;
}

/** The text to show for a failed request: a translated explanation, else the API's message. */
export function errorText(
  error: unknown,
  t: (key: MessageKey) => string,
  fallback: MessageKey,
): string {
  const key = errorKey(error);
  if (key) return t(key);
  return error instanceof ApiError ? error.message : t(fallback);
}
