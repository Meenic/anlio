# Anlio

A free browser game for friends, trivia and Blackjack, in the spirit of bloob.io. It runs on Cloudflare Workers (Free plan) with PartyServer and React.

## Read first

- [docs/ROADMAP.md](docs/ROADMAP.md): what to work on next.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): setup, scripts, layout, where a new file goes, how to check a change.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DECISIONS.md](docs/DECISIONS.md): before changing the design or going against a decision.

## How a session works

1. Take the first unchecked roadmap item, unless the owner names another.
2. Read the official docs for what the item touches, for the versions in `package.json` (PartyServer's README is in `node_modules/partyserver`). APIs change; check before assuming.
3. Ask only the decisions that are the owner's, each with a recommendation.
4. Give a short plan and wait for "go".
5. Build the smallest version that does the job. Update the docs in the same commit.
6. Check the change (below) and report what was checked and what wasn't.

## Rules that are costly to get wrong

- Everything runs on the Cloudflare Workers Free plan. Use only free services.
- The Room Durable Object owns the timer, the question, the answers and the scores. Clients send intents only.
- Each player gets only what they may see: trivia's correct index only in the reveal, the dealer's hidden card only on the dealer's turn.
- Score with the time the server received the answer. Ignore client timestamps.
- Shuffle cards with `crypto.getRandomValues`, never `Math.random`.
- Timers use Durable Object alarms with the phase and deadline in storage. Never `setTimeout`.
- Keep `static options = { hibernate: true }` on the Room.
- One answer per player per question. Ignore late answers.
- Validate every incoming message's type and shape. Cap nicknames and strip markup.
- Declare Durable Object bindings and `exports` in `wrangler.jsonc` yourself; PartyServer doesn't infer them. Run `pnpm typecheck` after changing `wrangler.jsonc` to regenerate the types.
- Only the owner runs `pnpm deploy` or `wrangler deploy`, and only the owner logs in to Cloudflare.

## Checking a change

`pnpm typecheck`, `pnpm lint`, `pnpm fmt:check`, `pnpm build` and `pnpm test`, then `pnpm dev` with at least two tabs in one room, at phone (375 px) and desktop widths. Details are in [DEVELOPMENT.md](docs/DEVELOPMENT.md#checking-a-change).

## Git

- Work on `main`. Show the file list and diff, and commit only after the owner approves that commit.
- Local branches are only for throwaway experiments.
- Commit messages follow Conventional Commits: `type(scope): summary`, lower case.
- CI runs on every push to `main` as a check, not a gate ([DEVELOPMENT.md](docs/DEVELOPMENT.md#ci)). Pull requests come later ([D14](docs/DECISIONS.md#d14-commit-straight-to-main)).

## Reporting

Keep reports short: what changed, what was checked, what wasn't, the next step. After a server or game-logic change, add a short walkthrough of what was done, how and why. For UI changes, one line is enough.

## Documentation

- README.md is the front page, not a guide: what Anlio is in one line, how to run it locally, and links to `docs/`. Reference and setup detail live in `docs/`.
- Write like a friend explaining it: short sentences, everyday verbs, code early.
- Put a one-line label before each code block. One command per task.
- Link to reference instead of pasting it inline.
- State limitations plainly and concretely: what works, what fails and how, what is planned.
- Skip hype words ("powerful", "seamless", "comprehensive"). Instead of a "no X, no Y" list, say the positive fact.
- Keep audit and summary reports out of the repo. Findings go in a commit message or become roadmap items.
- Decisions go in [DECISIONS.md](docs/DECISIONS.md), numbered and dated, new ones at the end. A later change is a dated note on the old decision or a new decision that says which one it supersedes.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) holds only the target design, links decisions by number, and never describes behavior the code does differently. [DEVELOPMENT.md](docs/DEVELOPMENT.md) describes the code as it is.
