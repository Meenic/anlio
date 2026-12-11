import type { ComponentProps, ReactNode } from "react";
import { useAfter } from "../useAfter";
import { SPINNER_DELAY_MS, Spinner } from "./Spinner";

const VARIANTS = {
  primary: { edge: "bg-sun-edge", front: "bg-sun text-ink" },
  secondary: { edge: "bg-night-edge", front: "bg-night text-white" },
  pop: { edge: "bg-pop-edge", front: "bg-pop text-ink" },
  mint: { edge: "bg-mint-edge", front: "bg-mint text-ink" },
  sky: { edge: "bg-sky-edge", front: "bg-sky text-ink" },
};

export type ButtonVariant = keyof typeof VARIANTS;

type Props = Omit<ComponentProps<"button">, "className" | "aria-pressed" | "aria-busy"> & {
  variant?: ButtonVariant;
  // Stays pushed in, and doesn't fade when disabled.
  pressed?: boolean;
  // Stays pushed in and ignores clicks; the label turns into a spinner after a second.
  busy?: boolean;
};

// A 3D button: the front lifts on hover and sinks when pressed, over a fixed edge
// and a soft shadow. Only transforms move, so the layout stays still.
export function Button({
  variant = "primary",
  pressed,
  busy,
  disabled,
  type = "button",
  children,
  ...props
}: Props) {
  const { edge, front } = VARIANTS[variant];
  return (
    <button
      type={type}
      disabled={busy || disabled}
      aria-pressed={pressed || undefined}
      aria-busy={busy || undefined}
      className="group relative cursor-pointer rounded-2xl outline-offset-4 transition duration-250 select-none tap-highlight-none hover:brightness-110 disabled:pointer-events-none disabled:not-aria-pressed:not-aria-busy:opacity-40"
      {...props}
    >
      <span className="absolute inset-0 translate-y-0.5 rounded-2xl bg-shadow blur-xs transition-transform duration-600 ease-settle group-hover:translate-y-1 group-hover:duration-250 group-hover:ease-spring group-active:translate-y-px group-active:duration-34 group-aria-busy:translate-y-px group-aria-pressed:translate-y-px motion-reduce:transition-none" />
      <span className={`${edge} absolute inset-0 rounded-2xl`} />
      <span
        className={`${front} relative block -translate-y-1 rounded-2xl px-4 py-3 text-lg font-bold transition-transform duration-600 ease-settle group-hover:-translate-y-1.5 group-hover:duration-250 group-hover:ease-spring group-active:-translate-y-0.5 group-active:duration-34 group-aria-busy:-translate-y-0.5 group-aria-pressed:-translate-y-0.5 motion-reduce:transition-none`}
      >
        {busy ? <BusyLabel>{children}</BusyLabel> : children}
      </span>
    </button>
  );
}

// The label stays, invisible, under the spinner.
function BusyLabel({ children }: { children: ReactNode }) {
  const late = useAfter(SPINNER_DELAY_MS);
  if (!late) return children;
  return (
    <>
      <span className="opacity-0">{children}</span>
      <span className="absolute inset-0 flex items-center justify-center">
        <Spinner />
      </span>
    </>
  );
}
