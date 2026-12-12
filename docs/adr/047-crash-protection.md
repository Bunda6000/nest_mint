# ADR-047: Crash protection (boot check and uptime watch)

Status: accepted, 12 Dec 2026

## Context

On 12 Dec 2026 a release passed every unit test but crashed the API the moment Vercel started it
(a library imported the wrong way). Sign-up failed for everyone until the user reported it.

## Decision

- CI now boots the built API (`scripts/smoke-api.mjs`), waits for `/health`, signs a user up and
  reads one authenticated page. Putting the broken import back makes it fail with the real error.
- A scheduled GitHub workflow (`uptime.yml`, every 30 minutes) calls the live API health check and
  the web app. A failed run emails the repository owner.

## Not done (needs an account)

Error tracking such as Sentry, and a paid uptime service. The workflow is the free stand-in.
