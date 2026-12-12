# ADR-055: An older, bumped coin

Status: accepted

## Context

The realistic coin (ADR-054) looked new and flawless. The owner asked for it to look slightly older, bumped.

## Decision

- Each face gets a second, separate "wear" picture laid over the face art (`--wear`): a faint overall tint, dirt in the rim and ring grooves, a few rubbed bright spots, six dents per face (dark upper-left wall, bright lower-right wall), and short scratches that mostly run one way. The front and back have different marks.
- The rim shades are no longer a formula. They are 36 written-out numbers with a little randomness, a few darker dirty strips and five bare-metal scrape strips (`--w`), the same in `index.html` and `SpinningCoin.tsx`.
- Old metal is duller: the base gold is a little darker and the glint peaks at 0.6 instead of 0.85.

## Consequences

- Still pure CSS and SVG data URIs, no images to load, and reduced motion is unchanged.
- The wear is subtle on purpose, so the coin still reads as gold at 120 px.
- Changing the look means editing the two lists of numbers together.
