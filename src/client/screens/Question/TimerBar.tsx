import { useEffect, useRef } from "react";

// endsAt is on the performance.now() clock; timeLimit is the full time in ms.
type Props = { endsAt: number; timeLimit: number };

// The bar turns red for the last 5 seconds.
const LOW_MS = 5000;

// Shrinks to nothing at endsAt. With reduced motion it moves once a second.
export function TimerBar({ endsAt, timeLimit }: Props) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const stepped = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const draw = () => {
      const left = Math.max(endsAt - performance.now(), 0);
      const shown = stepped ? Math.ceil(left / 1000) * 1000 : left;
      el.style.transform = `scaleX(${shown / timeLimit})`;
      el.toggleAttribute("data-low", left <= LOW_MS);
      if (left > 0) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [endsAt, timeLimit]);

  return (
    <div className="h-3 overflow-hidden rounded-full bg-mist">
      <div ref={bar} className="h-full origin-left bg-night data-low:bg-danger" />
    </div>
  );
}
