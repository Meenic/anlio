# Development

How Anlio works today and how to work on it. For where it's going, see [ARCHITECTURE.md](ARCHITECTURE.md).

## What works today

- Create a room or join one with its code or share link.
- The lobby lists everyone in the room, marks the host, and updates live as people join and leave.
- When the host leaves, the next player who joined becomes host.
- Reloading a tab rejoins the room with the same nickname.

The game itself (questions, timer, scores) is milestone 2 in the [roadmap](ROADMAP.md). A player who reconnects goes to the back of the line for host, and a page reload joins as a new player. Once scores exist that would lose points, so milestone 4 fixes it.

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

| Script           | What it does                                                                  |
| ---------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`       | Runs `wrangler dev --live-reload` on port 8787                                |
| `pnpm build`     | Builds the client into `dist/client`                                          |
| `pnpm typecheck` | Regenerates the Worker types, then type-checks client, Worker and Vite config |
| `pnpm lint`      | Runs oxlint                                                                   |
| `pnpm fmt`       | Formats everything with oxfmt                                                 |
| `pnpm fmt:check` | Checks formatting without writing                                             |
| `pnpm deploy`    | Builds and deploys with `wrangler deploy` (the owner runs this)               |

## How dev works

`wrangler dev` runs the Worker and the Room Durable Object locally in `workerd`, the same runtime Cloudflare uses. Before it starts, and again whenever a file in `src/` changes, it runs `vite build` into `dist/client` and reloads the Worker. Open pages reload when the client changed ([D8](DECISIONS.md#d8-wrangler-dev-builds-the-client)). Pages that lose their connection, for example when you restart `pnpm dev`, reconnect and rejoin by themselves.

Local Durable Object data lives in `.wrangler/state`, which git ignores.

## Project layout

```
index.html              Vite entry
src/client/             React app
  main.tsx              mounts <App />
  index.css             Tailwind import and design tokens (@theme)
  App.tsx               picks Home or Room from the URL
  Room.tsx              connects with useRoom and picks the screen
  useRoom.ts            owns the socket and the latest server state
  storage.ts            nickname in localStorage and sessionStorage
  screens/Home/         create or join a room
  screens/Lobby/        share link and player list
  ui/                   Button, Card, Field
src/server/
  index.ts              Worker entry: routes /parties/* to rooms
  room.ts               Room Durable Object
src/shared/
  protocol.ts           message types and constants for both sides
wrangler.jsonc          Worker, static files, Durable Object and build settings
.github/workflows/      CI
docs/                   these docs
```

### Where does a new file go?

- Code used by both the client and the server, such as message types and limits: `src/shared/`.
- Game rules and room state: `src/server/`. Keep `index.ts` to routing.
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

Then try it the way a player would: `pnpm dev`, at least two tabs in the same room, at phone width (375 px) and desktop width. For a server change, also send a broken message and check that it gets an `error` reply instead of breaking the room.

There are no automated tests yet. Vitest arrives in milestone 2 for scoring, message validation and nickname cleaning ([D15](DECISIONS.md#d15-tests-for-pure-logic-first)).

## CI

[`.github/workflows/ci.yaml`](../.github/workflows/ci.yaml) runs on every push to `main`. It installs pnpm and Node 26 with `pnpm/setup`, installs dependencies from the lockfile, then runs `pnpm typecheck`, `pnpm lint`, `pnpm fmt:check` and `pnpm build`. It needs no Cloudflare login and no secrets.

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
