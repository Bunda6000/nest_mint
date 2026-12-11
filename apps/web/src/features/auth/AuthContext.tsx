import type {
  CurrencyCode,
  LoginInput,
  RegisterInput,
  SessionResponse,
  UserResponse,
} from '@pennypeak/shared';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ApiError, apiGet, apiPost, apiSend } from '../../api/client';
import { announceMutation } from '../../api/mutated';
import { localDay } from '../../format';
import { QUOTE_SEEN_KEY } from '../quotes/DailyQuote';

type AuthState =
  | { status: 'loading' }
  /**
   * `expired`: the user was logged in and the server ended their session (not a normal logout).
   * `deleted`: the user just deleted their account.
   */
  | { status: 'anonymous'; expired?: boolean; deleted?: boolean }
  | { status: 'authenticated'; user: UserResponse; accessToken: string };

interface AuthContextValue {
  state: AuthState;
  login: (input: LoginInput) => Promise<void>;
  /** Creates the account and logs the new user in at once (ADR-042). */
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Ends every session of the user, on all devices, then leaves the app. */
  logoutEverywhere: () => Promise<void>;
  /**
   * Deletes the account and all of its data for good, after checking the password again, then
   * leaves the app. A wrong password rejects with a 403 ApiError and keeps the session.
   */
  deleteAccount: (password: string) => Promise<void>;
  /** Saves the currency amounts are shown in. Nothing is converted. */
  changeCurrency: (currency: CurrencyCode) => Promise<void>;
  /**
   * GET with the access token. If the token has expired (15 minutes), the session is renewed from
   * the refresh cookie and the request is retried once; if that fails the user is logged out.
   */
  authedGet: <T>(path: string) => Promise<T>;
  /** Like authedGet, for changes. The body is sent as JSON; a 204 answer gives back null. */
  authedSend: <T>(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
  ) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

let pendingRefresh: Promise<SessionResponse | null> | null = null;

/**
 * Restores a session from the refresh cookie. Shared between callers: the server rotates the
 * refresh token on every use, so two simultaneous requests (React StrictMode runs effects twice
 * in development) must not both spend the same token.
 */
function restoreSession(): Promise<SessionResponse | null> {
  pendingRefresh ??= apiPost<SessionResponse>('/auth/refresh')
    .catch((error: unknown) => {
      // Only a refusal (no or invalid cookie) means "no session". A dropped connection or a server
      // fault says nothing about the session, so it must not log anyone out.
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) return null;
      throw error;
    })
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

/**
 * What this device remembered about the deleted account: the pinned bottom bar, dismissed savings
 * ideas and the day's quote. Theme and language are about the device, not the account, and stay.
 */
const ACCOUNT_KEYS = [
  'pennypeak-bar',
  'pennypeak.dismissedIdeas',
  'pennypeak.quote.seen',
  'pennypeak.start',
  'pennypeak.addChosen',
];

function forgetAccountOnThisDevice(): void {
  try {
    for (const key of ACCOUNT_KEYS) window.localStorage.removeItem(key);
  } catch {
    // Storage blocked (private mode): there is nothing to forget.
  }
}

function toAuthenticated(session: SessionResponse): AuthState {
  return { status: 'authenticated', user: session.user, accessToken: session.accessToken };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    restoreSession()
      .then(
        (session) =>
          active && setState(session ? toAuthenticated(session) : { status: 'anonymous' }),
      )
      .catch(() => active && setState({ status: 'anonymous' }));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const session = await apiPost<SessionResponse>('/auth/login', input);
    setState(toAuthenticated(session));
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const session = await apiPost<SessionResponse>('/auth/register', input);
    // A new account first sees the get-started steps; the daily quote waits until tomorrow.
    try {
      window.localStorage.setItem(QUOTE_SEEN_KEY, localDay());
    } catch {
      // Storage blocked: the quote may show today, nothing else changes.
    }
    setState(toAuthenticated(session));
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiPost('/auth/logout');
    } finally {
      // Leave the app even if the server could not be reached; the cookie expires on its own.
      setState({ status: 'anonymous' });
    }
  }, []);

  const accessToken = state.status === 'authenticated' ? state.accessToken : undefined;
  // A 401 means the server refused the request before doing anything, so retrying a change once
  // with a renewed token cannot apply it twice.
  const authed = useCallback(
    async <T,>(call: (token: string | undefined) => Promise<T>): Promise<T> => {
      try {
        return await call(accessToken);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        // Offline or server down: this throws, the session is kept and the caller shows the problem.
        const renewed = await restoreSession();
        if (!renewed) {
          setState({ status: 'anonymous', expired: true });
          throw error;
        }
        setState(toAuthenticated(renewed));
        return call(renewed.accessToken);
      }
    },
    [accessToken],
  );

  const authedGet = useCallback(
    <T,>(path: string): Promise<T> => authed((token) => apiGet<T>(path, token)),
    [authed],
  );

  const authedSend = useCallback(
    async <T,>(
      method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
      path: string,
      body?: unknown,
    ): Promise<T> => {
      const result = await authed((token) => apiSend<T>(method, path, body, token));
      announceMutation(method, path);
      return result;
    },
    [authed],
  );

  const logoutEverywhere = useCallback(async () => {
    await authedSend<null>('POST', '/me/logout-all');
    setState({ status: 'anonymous' });
  }, [authedSend]);

  const deleteAccount = useCallback(
    async (password: string) => {
      await authedSend<null>('DELETE', '/me', { password });
      forgetAccountOnThisDevice();
      setState({ status: 'anonymous', deleted: true });
    },
    [authedSend],
  );

  const changeCurrency = useCallback(
    async (currency: CurrencyCode) => {
      const user = await authedSend<UserResponse>('PUT', '/me/currency', { currency });
      setState((current) => (current.status === 'authenticated' ? { ...current, user } : current));
    },
    [authedSend],
  );

  const value = useMemo(
    () => ({
      state,
      login,
      register,
      logout,
      logoutEverywhere,
      deleteAccount,
      changeCurrency,
      authedGet,
      authedSend,
    }),
    [
      state,
      login,
      register,
      logout,
      logoutEverywhere,
      deleteAccount,
      changeCurrency,
      authedGet,
      authedSend,
    ],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
