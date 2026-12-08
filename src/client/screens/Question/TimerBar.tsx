import { useEffect, useRef } from "react";
import { QUESTION_TIME_MS } from "../../../shared/protocol";

// endsAt is on the performance.now() clock.
type Props = { endsAt: number };

// Shrinks to nothing at endsAt. With reduced motion it moves once a second.
export function TimerBar({ endsAt }: Props) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const stepped = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const draw = () => {
      const left = Math.max(endsAt - performance.now(), 0);
      const shown = stepped ? Math.ceil(left / 1000) * 1000 : left;
      el.style.transform = `scaleX(${shown / QUESTION_TIME_MS})`;
      if (left > 0) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [endsAt]);

  return (
    <div className="h-3 overflow-hidden rounded-full bg-mist">
      <div ref={bar} className="h-full origin-left bg-night" />
    </div>
  );
}
