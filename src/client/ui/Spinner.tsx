import { SpinnerIcon } from "./icons";

// How long a wait runs before a spinner shows.
export const SPINNER_DELAY_MS = 1_000;

export function Spinner({ size }: { size?: string }) {
  return (
    <span className="inline-flex motion-safe:animate-spin">
      <SpinnerIcon size={size} />
    </span>
  );
}
