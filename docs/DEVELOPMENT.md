# Development

How Anlio works today and how to work on it. For where it's going, see [ARCHITECTURE.md](ARCHITECTURE.md).

## What works today

- Create a room or join one with its code or share link.
- The lobby lists everyone in the room, marks the host, and updates live as people join and leave.
- When the host leaves, the next player who joined becomes host.
- Reloading a tab rejoins the room with the same nickname.
- The host starts a game from the lobby, even alone. Everyone else sees who will start it.
- A game is 10 questions of 15 seconds: the question, four answer buttons and a timer bar. An answer locks in straight away, and the question ends early once everyone has answered.
- A 4-second reveal follows each question: a banner with your result and points, the four options with ✓ on the right one and ✗ on your wrong pick, and the scores.
- The results show the final scores, including players who left. The host's Play again takes everyone back to the lobby.
- Someone who joins mid-game sees the questions and reveals without answer buttons, and plays from the next game.
- Every screen ends with the question credit: Open Trivia DB, changed, under CC BY-SA 4.0, with links. [`data/README.md`](../data/README.md) lists the changes.

Nobody sees how many others have answered; the players sidebar in milestone 4 shows it ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)). A player who reconnects goes to the back of the line for host. A page reload joins as a new player, so mid-game it watches, and the old entry stays on the scoreboard marked "(left)". Anyone in a room can also connect with another player's id, which every player receives, and act as that player, host included. Milestone 4 fixes these three ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)).

## Setup

