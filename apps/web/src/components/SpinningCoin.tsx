import { useLayoutEffect, useRef } from 'react';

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
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="pp-coin-edge" />
          ))}
          <div className="pp-coin-face front" />
          <div className="pp-coin-face back" />
        </div>
      </div>
    </div>
  );
}
