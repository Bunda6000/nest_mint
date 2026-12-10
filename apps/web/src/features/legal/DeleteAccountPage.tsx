import { Link } from 'react-router';
import { useT } from '../../i18n/translate';
import { useAuth } from '../auth/AuthContext';
import { DeleteAccount } from '../settings/DeleteAccount';
import { H2, LegalPage, List } from './LegalPage';
import { POLICY } from './policy';

/**
 * The public page Google Play links to for deleting an account: it works without the Android app.
 * Logged in, the delete button is right here; logged out, it says how to log in or ask by email.
 */
export function DeleteAccountPage() {
  const { state } = useAuth();
  const { t } = useT();
  const mail = (
    <a
      href={`mailto:${POLICY.contactEmail}?subject=${encodeURIComponent('Delete my PennyPeak account')}`}
      className="text-emerald-700 underline"
    >
      {POLICY.contactEmail}
    </a>
  );

  return (
    <LegalPage title="Delete your PennyPeak account">
      <p>
        PennyPeak is published on Google Play by {POLICY.developerName}. You can delete your
        PennyPeak account and all of its data here, without the app.
      </p>

      {state.status === 'anonymous' && state.deleted ? (
        <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
          {t('del.done')}
        </p>
      ) : state.status === 'authenticated' ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-600">
            Logged in as <strong>{state.user.email}</strong>
          </p>
          <DeleteAccount />
        </div>
      ) : (
        <>
          <H2>How to delete your account</H2>
          <List>
            <li>
              <Link
                to="/login"
                state={{ from: '/delete-account' }}
                className="text-emerald-700 underline"
              >
                Log in
              </Link>{' '}
              with your email and password. You come straight back to this page.
            </li>
            <li>
              Choose <strong>Delete my account</strong>, enter your password again and confirm.
            </li>
          </List>
          <p>
            In the app, the same option is under <strong>Settings → Delete account</strong>.
          </p>
          <p>
            Cannot log in? Write to {mail} from the email address of your account and ask us to
            delete it. We will confirm the request and delete the account within 30 days.
          </p>
        </>
      )}

      <H2>What is deleted</H2>
      <p>
        Your login and profile, and every expense, income, bill, loan, installment plan, balance
        check-in, savings goal, category, bill email and shop suggestion you saved. Deleting is
        immediate and cannot be undone. Copies may remain for a limited time in our providers&rsquo;
        automatic backups and short-term logs until they expire. Nothing is kept for any other
        purpose.
      </p>
      <p>
        More in our{' '}
        <Link to="/privacy#delete" className="text-emerald-700 underline">
          privacy policy
        </Link>
        .
      </p>
    </LegalPage>
  );
}
