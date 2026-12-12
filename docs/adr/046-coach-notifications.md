# ADR-046: Coach notifications as phone notifications (Web Push)

**Status:** Accepted · **Date:** 2026-12-12

**Context:** The coach note (ADR-045) only shows when someone opens the app. Filip wanted it as a phone notification without waiting for the Play Store release. PennyPeak is an installable web app with a service worker (ADR-041), so the browser's Web Push can deliver it: Android Chrome shows it for the installed app or the open site, with no Play listing and no email provider.

**Decision:**

- **Opt-in per device.** Settings → "Coach notifications" turns it on (the phone asks for permission), turns it off, and sends a test. Off by default. The section is hidden while the server has no VAPID keys, and explains itself in browsers without push.
- **Storage.** `push_subscriptions` (user, unique endpoint, browser keys, app language on that device), row-level security on, deleted with the account. A device that is subscribed by another account moves to the latest one.
- **Sending.** `web-push` with VAPID keys from `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (a `mailto:`). Without them nothing is sent. A 404/410 from the push service removes the device.
- **Daily job.** `GET /api/v1/jobs/coach-notes` (same `CRON_SECRET` as the monthly job), scheduled at 07:00 UTC. For each person with a device it takes the coach note and sends one notification per device, but only when spending is clearly under or over pace; on track sends nothing. At most one a day. One person's failure does not stop the rest.
- **Words.** Written on the server in the device's language (en, mk, de, fr) and the person's currency, from the note's numbers, matching the Home strip. Tapping opens `/coach`.
- **Service worker.** `sw.js` gains `push` and `notificationclick` handlers only; it still stores nothing but the offline page.

**Consequences:**

- iPhones need the app on the home screen (iOS 16.4+); delivery is best effort and can be delayed by the phone.
- Needs environment settings on the API project: the VAPID keys, and `CRON_SECRET` (also still needed by the monthly job).
- When the Play Store wrapper exists, notifications should keep working through Chrome; to be verified on a real phone then.
