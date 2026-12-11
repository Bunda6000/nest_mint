# UX states (web)

| State                    | Where it lives                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Loading, slow (6 s hint) | `LoadingStatus`; per-page `status: 'loading'`                                                                       |
| Load error + retry       | per-page; text via `LoadErrorText` (says "no connection" when offline)                                              |
| Empty                    | per-page (`*.empty` texts)                                                                                          |
| Offline                  | `OfflineBanner` in `AppShell`                                                                                       |
| Slow / hung network      | `api/client.ts`: 20 s timeout (90 s uploads) -> `ApiError` code `TIMEOUT`                                           |
| Failed save              | `errorText` / `errorKey` (`api/errorMessage.ts`): network, timeout, 403, 429, 5xx; API validation text otherwise    |
| Permission denied (403)  | `error.forbidden` message                                                                                           |
| Session expired          | `AuthContext` -> anonymous `expired`; login shows notice and returns to the page; a network drop never logs out     |
| Crash / unknown URL      | `RouteError`, `NotFoundPage` in `routes.tsx`                                                                        |
| Form validation          | shared zod schemas, field errors in `TextField`                                                                     |
| Success                  | `Toaster` (Saved / Deleted / Marked as paid) via `announceMutation`; own messages on add-expense, imports, register |

Not present: search (no screen has it yet).
