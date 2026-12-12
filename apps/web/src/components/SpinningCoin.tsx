import { type CSSProperties, useLayoutEffect, useRef } from 'react';

/**
 * The rim is 36 narrow strips round the coin. Each is shaded by where it sits (lit from above, so
 * bright on top and dark underneath, then roughed up by hand so the coin looks old); the same
 * numbers are written out in index.html.
 */
const RIM = [
  { angle: 0, shade: '0.00', wear: '0', crack: '0' },
  { angle: 10, shade: '0.00', wear: '0', crack: '0' },
  { angle: 20, shade: '0.06', wear: '0', crack: '0' },
  { angle: 30, shade: '0.01', wear: '0', crack: '0' },
  { angle: 40, shade: '0.10', wear: '0', crack: '0' },
  { angle: 50, shade: '0.09', wear: '0', crack: '0.95' },
  { angle: 60, shade: '0.21', wear: '0', crack: '0' },
  { angle: 70, shade: '0.24', wear: '0', crack: '0' },
  { angle: 80, shade: '0.31', wear: '0', crack: '0' },
  { angle: 90, shade: '0.31', wear: '0', crack: '0.9' },
  { angle: 100, shade: '0.37', wear: '0', crack: '0' },
  { angle: 110, shade: '0.39', wear: '0', crack: '0' },
  { angle: 120, shade: '0.42', wear: '0', crack: '0' },
  { angle: 130, shade: '0.47', wear: '0', crack: '0' },
  { angle: 140, shade: '0.46', wear: '0', crack: '0' },
  { angle: 150, shade: '0.49', wear: '0', crack: '1' },
  { angle: 160, shade: '0.53', wear: '0', crack: '0' },
  { angle: 170, shade: '0.51', wear: '0', crack: '0' },
  { angle: 180, shade: '0.49', wear: '0', crack: '0' },
  { angle: 190, shade: '0.54', wear: '0', crack: '0' },
  { angle: 200, shade: '0.46', wear: '0', crack: '0.95' },
  { angle: 210, shade: '0.42', wear: '0', crack: '0' },
  { angle: 220, shade: '0.40', wear: '0', crack: '0' },
  { angle: 230, shade: '0.34', wear: '0', crack: '0' },
  { angle: 240, shade: '0.30', wear: '0', crack: '0' },
  { angle: 250, shade: '0.26', wear: '0', crack: '0' },
  { angle: 260, shade: '0.28', wear: '0', crack: '0.95' },
  { angle: 270, shade: '0.18', wear: '0', crack: '0' },
  { angle: 280, shade: '0.14', wear: '0', crack: '0' },
  { angle: 290, shade: '0.12', wear: '0', crack: '0' },
  { angle: 300, shade: '0.11', wear: '0', crack: '0' },
  { angle: 310, shade: '0.03', wear: '0', crack: '0' },
  { angle: 320, shade: '0.00', wear: '0', crack: '0.95' },
  { angle: 330, shade: '0.06', wear: '0', crack: '0' },
  { angle: 340, shade: '0.00', wear: '0', crack: '0' },
  { angle: 350, shade: '0.00', wear: '0', crack: '0' },
];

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
          {RIM.map(({ angle, shade, wear, crack }) => (
            <div
              key={angle}
              className="pp-coin-edge"
              style={
                { '--a': `${angle}deg`, '--d': shade, '--w': wear, '--k': crack } as CSSProperties
              }
            />
          ))}
          <div className="pp-coin-face front" />
          <div className="pp-coin-face back" />
        </div>
      </div>
    </div>
  );
}
