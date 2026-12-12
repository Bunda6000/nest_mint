# Play Console: Data safety form — suggested answers

Based on what the app does today (ADR-038..051, the privacy page). Re-check each line against the live build before submitting; Google holds the developer responsible for accuracy.

## Overview questions

- Does the app collect or share any of the required user data types? **Yes, collects.**
- Is all of the user data collected by your app encrypted in transit? **Yes** (HTTPS only).
- Do you provide a way for users to request that their data is deleted? **Yes**: in-app (Settings → delete account, immediate) and at the web URL below.
- Data is **not shared** with third parties for their own use. Hosting and database providers act as processors for PennyPeak and do not count as "sharing" under Google's definition.

## Data types

| Data type                                                          | Collected                                                   | Shared | Optional | Purpose                            |
| ------------------------------------------------------------------ | ----------------------------------------------------------- | ------ | -------- | ---------------------------------- |
| Email address                                                      | Yes                                                         | No     | No       | Account management                 |
| Name (display name)                                                | Yes                                                         | No     | Yes      | App functionality, personalization |
| User IDs                                                           | Yes                                                         | No     | No       | Account management                 |
| Purchase history / transactions the person types or imports        | Yes                                                         | No     | No       | App functionality                  |
| Other financial info (income, bills, loans, goals, budget plan)    | Yes                                                         | No     | No       | App functionality                  |
| Photos (bill scans)                                                | **No**: read on the device, never uploaded or stored        | —      | —        | —                                  |
| Photos (feedback screenshots)                                      | Yes, only when the person attaches one                      | No     | Yes      | App functionality (support)        |
| Other user-generated content (feedback text)                       | Yes                                                         | No     | Yes      | App functionality (support)        |
| Device or other IDs (push notification address)                    | Yes, only if notifications are turned on                    | No     | Yes      | App functionality (notifications)  |
| App interactions / analytics / crash logs                          | **No** (no analytics SDK today; revisit if Sentry is added) | —      | —        | —                                  |
| Location, contacts, calendar, messages, health, audio, web history | No                                                          | —      | —        | —                                  |

## Other declarations

- Ads: **No ads.**
- Financial features: PennyPeak does not move money, hold funds or connect to bank accounts. It is not a loan or banking app. Answer the "financial features" questions with "none of these" unless that changes.
- Target audience: **18 and over** (not designed for children).
- Government apps: No.
- Account deletion URL: https://TODO-DOMAIN/delete-account
- Content rating questionnaire: no violence, sexual content, gambling or user-to-user chat; expected rating: everyone.
