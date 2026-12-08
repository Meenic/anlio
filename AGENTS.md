# Anlio

A free, browser-based multiplayer trivia game to play with friends, in the spirit of bloob.io's trivia.
Players open a link, type a nickname, and play timed rounds against each other in real time.

## Constraints

- Hobby project. It must stay **completely free** to run: Cloudflare Workers Free plan only, no paid services.
- No accounts and no external database. Players use nicknames only.
- Small scale: a few rooms at a time, roughly 2 to 12 players per room.

## Stack

| Layer      | Choice                                                                                  |
| ---------- | --------------------------------------------------------------------------------------- |
| Frontend   | React + Vite + TypeScript, served as static assets from the same Worker                 |
| Realtime   | `partyserver` (Durable Objects) on the server, `partysocket` on the client              |
| Room state | One SQLite-backed Durable Object per room (the Free plan only allows SQLite-backed DOs) |
| Questions  | `questions.json` bundled with the server, generated once from Open Trivia DB            |
| Deploy     | `wrangler deploy` to a `*.workers.dev` subdomain                                        |
| Tooling    | pnpm, TypeScript 7 (`tsc -b`), oxlint, oxfmt                                            |

PartyServer does not infer Durable Object bindings or migrations. Declare them yourself in `wrangler.jsonc`.
Check the current PartyServer and Cloudflare docs before writing config, because APIs change.

## Commands

| Command          | What it does                                                                       |
| ---------------- | ---------------------------------------------------------------------------------- |
| `pnpm install`   | Installs dependencies; `postinstall` generates `worker-configuration.d.ts`         |
| `pnpm dev`       | `wrangler dev --live-reload` on http://localhost:8787; rebuilds the client on save |
| `pnpm build`     | Builds the client into `dist/client`                                               |
| `pnpm typecheck` | Regenerates Worker types, then type-checks client, Worker and Vite config          |
| `pnpm lint`      | oxlint                                                                             |
| `pnpm fmt`       | oxfmt (writes); `pnpm fmt:check` only checks                                       |
| `pnpm deploy`    | Builds the client and deploys with `wrangler deploy`                               |

Run `pnpm typecheck`, `pnpm lint` and `pnpm fmt:check` before committing.

## Repository layout

```
index.html          Vite entry
/src/client         React app (Home, Lobby; game and results screens come next)
/src/server         Worker entry (index.ts) + Room Durable Object (room.ts)
/src/shared         Message types and constants, used by both sides
/scripts            fetch-questions.ts (milestone 3)
/data               questions.json (milestone 3)
wrangler.jsonc      Worker, assets, Durable Object and build config
```

## Decisions

- **Durable Object declared with `exports`**, not the legacy `migrations` array. Cloudflare's docs call `exports` the replacement for new Workers; a Worker can use only one of the two.
- **`run_worker_first: ["/parties/*"]`**: only room traffic runs Worker code. Every other path is a static asset, with SPA fallback to `index.html`, so room links like `/ABCD` work and the Free-plan request budget isn't spent on page loads.
- **Rooms accept WebSockets only.** The Worker rejects plain HTTP to `/parties/*` and bad room codes before a Durable Object wakes up.
- **Dev loop uses wrangler's custom `build`** (`vite build`, watching `src/client` and `src/shared`) plus `--live-reload`, not the Cloudflare Vite plugin. No hot module reload; the page refreshes.
- **`worker-configuration.d.ts` is generated, not committed.** `postinstall` and `pnpm typecheck` regenerate it.
- **Player state lives on the WebSocket attachment** (`connection.setState`), so it survives hibernation. The earliest-joined open connection is the host.
- **Nicknames on the client:** localStorage keeps the last nickname to prefill the form; sessionStorage keeps this tab's nickname so a reload rejoins the room.
- **pnpm keeps its defaults:** packages must be at least 1 day old (`minimumReleaseAge`), and only `esbuild` and `workerd` may run install scripts (`allowBuilds` in `pnpm-workspace.yaml`). If the newest version is too fresh, use the previous one instead of adding an exception.
- **LF line endings everywhere** (`.gitattributes`: `* text=auto eol=lf`), because Git for Windows defaults to `core.autocrlf=true`.
- **oxlint + oxfmt with defaults.** oxlint uses create-vite's React rules (`.oxlintrc.json`); oxfmt uses its defaults (100 columns). `.vscode/` turns on format on save with the Oxc extension.

