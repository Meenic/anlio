import type { ReactNode } from "react";
import { MuteButton } from "./MuteButton";

type Props = {
  title: string;
  // Below md, above the title.
  strip?: ReactNode;
  // From md, beside the card.
  sidebar?: ReactNode;
  children: ReactNode;
};

// The page: a title on the background above one white card, 420 px wide at most,
// and the question credit below it.
export function Card({ title, strip, sidebar, children }: Props) {
  return (
    <div
      className={`${strip ? "max-md:pt-4" : ""} px-4 pt-[8vh] pb-8 md:flex md:justify-center md:gap-6`}
    >
      <div className="mx-auto w-full max-w-97 md:mx-0">
        {strip && <div className="mb-3 md:hidden">{strip}</div>}
        {/* The title stays clear of the mute button, and is centred from md. */}
        <div className="relative mb-6">
          <h1 className="pr-12 text-center text-4xl font-bold text-white md:pl-12">{title}</h1>
          <div className="absolute -top-0.5 right-0">
            <MuteButton />
          </div>
        </div>
        {/* Each screen mounts its own Card, so the contents fade in on every screen change. */}
        <main className="rounded-3xl bg-white p-6">
          <div className="motion-safe:animate-enter">{children}</div>
        </main>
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
      {/* mt-16 lines it up with the card. */}
      {sidebar && (
        <aside className="hidden w-72 shrink-0 self-start rounded-3xl bg-white p-4 md:mt-16 md:block">
          {sidebar}
        </aside>
      )}
    </div>
  );
}
