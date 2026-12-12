# ADR-051: The coach note is written for the person's own day

**Status:** accepted

**Context:** The note counted days and months by the server's UTC date, so a phone far from UTC could see yesterday's or tomorrow's numbers around midnight.

**Decision:** The web app sends its local date (`GET /coach/note?today=YYYY-MM-DD`); the server uses it only when it is within about a day and a half of its own clock, otherwise it ignores it. A push subscription now stores the device's time zone (`push_subscriptions.time_zone`, default UTC); the daily job works out each device's local day and builds the note once per distinct day.

**Consequences:** One new column. The job still runs once a day at 07:00 UTC, so people far from Europe get the note at a different local hour; sending at a local morning hour would need a more frequent job and is left for later.
