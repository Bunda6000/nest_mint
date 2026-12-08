import { type ReactNode, useRef, useState } from 'react';

const REVEAL = 96;
const SNAP_AT = 40;
const FULL_AT = 170;
const START_AT = 10;

interface SwipeRowProps {
  /** Label for the revealed action, e.g. "Archive". */
  actionLabel: string;
  actionName: string;
  disabled?: boolean;
  onAction: () => void;
  className?: string;
  children: ReactNode;
}

/**
 * A row that slides left to show one action. A short swipe opens it (tap the tile to confirm),
 * a long swipe runs the action at once. Anything that also works with buttons stays available,
 * so this is a shortcut and never the only way.
 */
export function SwipeRow({
  actionLabel,
  actionName,
  disabled,
  onAction,
  className = '',
  children,
}: SwipeRowProps) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; from: number } | null>(null);
  const moved = useRef(false);

  function onPointerDown(event: React.PointerEvent) {
    if (disabled || event.pointerType === 'mouse') return;
    start.current = { x: event.clientX, y: event.clientY, from: offset };
    moved.current = false;
  }

  function onPointerMove(event: React.PointerEvent) {
    const s = start.current;
    if (!s) return;
    const dx = event.clientX - s.x;
    const dy = event.clientY - s.y;
    if (!moved.current) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > START_AT) {
        start.current = null; // a scroll, not a swipe
        return;
      }
      if (Math.abs(dx) < START_AT) return;
      moved.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setOffset(Math.max(-FULL_AT - 30, Math.min(0, s.from + dx)));
  }

  function onPointerUp() {
    const wasSwipe = moved.current;
    start.current = null;
    moved.current = false;
    setDragging(false);
    if (!wasSwipe) return;
    if (offset <= -FULL_AT) {
      setOffset(0);
      onAction();
    } else {
      setOffset(offset <= -SNAP_AT ? -REVEAL : 0);
    }
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {offset !== 0 && (
        <button
          type="button"
          disabled={disabled}
          aria-label={actionName}
          onClick={() => {
            setOffset(0);
            onAction();
          }}
          className="absolute inset-y-0 right-0 flex w-24 flex-col items-center justify-center gap-0.5 bg-gray-900 text-xs font-semibold text-gray-50"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="4" rx="1" />
            <path d="M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8" />
            <path d="M10 12h4" />
          </svg>
          {actionLabel}
        </button>
      )}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging ? 'none' : 'transform 160ms ease-out',
          touchAction: 'pan-y',
        }}
        className="bg-white px-4 py-2.5"
      >
        {children}
      </div>
    </div>
  );
}
