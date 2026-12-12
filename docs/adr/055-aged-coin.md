# ADR-055: An older, cracked coin

Status: accepted

## Context

The realistic coin (ADR-054) looked new and flawless. The owner asked for it to look slightly older and damaged. A first try with dirt looked too dirty, and round dents looked like holes.

## Decision

- Each face gets a separate "wear" picture over the face art (`--wear`): three jagged cracks per face (a dark line with a light lip, some with short branches), five faint scratches, and three short cracks that start at the outer edge and run inwards. The front and back have different marks.
- The ridged rim has six strips with a thin dark crack and a light lip (`--k`).
- The rim shades are 36 written-out numbers with a little randomness (not a formula), the same in `index.html` and `SpinningCoin.tsx`.
- The glint peaks at 0.78 instead of 0.85, a little softer. The gold stays clean: no dirt, no tint.

## Consequences

- Still pure CSS and SVG data URIs, no images to load, and reduced motion is unchanged.
- Changing the look means editing the two lists of rim numbers together.
