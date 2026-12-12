# ADR-049: "Not now" for coach ideas follows the person to every device

**Status:** accepted

**Context:** An idea put aside with "Not now" was remembered only in that browser's storage, so it came back on the phone after being hidden on the laptop.

**Decision:** A small table `idea_dismissals` (user, idea id, time) holds the ideas put aside. `GET/PUT/DELETE /coach/dismissed-ideas` read, add and undo them. The Coach page loads the list, merges in whatever this device had stored (so nothing is lost on first sync), and keeps the local copy as a fallback when the server cannot be reached. At most the latest 200 per person are kept. The daily coach note's "Not now" stays per device on purpose: it only lasts until tomorrow.

**Consequences:** One more table, with row security on and cascade delete with the account. The data export does not include it (it is a display preference, not financial data).
