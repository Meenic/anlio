import { type ReactNode, useEffect, useRef } from "react";

// endsAt is on the performance.now() clock; timeLimit is the full time in ms.
type Props = { endsAt: number; timeLimit: number; secondsUnit?: ReactNode };

// The bar turns red for the last 5 seconds.
const LOW_MS = 5000;

// Shrinks to nothing at endsAt. With reduced motion it moves once a second.
export function TimerBar({ endsAt, timeLimit, secondsUnit }: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const seconds = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const stepped = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const draw = () => {
      const left = Math.max(endsAt - performance.now(), 0);
      if (seconds.current) {
        const label = String(Math.ceil(left / 1000));
        if (seconds.current.textContent !== label) seconds.current.textContent = label;
      }
      const shown = stepped ? Math.ceil(left / 1000) * 1000 : left;
      el.style.transform = `scaleX(${shown / timeLimit})`;
      el.toggleAttribute("data-low", left <= LOW_MS);
      if (left > 0) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [endsAt, timeLimit]);

  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-mist">
        <div ref={bar} className="h-full origin-left bg-night data-low:bg-danger" />
      </div>
      {secondsUnit && (
        <span role="timer" className="font-semibold tabular-nums">
          <span ref={seconds} /> {secondsUnit}
        </span>
      )}
    </div>
  );
}