## Game flow

1. Home: "Create room" or join with a 4–6 letter room code. Typing a nickname is the only setup.
2. Lobby: the room shows its share link and player list. The first player is the host; the host can change settings and press Start.
3. Round: 10 questions, 15 seconds each, multiple choice (4 options).
4. Reveal: after each question, show the correct answer, who got it right, and the updated scores (about 4 seconds).
5. Results: final scoreboard, then "Play again" returns everyone to the lobby with the same room.

Scoring: correct answer = 500 base + up to 500 speed bonus, scaled by how much time was left when the server received it. Wrong or no answer = 0.

## Rules for the server (important)

- **The server is in charge.** The Room Durable Object owns the timer, the current question, answers and scores. Clients only send intents (join, start, answer).
- **Never send the correct answer to clients before the reveal.** Send the question and shuffled options only. Send the correct index in the reveal message.
- **Use server time for scoring.** Record when the server receives each answer, and ignore any timestamp from the client.
- **Use Durable Object alarms for timers, not `setTimeout`.** A hibernated object loses in-memory timers. Keep the phase and deadline in storage so an alarm can pick up where things left off.
- **Use the WebSocket Hibernation API** (PartyServer supports it) so idle rooms cost no duration.
- Accept one answer per player per question. Ignore late answers.
- Validate every incoming message (type and shape). Cap nickname length and strip markup.
- Handle reconnects: let a player rejoin with the same nickname (or a client-stored id) and keep their score.
- Transfer the host role if the host leaves. Clean up empty rooms.

## Message protocol

Defined in `src/shared/protocol.ts`. Implemented so far: `join {name}` → `state {roomCode, players}`, and `error {message}`.

Planned, client → server: `start {settings}`, `answer {questionIndex, choice}`, `playAgain`.
Planned, server → client: `question {index, text, options, deadline}`, `reveal {correct, scores, answersByPlayer}`, `results {finalScores}`.

## Questions

- Source: Open Trivia DB (https://opentdb.com). Free API, no key. Data is CC BY-SA 4.0, so show a credit line in the footer ("Questions from Open Trivia DB, CC BY-SA 4.0").
- `scripts/fetch-questions.ts` downloads a few hundred multiple-choice questions using a session token (avoids duplicates). Wait at least 5 seconds between requests. Decode HTML entities and save to `data/questions.json`.
- The game never calls Open Trivia DB at runtime.

## Free-plan limits to keep in mind

- Workers Free: 100,000 requests/day and 10 ms of CPU per invocation. Keep message handlers light.
- Durable Objects Free: 100,000 requests/day and 13,000 GB-s/day duration. Incoming WebSocket messages count at a 20:1 ratio.
- On the free plan, going over a limit makes requests fail rather than billing you. Limits reset at 00:00 UTC.

## Milestones

- [x] 1. Scaffold: Worker + PartyServer room + React client running locally with `wrangler dev`; two browser tabs can join the same room and see each other.
- [ ] 2. Game loop: lobby → 10 timed questions → reveal → results → play again, with server-side scoring.
- [ ] 3. Questions: fetch script + bundled JSON + attribution.
- [ ] 4. Polish: animations, sounds, mobile layout, reconnects, host transfer, settings (question count, time per question, category).
- [ ] 5. Ship: `wrangler deploy`, test with friends on phones and desktops.

## Conventions

- TypeScript strict mode everywhere. Shared types only in `/src/shared`.
- Keep the UI playful and readable on phones first.
- Test multiplayer locally with several browser tabs before deploying.
