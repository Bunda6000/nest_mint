import { type CSSProperties, useLayoutEffect, useRef } from 'react';

/**
 * The rim is 36 narrow strips round the coin. Each is shaded by where it sits (lit from above, so
 * bright on top and dark underneath); the same numbers are written out in index.html.
 */
const RIM = Array.from({ length: 36 }, (_, i) => {
  const angle = i * 10;
  const radians = (angle * Math.PI) / 180;
  const shade = Math.max(
    0,
    Math.min(0.6, 0.25 * (1 - Math.cos(radians)) + 0.07 * Math.sin(radians)),
  );
  return { angle, shade: shade.toFixed(2) };
});

/**
 * The Minted penny turning in 3D, the coin of the start-up screen (ADR-044). Its look and motion
 * are the pp-coin rules in index.html, which the start-up screen there uses before this code loads.
 *
 * Every coin's turn is set on the page clock, so when this coin takes over from the one in
 * index.html it carries on from the same angle instead of jumping back to the start.
 */
export function SpinningCoin() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const coin = ref.current;
    if (!coin || typeof coin.getAnimations !== 'function') return;
    try {
      for (const animation of coin.getAnimations({ subtree: true })) animation.startTime = 0;
    } catch {
      // Older browsers: the coin just starts its turn from the front.
    }
  }, []);
  return (
    <div ref={ref} className="pp-coin" aria-hidden="true" data-testid="spinning-coin">
      <div className="pp-coin-shadow" />
      <div className="pp-coin-tilt">
        <div className="pp-coin-spin">
          {RIM.map(({ angle, shade }) => (
            <div
              key={angle}
              className="pp-coin-edge"
              style={{ '--a': `${angle}deg`, '--d': shade } as CSSProperties}
            />
          ))}
          <div className="pp-coin-face front" />
          <div className="pp-coin-face back" />
        </div>
      </div>
    </div>
  );
}