You need Node.js 26 and pnpm. `package.json` pins pnpm 12.23.0, and pnpm switches to that version by itself. It asks for Node 26 in `devEngines.runtime`: with another version pnpm warns but carries on, and CI uses Node 26 ([D18](DECISIONS.md#d18-node-26-and-pnpmsetup-in-ci)).

Install dependencies (this also generates `worker-configuration.d.ts`):

```sh
pnpm install
```

Start the dev server:

```sh
pnpm dev
```

Open http://localhost:8787 in two tabs. Create a room in one, then join it from the other with the code or the share link.

## Scripts

| Script           | What it does                                                                            |
| ---------------- | --------------------------------------------------------------------------------------- |
| `pnpm dev`       | Runs `wrangler dev --live-reload` on port 8787                                          |
| `pnpm build`     | Builds the client into `dist/client`                                                    |
| `pnpm typecheck` | Regenerates the Worker types, then type-checks client, Worker, Vite config and scripts  |
| `pnpm lint`      | Runs oxlint                                                                             |
| `pnpm fmt`       | Formats everything with oxfmt                                                           |
| `pnpm fmt:check` | Checks formatting without writing                                                       |
| `pnpm test`      | Runs the Vitest tests once                                                              |
| `pnpm questions` | Downloads 500 questions from Open Trivia DB into `data/questions.json` (about a minute) |
| `pnpm deploy`    | Builds and deploys with `wrangler deploy` (the owner runs this)                         |

## How dev works

`wrangler dev` runs the Worker and the Room Durable Object locally in `workerd`, the same runtime Cloudflare uses. Before it starts, and again whenever a file in `src/` changes, it runs `vite build` into `dist/client` and reloads the Worker. Open pages reload when the client changed ([D8](DECISIONS.md#d8-wrangler-dev-builds-the-client)). Pages that lose their connection, for example when you restart `pnpm dev`, reconnect and rejoin by themselves.

Local Durable Object data lives in `.wrangler/state`, which git ignores. A game left running when you stop `pnpm dev` stays there with its alarm. On the next start the alarm fires, finds nobody connected and clears the room.

Rooms hibernate locally too. A room that sits idle for a while mid-question leaves memory and reloads the game from storage when its alarm or the next message arrives.

## How the room runs a game

[room.ts](../src/server/room.ts) keeps the whole game under one storage key, `game`, with the synchronous KV API ([D27](DECISIONS.md#d27-the-game-is-one-storage-key)). No key means the room is in the lobby. `onStart()` loads the key after every wake, and every change writes it back straight away.

- `start` picks 10 questions, shuffles their options, records who is playing and sends question 0.
- Each phase change saves the game, sends the phase's message, then `state`. A question or a reveal then sets an alarm for when it ends; results wait for `playAgain`.
- `onAlarm()` moves question to reveal, then reveal to the next question or to results. An alarm that fires before the stored end time sets itself again.
- An answer is stored with `Date.now()` from when the message arrived. Points are added at the reveal.
- `playAgain` deletes the key. When the last connection closes, `deleteAll()` clears storage and the alarm.

[game.ts](../src/server/game.ts) holds the rules that need no storage or sockets: picking and shuffling questions, whether an answer counts, points for an answer, and sorting scores. [messages.ts](../src/server/messages.ts) checks incoming messages and cleans nicknames. Both have tests next to them.

## How the client follows the game

[useRoom.ts](../src/client/useRoom.ts) keeps the phase and players from `state`, the latest `question`, `reveal` and `results`, and this player's answer to the current question, which it clears when the room goes back to the lobby. [Room.tsx](../src/client/Room.tsx) picks the screen from the phase in `state` and passes each screen props and callbacks.

- When a `question` arrives, `useRoom` adds `timeLeft` to `performance.now()` ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left)). The timer bar draws towards that point with `requestAnimationFrame`, which most browsers pause in background tabs, so a tab you come back to jumps to the right place. With reduced motion it moves once a second.
- Answering locks the buttons straight away. The server can still ignore the answer, for example when it arrives after the deadline; the reveal shows what the server counted.
- A player marked `watching` in `state` gets the options as flat tiles instead of buttons, and no result banner or ✗ in the reveal.

## Project layout

```
index.html              Vite entry
src/client/             React app
  main.tsx              mounts <App />
  index.css             Tailwind import and design tokens (@theme)
  App.tsx               picks Home or Room from the URL
  Room.tsx              connects with useRoom and picks the screen from the phase
  useRoom.ts            owns the socket, the latest server state and this player's answer
  storage.ts            nickname in localStorage and sessionStorage
  screens/Home/         create or join a room
  screens/Lobby/        share link, player list and Start button
  screens/Question/     question, timer bar and answer buttons
  screens/Reveal/       result banner, marked options and the scores
  screens/Results/      final scores and Play again
  ui/                   AnswerTile, Button, Card, Field, Scoreboard, icons
src/server/
  index.ts              Worker entry: routes /parties/* to rooms
  room.ts               Room Durable Object: game state, alarms, messages
  game.ts               question picking, answer rules, points and score order
  messages.ts           message validation and nickname cleaning
  *.test.ts             Vitest tests for the file of the same name
src/shared/
  protocol.ts           message types and constants for both sides
scripts/
  fetch-questions.ts    downloads the questions (pnpm questions)
  opentdb.ts            decodes and filters Open Trivia DB results
  opentdb.test.ts       its Vitest tests
data/
  questions.json        the question set, from Open Trivia DB under CC BY-SA 4.0
wrangler.jsonc          Worker, static files, Durable Object and build settings
.github/workflows/      CI
docs/                   these docs
```

### Where does a new file go?

- Code used by both the client and the server, such as message types and limits: `src/shared/`.
- Game rules and room state: `src/server/`. Keep `index.ts` to routing. A rule that needs no storage or sockets goes in a plain function outside `room.ts`, so it can be tested.
- A test: next to the file it tests, named after it, for example `game.test.ts`.
- A new screen: its own folder in `src/client/screens/`, for example `screens/Question/Question.tsx`. It gets its data as props; `Room.tsx` decides when it shows.
- A piece used by more than one screen, such as a button: `src/client/ui/`. A piece only one screen uses stays in that screen's folder.
- Talking to the room: `src/client/useRoom.ts`. Screens never touch the socket.
- A new colour, font or other design token: `@theme` in `src/client/index.css`.
- One-off scripts, such as the question download: `scripts/`. Generated data: `data/`.

## Conventions

- TypeScript strict mode everywhere. Message types live only in `src/shared`.
- The server validates every incoming message. Never trust a value from the client.
- Phone layout first, then desktop.
- Short code comments: the fact, not the story. Reasons go in [DECISIONS.md](DECISIONS.md).
- LF line endings, set by `.gitattributes`.
- Style with Tailwind classes and the tokens from `@theme` (`bg-night`, `text-pop`), not new CSS files. oxfmt sorts the classes.
- Colours come only from the tokens in `@theme`. Tailwind's default palette is off (`--color-*: initial`), so a class like `bg-red-500` produces no CSS at all. A see-through colour gets its own token with the alpha built in, such as `shadow`, instead of an opacity modifier like `/25`. `transparent` and `current` still work ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library)).
- oxfmt decides formatting, and oxlint uses create-vite's React rules. With the recommended VS Code extension, files format on save.

## Checking a change

Run these before every commit:

```sh
pnpm typecheck
```

```sh
pnpm lint
```

```sh
pnpm fmt:check
```

```sh
pnpm build
```

```sh
pnpm test
```

The tests cover scoring, the answer rules, message validation, nickname cleaning, and decoding and filtering the downloaded questions. They run in Node, not in `workerd`, and nothing tests the Room itself yet ([D15](DECISIONS.md#d15-tests-for-pure-logic-first)). Run `pnpm exec vitest watch` to rerun them on every save.

For a UI change, look for colours that skip the tokens: arbitrary values, colour codes and opacity modifiers outside `index.css`:

```sh
git grep -nE -e '-\[' -e '#[0-9a-fA-F]{3}' -e '(rgb|hsl|oklch)a?\(' -e '-[a-z]+/[0-9]' -- src ':!src/client/index.css'
```

Every hit needs a reason. Today there are two, both in `Card.tsx`: `pt-[8vh]`, a spacing value the scale doesn't have, and the licence link `by-sa/4.0`, a URL that matches the opacity pattern.

Then try it the way a player would: `pnpm dev`, at least two tabs in the same room, at phone width (375 px) and desktop width. For a server change, also send a broken message and check that it gets an `error` reply instead of breaking the room.

For a change to the game loop or the game screens, play a whole game in at least two tabs, through the results and Play again. Answer from one tab only, let a question time out, and reload a player mid-question: it should come back watching, with its old entry marked "(left)" in the scores.

## CI

[`.github/workflows/ci.yaml`](../.github/workflows/ci.yaml) runs on every push to `main`. It installs pnpm and Node 26 with `pnpm/setup`, installs dependencies from the lockfile, then runs `pnpm typecheck`, `pnpm lint`, `pnpm fmt:check`, `pnpm build` and `pnpm test`. It needs no Cloudflare login and no secrets.

A failed run shows a red cross next to the commit on GitHub. It doesn't block anything: there is no branch protection ([D14](DECISIONS.md#d14-commit-straight-to-main)). Fix it in the next commit.

See the latest runs:

```sh
gh run list --limit 5
```

## Deploying

Not done yet; it is milestone 5. The owner runs it ([D16](DECISIONS.md#d16-the-owner-deploys)). It needs a Cloudflare login once:

```sh
pnpm exec wrangler login
```

Build and deploy to the `*.workers.dev` subdomain:

```sh
pnpm deploy
```
