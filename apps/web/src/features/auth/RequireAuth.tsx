import type { ExchangeRatesResponse } from '@nestmint/shared';
import { type ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { AppShell } from '../../components/AppShell';
import { LoadingStatus } from '../../components/LoadingStatus';
import { DailyQuote } from '../quotes/DailyQuote';
import { setRates } from '../../rates';
import { useAuth } from './AuthContext';

/**
 * Shows the page to logged-in users and sends everyone else to the login page. Once per login it
 * also loads the user's exchange rates, so every euro amount uses them; if that fails the default
 * rate (61.5) is used and the page still opens.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { state, authedGet } = useAuth();
  const location = useLocation();
  const userId = state.status === 'authenticated' ? state.user.id : null;
  const [ratesFor, setRatesFor] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    authedGet<ExchangeRatesResponse>('/settings/rates')
      .then((result) => setRates(result.rates))
      .catch(() => setRates([]))
      .finally(() => active && setRatesFor(userId));
    return () => {
      active = false;
    };
  }, [authedGet, userId]);

  if (state.status === 'loading' || (userId !== null && ratesFor !== userId)) {
    return <LoadingStatus />;
  }
  // Remember where the user was, so logging in again (e.g. after the session expired) returns there.
  if (state.status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return (
    <AppShell>
      {children}
      <DailyQuote />
    </AppShell>
  );
}
