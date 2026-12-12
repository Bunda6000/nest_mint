# ADR-054: A more realistic coin on the start-up screen

**Status:** accepted · supersedes the drawing and rim of ADR-044 (the idea and the hand-over stay)

**Context:** The coin of ADR-044 looked like a generic chip: a flat gold disc, a thin smooth rim of seven stacked discs, a constant upright spin, and a flat stamped mountain. Edge-on, the stacked discs fell apart into separate thin lines.

**Decision:** Still pure CSS 3D and one inline SVG per face, nothing loaded.

- **Faces:** a bevelled outer rim, a beaded ring, an embossed "PENNYPEAK" legend and a star, a recessed field with a bevelled edge, and the mountain engraved (dark line with a light lower edge). A soft sheen is painted over the top-left.
- **Rim:** 36 narrow flat strips stand round the edge, so it is a solid band 8px thick from any angle, including edge-on. Each strip is shaded by its place round the coin (bright on top, dark underneath), has fine reeding across it like the edge of a real coin, and is lit across its depth so it looks rounded.
- **Light:** each face has a glint that sweeps across it as it passes the mirror angle to the light (front shortly before a full turn, back half a turn later), and it darkens as it turns away.
- **Motion:** the coin leans and slowly sways (6 seconds, a multiple of the 2 second turn, so everything stays in step on the page clock) instead of turning on a perfectly upright axis.

**Consequences:** 36 rim elements instead of 7 (they only move with their parent). Only transform and opacity animate, as before. `index.html` and `SpinningCoin` must keep the same 36 strips; the numbers are generated the same way in both. Reduced motion still shows the coin standing still.
