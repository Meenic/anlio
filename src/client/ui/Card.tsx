import type { ReactNode } from "react";

type Props = { title: string; children: ReactNode };

// The page: a title on the background above one white card, 420 px wide at most.
export function Card({ title, children }: Props) {
  return (
    <div className="mx-auto w-full max-w-105 px-4 pt-[8vh] pb-8">
      <h1 className="mb-6 text-center text-4xl font-bold text-white">{title}</h1>
      <main className="rounded-3xl bg-white p-6">{children}</main>
    </div>
  );
}
