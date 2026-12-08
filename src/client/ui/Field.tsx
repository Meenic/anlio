import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "className"> & { label: string };

// A labelled text input.
export function Field({ label, ...props }: Props) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-muted">
      {label}
      <input
        className="rounded-2xl border-2 border-transparent bg-mist px-4 py-3 text-lg font-medium text-ink outline-none placeholder:text-muted-faint focus:border-sky"
        {...props}
      />
    </label>
  );
}
