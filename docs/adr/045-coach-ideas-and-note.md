# ADR-045: Income-scaled coach ideas and the proactive coach note

**Status:** Accepted · **Date:** 2026-12-12

**Context:** The savings ideas used fixed amounts as their bars (a category had to cost 3,000 a month to be trimmed, 1,000 to count as rising, 2,000 to count as unusual) and those numbers meant a very different thing in dollars, euros and denars, so most users outside MKD saw almost no ideas. The Coach page also only reacted: it showed ideas when the person opened it. Filip drew both fixes on the design canvas "PennyPeak: smarter ideas and proactive coach" and confirmed them.

**Decision:**

- **Bars as a share of income.** `savingsIdeas` takes `monthlyIncomeMinor`. A category is trimmed at ≥ 2.5 % of monthly income, called rising at ≥ 1 % more than before, unusual at ≥ 1.5 % above its norm (Balanced). The income is the average of the last six months of recorded income. With no income recorded the bars use recent monthly spending × 1.6 (income taken as spending ÷ 0.625), and the idea says so ("…of your income, estimated from your spending"). Every idea now explains why it cleared its bar ("Raised because $95 is above $48, 1.5 % of your income.").
- **Three levels, not raw percentages.** Fewer ideas (4 / 1.5 / 2.5 %), Balanced (the default, 2.5 / 1 / 1.5 %), More ideas (1.5 / 0.6 / 1 %). They are stored per user in `coach_settings` (`idea_level`, checked in the database). No row means Balanced. The API reports how many ideas each level would show right now (`counts`) and where trimming starts at each level (`trimStartMinor`), so the choice is made with the effect in view.
- **Never suggest cuts in…** `idea_exclusions` lists categories (composite key user + category, so another user's category can never be listed) that no idea may mention, including the "biggest category" idea. Both tables have row-level security enabled.
- **Settings.** `GET/PUT /insights/settings`. The web shows them in Settings → "Coach ideas" and links to them from the Coach page ("Tune ideas · Balanced"). Changes save as the person taps; ideas dismissed with "Not now" stay dismissed.
- **The coach note.** `GET /coach/note` returns numbers only (the screens write the words, in the person's language and currency). `coachNote` in the finance engine compares spending with the plan so far: expected = planned × share of month gone; projected = spent ÷ share; status under / on track (within 5 % of the plan) / over. It stays quiet without a plan or in the first 5 days. When under pace, whole units of the projected leftover go to the highest-priority open goal, with months-to-finish before and after (`remaining ÷ pace`, `remaining ÷ (pace + amount)`, rounded up) and the new finish month.
- **Where it shows.** A card at the top of the Coach page (with "Put $X aside", which adds a goal contribution dated today, and "Not now") and a one-line strip under the Home hero. "Not now" hides the note for the rest of the day, on this device only.

**Consequences:**

- Amounts that used to be absolute now move with income: someone who earns more is shown larger trims first. Someone with no income recorded gets the spending-based stand-in until income is added.
- The note uses the server's UTC date for "day of month"; near midnight it can be a day off against the phone. Accepted for now; it only shifts the pace by about 3 %.
- Push or email delivery of the note is not part of this change (reminders are NM-48).
