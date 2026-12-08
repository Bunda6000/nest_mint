import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { AppShell } from '../../components/AppShell';
import { LoadingStatus } from '../../components/LoadingStatus';
import { DailyQuote } from '../quotes/DailyQuote';
import { setCurrency } from '../../money';
import { useAuth } from './AuthContext';

/**
 * Shows the page to logged-in users and sends everyone else to the login page. Amounts are shown in
 * the user's own currency (ADR-038).
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'loading') {
    return <LoadingStatus />;
  }
  // Remember where the user was, so logging in again (e.g. after the session expired) returns there.
  if (state.status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  setCurrency(state.user.currency);
  // A new key remounts the screens when the currency changes, so every amount is redrawn.
  return (
    <AppShell key={state.user.currency}>
      {children}
      <DailyQuote />
    </AppShell>
  );
}
