import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"button">, "className"> & {
  variant?: "primary" | "secondary";
};

const VARIANTS = {
  primary: "bg-sun text-ink",
  secondary: "bg-night text-white",
};

// A chunky button that sinks onto its bottom edge when pressed.
// The edge is a shadow and the press a transform, so the layout never moves.
export function Button({ variant = "primary", type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={`${VARIANTS[variant]} cursor-pointer rounded-2xl px-4 py-3 text-lg font-bold shadow-press enabled:active:translate-y-1 enabled:active:shadow-none disabled:cursor-default disabled:opacity-40`}
      {...props}
    />
  );
}
