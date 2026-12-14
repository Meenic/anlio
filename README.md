# Anlio

Free trivia and Blackjack you play live with friends in the browser. It's live at https://anlio.meenic.workers.dev.

Both games work today, in English or Turkish. Trivia has 315 of our own questions in seven categories, and in Blackjack everyone plays against the dealer at once. See the [roadmap](docs/ROADMAP.md) for what comes next.

## Run it locally

You need Node.js 26 and pnpm.

Install dependencies:

```sh
pnpm install
```

Start the dev server:

```sh
pnpm dev
```

Open http://localhost:8787 in two tabs, create a room in one and join it from the other.

## Licence

The code is under [MIT](LICENSE). The questions are under CC BY 4.0, which asks for credit: see [data/README.md](data/README.md#licence).

## Docs

- [Development](docs/DEVELOPMENT.md): setup, scripts, project layout and how to check a change
- [Roadmap](docs/ROADMAP.md): what's done and what comes next
- [Architecture](docs/ARCHITECTURE.md): the design Anlio is heading toward
- [Decisions](docs/DECISIONS.md): numbered, dated decisions and their reasons
