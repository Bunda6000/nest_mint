# ADR-042: A simpler first run

**Status:** Accepted · **Date:** 2026-12-11

**Context:** A new person met a bare login page, signed up, then had to log in again, then landed on a home screen full of zeros, empty charts and comparisons, a get-started card that vanished after the first entry, and a green button that asked for the camera on the first tap. The currency was only in Settings, so many people kept USD.

**Decision:**

- `POST /auth/register` starts a session, exactly as login does: it answers `{ accessToken, expiresIn, user }` (201) and sets the refresh cookie. The web app goes straight to the home screen. The daily quote waits until the next day, so the first screen is not covered.
- Sign-up takes an optional `currency` (one of `CURRENCY_CODES`); without it the account keeps the default. The form asks for it, guessed from the phone: the region of the first device language decides (euro countries EUR, MK MKD, GB GBP, US USD and a few more), then the language alone (mk MKD, de and fr EUR), else USD. The person can change it there and later in Settings.
- With nothing saved, the app language is the first device language PennyPeak speaks, else English.
- A visitor at `/` without a session sees `/welcome`: logo, name, one line, three points, Create account and I already have an account. Deep links still go to `/login` and return to the page asked for. Login and sign-up show the logo and the language switch; the delete-account link is left off pages for people who are not logged in.
- The get-started card has three steps (income, first expense, goal), each ticked when the API shows it done. It stays until all three are done (`pennypeak.start` = `done`) or the person hides it (`hidden`). In the current month, while this month and last month are both empty, the home screen leaves out the numbers, comparisons, balance check-in, tabs, health panel and charts. Bills stay.
- The first tap on the green button opens a small menu: Scan a bill or Type an expense. The choice is remembered on the device (`pennypeak.addChosen`); after that the button opens the camera as before.

**Consequences:**

- Older web clients that expect `{ user }` from sign-up no longer match the API; the web app and the API deploy together, so no one keeps an old client for long.
- The two device keys are removed at logout and account deletion with the other account keys.
- Someone who comes back after two empty months sees the same quiet home screen as a new person until they add something.
