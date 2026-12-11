# ADR-043: Four styles to pick in Settings

**Status:** Accepted · **Date:** 2026-12-11

**Context:** PennyPeak had one look, Ink & Gold, in light and dark. Filip wanted the app to feel more distinctive. Four directions were drawn on the welcome, home and add expense screens (Frosted Peak, Minted, Paper Ledger, Peak Blocks), and he asked for all four as themes a person can choose in the app.

**Decision:**

- The theme setting (`pennypeak-theme` on the device) takes four more values beside `light`, `dark` and `system`: `glass` (Frosted Peak), `minted` (Minted), `ledger` (Paper Ledger) and `blocks` (Peak Blocks). Settings shows them under Classic and Styles, each style with a small colour sample.
- A style sets two attributes on `<html>`: `data-theme` (Frosted Peak and Minted are dark, Paper Ledger and Peak Blocks light, so every screen keeps working colours) and `data-look`. The pre-paint script in `index.html` does the same, so there is no flash on start. Each style has its own browser bar colour.
- `src/looks.css` holds the styles. It changes the palette variables, and restyles the surfaces the screens already share: cards (`rounded-2xl bg-white`), fields and small buttons (`rounded-xl bg-white`), primary buttons (`bg-emerald-700`), plus three hooks: `pp-hero` (the big number on Home), `pp-tabbar` (the phone's bottom bar) and `pp-fab` (the round add button). The rules sit outside Tailwind's layers so they win over the utilities. No screen needed its own copy.
- Frosted Peak blurs only cards, the hero and the bottom bar, not fields, to keep older phones fast. It turns solid where `backdrop-filter` is missing or the phone asks for less transparency. Frosted Peak and Peak Blocks float the bottom bar, and the add button moves up with it.
- Paper Ledger uses Fraunces for headings and big figures; the font is loaded with the others.

**Consequences:**

- A new screen that uses the shared card and field classes picks up every style without extra work. A screen with its own surface classes keeps the classic look in a style until it is added to `looks.css`.
- Hover tints on white cards and fields do not show in Frosted Peak, because its see-through surface wins over the utility; on phones there is no hover.
- The mockups are kept in the canvas "PennyPeak look directions".
