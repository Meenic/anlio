# Decisions

Each decision has a number and a date. New decisions go at the end. To change one, add a dated note under it, or add a new decision that says which one it supersedes.

## D1. Run everything on the Cloudflare Workers Free plan

2026-12-08

Anlio must cost nothing to run. One Worker serves the client and the game server. Each room is a SQLite-backed Durable Object, which is the only kind the Free plan allows. Questions ship as a JSON file inside the Worker. Players pick a nickname instead of signing up. When a free limit runs out, requests fail until the daily reset at 00:00 UTC.

## D2. The server runs the game

2026-12-08

The Room Durable Object owns the timer, the current question, the answers and the scores. Clients only send intents (join, start, answer). The server scores with its own clock and ignores client timestamps. The correct answer reaches clients only in the reveal message. A modified client can't see the answer early or claim a faster time.

## D3. Declare the Room Durable Object with `exports`

2026-12-08

`wrangler.jsonc` declares the class under `exports` with `"storage": "sqlite"`, not the older `migrations` array. Cloudflare's docs call `exports` the replacement for new Workers, and a Worker can use only one of the two. PartyServer's README still shows `migrations`; both work.

## D4. Worker code runs only for room traffic

2026-12-08

`run_worker_first: ["/parties/*"]` sends room connections to the Worker. Every other path is a static file, and unknown paths get `index.html`, so links like `/ABCD` open the app. Static file requests are free and unlimited, so page loads don't use the daily request budget.

## D5. Rooms accept WebSockets only

2026-12-08

The Worker answers plain HTTP requests to `/parties/*` with 404 and rejects room codes that aren't 4 to 6 letters with 400. Both happen before a Durable Object wakes up, so stray requests cost one Worker request and nothing more.

## D6. Player state lives on the WebSocket

2026-12-08

Each player's nickname and join time are stored on their connection (`connection.setState`), which survives hibernation. The earliest-joined player who is still connected is the host, so the host role moves on by itself when the host leaves.

## D7. Nicknames are remembered in the browser

2026-12-08

localStorage keeps the last nickname to prefill the form in new tabs. sessionStorage keeps the nickname of the current tab, so a reload rejoins the room as the same name. Two tabs in one browser can still play as different people.

## D8. `wrangler dev` builds the client

2026-12-08

`pnpm dev` runs `wrangler dev --live-reload`. Wrangler's `build` setting runs `vite build` on start and again when anything in `src/` changes, then reloads the Worker and the page. `watch_dir` must cover `src/server` too: with only the client folders, server edits never reach the running dev server. This keeps one dev server and one config. The Cloudflare Vite plugin would add hot module reload, at the cost of a plugin and a generated deploy config.

## D9. TypeScript setup

2026-12-08

TypeScript 7 in strict mode. The client, the Worker and `vite.config.ts` each have their own tsconfig, because the browser and the Workers runtime have different globals. `wrangler types` generates `worker-configuration.d.ts` from `wrangler.jsonc`. It isn't committed: `postinstall` and `pnpm typecheck` regenerate it.

## D10. pnpm keeps its supply-chain defaults

2026-12-08

pnpm installs only package versions that are at least one day old (`minimumReleaseAge`). When the newest version is too fresh, use the previous one instead of adding an exception. Only `esbuild` and `workerd` may run install scripts (`allowBuilds` in `pnpm-workspace.yaml`).

## D11. LF line endings

2026-12-08

`.gitattributes` sets `* text=auto eol=lf`. Git for Windows defaults to `core.autocrlf=true`, which would otherwise check files out with CRLF.

## D12. oxlint and oxfmt

2026-12-08

oxlint with create-vite's React rules, and oxfmt with its defaults (100 columns). They come from the same Oxc project Vite 8 is built on. `.vscode/` recommends the Oxc extension and formats on save.

## D13. Tailwind CSS, without a component library

2026-12-08

The UI is a handful of screens with buttons, lists and a timer, and it should look custom and playful. Tailwind CSS 4 through `@tailwindcss/vite`, with design tokens in `@theme`. oxfmt's `sortTailwindcss` sorts classes. Set up at the start of milestone 2.

## D14. Commit straight to main

2026-12-08

The owner approves each commit, then it goes straight to `main`. Local branches are only for throwaway experiments. Commit messages follow Conventional Commits. CI will run on every push to `main` as a check, not a gate. Switching to pull requests with required CI is a roadmap item for when someone else contributes or deploys run from `main`.

2026-12-08: CI now runs on every push to `main` ([D18](#d18-node-26-and-pnpmsetup-in-ci)). It still reports only.

## D15. Tests for pure logic first

2026-12-08

Milestone 2 adds Vitest for pure logic: scoring, message validation and nickname cleaning. Tests that run the Room Durable Object come later, when something breaks that unit tests can't catch.

## D16. The owner deploys

2026-12-08

`pnpm deploy` updates the live site friends play on, so only the owner runs it.

## D17. Docs live in `docs/`

2026-12-08

`README.md` is the front page and `AGENTS.md` holds agent rules. Everything else lives in `docs/`: DEVELOPMENT (the project as built), ROADMAP (what comes next), ARCHITECTURE (the target design) and this file.

## D18. Node 26 and `pnpm/setup` in CI

2026-12-08

Node 26 is the Active LTS line until 2027-10-20 and gets fixes until 2029-04-30. Wrangler needs 22.12 or newer. `package.json` asks for `^26.0.0` in `devEngines.runtime` with `onFail: "warn"`, so a different local Node gets a warning, not a download. `"download"` would make pnpm fetch Node and lock its exact version; it stays an option if versions ever drift.

CI uses `pnpm/setup`, the action pnpm's CI guide shows. One step installs pnpm from `packageManager`, Node from `devEngines.runtime`, and the dependencies, so neither version is repeated in the workflow. `pnpm/action-setup` with `actions/setup-node` also works, as two steps.
