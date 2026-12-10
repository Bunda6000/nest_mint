# ADR-040: Account deletion and the privacy policy

Status: accepted

## Decision

- `DELETE /me` deletes the signed-in user. The body is `{ password }` (shared `deleteAccountSchema`), so a borrowed, unlocked phone cannot delete an account in one tap. A wrong password answers 403 `INVALID_CREDENTIALS` (not 401, so the app does not log the user out) and counts toward the same rate limiter as login (10 tries per 15 minutes, per IP and user).
- The user row is removed with `deleteMany`; every user-owned table cascades on `users.id`, so all their data goes with it in one statement. `account-deletion.e2e.spec.ts` checks that every table with a `user_id` column is empty for that user afterwards and that another user's data is untouched. A new table with `user_id` and no cascade fails that test.
- The answer is 204 and clears the refresh cookie. The web app then forgets the account's device settings (`pennypeak-bar`, `pennypeak.dismissedIdeas`, `pennypeak.quote.seen`) and shows a confirmation on the login page. Theme and language stay, because they belong to the device.
- No schema change and no migration.
- Public pages (no sign-in needed): `/privacy` (privacy policy) and `/delete-account` (how to delete, with the button when signed in and an email fallback). Both are linked from Settings, login and sign-up. Google Play asks for both URLs.
- Facts only the owner knows (legal name, country, developer name, contact email) live in `apps/web/src/features/legal/policy.ts`.

## Consequences

**Owner action:** fill in `policy.ts` before publishing, and check the policy text still matches the app whenever a new data source or service is added.
