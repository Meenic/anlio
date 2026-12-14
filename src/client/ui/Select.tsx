import type { ComponentProps } from "react";
import { ChevronDownIcon } from "./icons";

type SelectProps = Omit<ComponentProps<"select">, "className"> & { label: string };

// A labelled select, styled like Field.
export function Select({ label, ...props }: SelectProps) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-muted">
      {label}
      <span className="grid">
        <select
          className="col-start-1 row-start-1 cursor-pointer appearance-none rounded-2xl border-2 border-transparent bg-mist py-3 pr-12 pl-4 text-lg font-medium text-ink outline-none focus:border-sky"
          {...props}
        />
        <span className="pointer-events-none col-start-1 row-start-1 mr-4 self-center justify-self-end">
          <ChevronDownIcon size="size-5" />
        </span>
      </span>
    </label>
  );
}
