import type { ReactNode } from "react";

type Props = { title: string; children: ReactNode };

// The page: a title on the background above one white card, 420 px wide at most,
// and the question credit below it.
export function Card({ title, children }: Props) {
  return (
    <div className="mx-auto w-full max-w-105 px-4 pt-[8vh] pb-8">
      <h1 className="mb-6 text-center text-4xl font-bold text-white">{title}</h1>
      <main className="rounded-3xl bg-white p-6">{children}</main>
      <footer className="mt-6 text-center text-xs text-mist">
        Questions from{" "}
        <a className="underline" href="https://opentdb.com/" target="_blank" rel="noreferrer">
          Open Trivia DB
        </a>
        , changed, under{" "}
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 4.0
        </a>
      </footer>
    </div>
  );
}
