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

2026-12-12: One exception: `POST /parties/new` hands out a new room's code ([D51](#d51-the-server-makes-every-room-code)).

## D6. Player state lives on the WebSocket

2026-12-08

Each player's nickname and join time are stored on their connection (`connection.setState`), which survives hibernation. The earliest-joined player who is still connected is the host, so the host role moves on by itself when the host leaves.

2026-12-09: Superseded by seats in storage ([D31](#d31-players-get-a-secret-token-and-a-public-id)). The connection now holds only the seat's public id.

## D7. Nicknames are remembered in the browser

2026-12-08

localStorage keeps the last nickname to prefill the form in new tabs. sessionStorage keeps the nickname of the current tab, so a reload rejoins the room as the same name. Two tabs in one browser can still play as different people.

2026-12-11: The form prefills the tab's own nickname when it has one, and localStorage's otherwise ([D46](#d46-create-and-join-wait-on-home-until-the-room-answers)).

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

2026-12-08: Set up. The tokens live in `@theme` in `src/client/index.css`: a purple background, four answer colours (`sun`, `pop`, `mint`, `sky`), and Fredoka as the only font. The look follows the chunky style of party-game screens such as [Word Game Lobby](https://dribbble.com/shots/26514488-Word-Game-Lobby) on Dribbble: a white title on the background, one flat white card, pale lavender inputs, yellow buttons, and players shown as coloured initials. Buttons follow Josh Comeau's [3D button](https://www.joshwcomeau.com/animation/3d-button/): a front layer over a darker edge and a blurred shadow, where only the front and the shadow move, with transforms. The front snaps down in 34 ms when pressed, springs up in 250 ms on hover and settles back in 600 ms, so the button feels physical and the layout never shifts. Devices without hover, such as phones, skip the hover lift, and reduced-motion settings make the layers jump instead of animate. Fredoka comes from `@fontsource-variable/fredoka`, so the Worker serves it with the other static files and the page makes no font requests to other sites. `index.html` preloads the Latin file, so the first paint already uses Fredoka instead of swapping fonts.

2026-12-08: Colours come only from tokens. `--color-*: initial` turns off Tailwind's default palette, so `@theme` holds every colour the UI can use, and a class for any other colour produces no CSS. The tokens keep palette-style names (`night`, `sun`, `white`) instead of a second layer of role names such as `surface`: there is one theme and no dark mode planned, so role names would only add a lookup. Revisit that if a second theme comes. See-through colours get their own token with the alpha built in (`muted-faint` for placeholders, `shadow` for the button's blurred shadow), so every colour on screen has a name and one-off opacities don't creep back. `transparent` and `current` are keywords, not theme colours, and still work after the reset; the docs don't say so, it was checked with Tailwind 4.3.5. Keyboard focus keeps the browser's own outline colour. A styled focus ring would change the look, so it waits.

2026-12-08: Answer buttons reuse `Button`, so there is one 3D button to tune. It gained the answer colours as variants (`pop`, `mint` and `sky`; sun is `primary`) and a `pressed` look for a picked answer: the front stays down, and it doesn't fade when disabled. The new edge tokens keep their colour's hue and take 0.616 of its HSL lightness, the ratio between `sun` and `sun-edge`. Options shown where nobody can pick them, a watcher's question and the reveal's correct answer, are flat `AnswerTile`s rather than disabled buttons, so they stay at full contrast.

## D14. Commit straight to main

2026-12-08

The owner approves each commit, then it goes straight to `main`. Local branches are only for throwaway experiments. Commit messages follow Conventional Commits. CI will run on every push to `main` as a check, not a gate. Switching to pull requests with required CI is a roadmap item for when someone else contributes or deploys run from `main`.

2026-12-08: CI now runs on every push to `main` ([D18](#d18-node-26-and-pnpmsetup-in-ci)). It still reports only.

## D15. Tests for pure logic first

2026-12-08

Milestone 2 adds Vitest for pure logic: scoring, message validation and nickname cleaning. Tests that run the Room Durable Object come later, when something breaks that unit tests can't catch.

2026-12-09: Built with plain Vitest in Node, not Cloudflare's `@cloudflare/vitest-plugin`. The tested code uses no Workers API, so Node runs it as is, with one package and no `workerd` start-up. The plugin comes with the Room tests. Test files sit next to the code they test (`game.test.ts`), so `tsconfig.worker.json` type-checks them, and CI runs `pnpm test` as one more step in its job.

2026-12-14: The Room tests are built, because connection bugs got past the unit tests ([roadmap](ROADMAP.md#connections)). They use `@cloudflare/vitest-plugin`, which replaces `@cloudflare/vitest-pool-workers` and supports Vitest 5 from 1.4.0 ([Cloudflare docs](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)). The older package's latest release, 0.23.0, needs Vitest 4. `vitest.config.ts` has two projects: `room` runs `src/server/room.test.ts` in `workerd` with the real Worker, PartyServer and SQLite storage, and `node` runs every other test as before. The Room tests open WebSockets through the Worker. They fire alarms with `runDurableObjectAlarm`, because moving fake time doesn't fire them ([known issues](https://developers.cloudflare.com/workers/testing/vitest-integration/known-issues/)). They move `Date.now()` with fake timers and evict the object to test hibernation. Blackjack's shoe is mocked, so the cards are known. Tests in one file share storage ([known issues](https://developers.cloudflare.com/workers/testing/vitest-integration/known-issues/)), so every test makes its own room. Cloudflare's example suite skips its Durable Object tests on Windows because of a `workerd` SQLite issue ([workers-sdk fixture](https://github.com/cloudflare/workers-sdk/blob/main/fixtures/vitest-plugin-examples/vitest.config.ts)). Ours pass on Windows 11, and CI runs them on Ubuntu with `pnpm test`.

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

## D19. Hand-written questions until milestone 3

2026-12-08

Milestone 2 uses about 30 hand-written questions in `data/questions.json`, in the same shape the fetch script will write. The game loop can be built and tested offline, and the Open Trivia DB script stays in milestone 3.

2026-12-08: Written: 30 questions across 11 categories, mostly easy. The file is a list of `{ category, difficulty, question, correct, incorrect }`, where `incorrect` holds the 3 wrong answers. Open Trivia DB returns the same data as `correct_answer` and `incorrect_answers`, plus a `type` field, and the category names here are its own. So the fetch script renames two fields, drops `type`, decodes HTML entities and keeps only multiple-choice questions.

2026-12-09: Replaced by 500 downloaded questions. The script decodes base64 instead of HTML entities ([D33](#d33-the-question-script-runs-on-node-and-asks-for-base64)).

## D20. Players who join mid-game watch

2026-12-08

Someone who joins while a game runs sees the game but doesn't answer or score, and plays from the next game. Nobody lands on the scoreboard halfway through, and the server never adds a player to a running round.

## D21. Connection ids until milestone 4

2026-12-08

Players keep the connection id from [D6](#d6-player-state-lives-on-the-websocket) through milestone 2, so a page reload mid-game loses that player's score. Milestone 4 switches to an id stored in the browser. partysocket accepts a fixed `id` option, so the switch should stay small.

2026-12-08: Superseded for milestone 4 by [D31](#d31-players-get-a-secret-token-and-a-public-id). A connection id comes from the client and every player sees it, so keeping it as the lasting identity would keep the hole where anyone can take another player's seat. A secret token identifies the player instead.

## D22. One player can start a game

2026-12-08

The host can start with only themself in the room. That makes solo testing and solo play possible, and the Start button never waits for a second player.

## D23. `start` carries no settings until milestone 4

2026-12-08

The `start` message is only `{ type: "start" }` in milestone 2. Milestone 4 adds a `settings` field with the host settings and checks it then. An empty object now would have nothing to check, and no deployed client depends on the message yet.

2026-12-09: Superseded by [D35](#d35-the-hosts-settings-live-in-the-lobby). `start` stays empty, and the settings come in their own message, so the others see them in the lobby.

## D24. Scores are a sorted list

2026-12-08

`scores` in `reveal` and `finalScores` in `results` are lists of `{ id, name, score }`, highest score first, with ties in join order. The server sorts once, so every client shows the same order, and a player who left mid-game can still be shown with their name. A map of id to score would need the name from `state.players`, which drops players who leave.

## D25. A question ends when everyone has answered

2026-12-08

A question moves to the reveal as soon as every player in the game who is still connected has answered. The room checks on each answer and when a player leaves. Otherwise the question runs its full 15 seconds. Waiting out the clock after everyone has answered drags with a few friends. Points still count from the full deadline, so ending early changes nobody's score.

2026-12-09: The full time is now the host's choice of 10 to 30 seconds ([D35](#d35-the-hosts-settings-live-in-the-lobby)).

## D26. Players who leave keep their score

2026-12-08

A player who leaves mid-game stays on the scoreboard with their score and the name they had at the start ([D24](#d24-scores-are-a-sorted-list)). The room keeps the list of players from the start of each game anyway, because only they answer ([D20](#d20-players-who-join-mid-game-watch)). With connection ids ([D21](#d21-connection-ids-until-milestone-4)), a page reload mid-game leaves the old entry on the board while the reloaded page watches.

2026-12-09: With seats ([D31](#d31-players-get-a-secret-token-and-a-public-id)), a reload keeps the entry and goes on playing. Scoreboards mark a player who isn't connected "(away)" instead of "(left)".

## D27. The game is one storage key

2026-12-08

The Room keeps its whole game in one value under the key `game`, written with the synchronous KV API (`ctx.storage.kv`) of SQLite-backed Durable Objects ([Cloudflare docs](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)). Every change is one write. Because these calls don't await, a message handler reads and changes the game with no other event in between. The game is small: 10 questions with their options and at most a dozen players with their answers. Separate keys would write several rows at each phase change (phase, index, deadline, answers), and SQL tables a row per player whenever scores change, for no gain at this size. `onStart()` loads the value into memory after every wake.

## D28. The timer bar counts down from the time left

2026-12-08

`question` carries `timeLeft`, the milliseconds left when the server sent it, instead of the deadline in server time. The client adds it to `performance.now()` when the message arrives and runs the bar to that point. A deadline compared with the client's own clock is off by however far that clock is from the server's: seconds on a badly synced PC, hours on one set to the wrong time, which shows a bar that is always empty or always full. Counting from arrival is late only by the network delay. `performance.now()` doesn't jump when the system clock changes. The bar ends one network delay after the server's deadline, so an answer sent in its last moment can still arrive late and be ignored.

## D29. The server says who is watching and what each answer scored

2026-12-08

Each player in `state` has `watching`, true for someone who isn't in the running game ([D20](#d20-players-who-join-mid-game-watch)). `reveal` has `pointsByPlayer`, the points each answer scored. The client could guess both, from whether it saw the game start and from the difference between two reveals, but the guesses break: a page that joins mid-question can't tell whether it is playing, and a reconnect during a reveal gets the same reveal twice and would show +0. The server already knows both. It works the points out again from the stored answers, so a player catching up gets the same numbers. There is no message for how many have answered: after answering, a player sees their pick locked in until the reveal, which comes early once everyone has answered ([D25](#d25-a-question-ends-when-everyone-has-answered)).

2026-12-08: From milestone 4, `state` says who has answered, for the players sidebar ([D32](#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)).

## D30. The reveal says right or wrong with an icon, words and colour

2026-12-08

In the first real game the reveal was hard to read. The result was one line of plain text, and the only coloured thing was the correct option in its button colour, so a pink right answer could look like a wrong one. The reveal gets a banner for right, wrong or no answer, each with its own icon, words and colour. Below it come the four options in question order: the right one marked ✓, the player's wrong pick marked ✗, and the rest in plain `mist` instead of see-through. The icons are inline SVG, because Fredoka's font files don't cover ✓ or ✗, so typed marks would fall back to a different font on each device.

2026-12-09: Built. The banner sits above the options, so the result is the first thing you read. It uses existing tokens with white text, darker than the light answer tiles with ink text so it doesn't read as an option: `mint-edge` with ✓ for right (4.68:1), `danger` with ✗ and your pick for wrong (6.16:1), and `night` with a clock for "Time's up" (14.45:1). Its 20 px bold text counts as large, which WCAG 2.2 asks 3:1 for. The right option keeps its answer colour with an ink ✓. Your wrong pick is `mist` with a `danger` ring and ✗, and the other options are `mist` with ink text. The icons live in `ui/icons.tsx` with `aria-hidden`, because words next to them say the same thing. The marked tiles add hidden "(right answer)" and "(your pick)" text for screen readers. Watchers see the ✓ but no banner or ✗. Reveal tiles have less padding than question tiles, so with three players the whole card shows at 375×667 and only the page's bottom padding scrolls. Score rows get no ✓ or ✗ yet; the players sidebar brings per-player marks ([D32](#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)).

## D31. Players get a secret token and a public id

2026-12-08

Today a connection id comes from the client: partysocket sends it as `_pk` in the URL, and PartyServer uses it as given. Every player's id also reaches everyone in `state` and the scores. Tested with `pnpm dev`: a second socket that connected with the host's id could start a game and answer in the host's place, and both showed on the scoreboard under one id.

From milestone 4:

- Each tab makes a random secret token and keeps it in `sessionStorage` per room, which lasts through reloads but not closing the tab ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)). The browser also remembers it in `localStorage`, so a new tab can take back a seat while its player is away. If that player is connected in another tab, the new tab joins as someone new, so two tabs still play as two people ([D7](#d7-nicknames-are-remembered-in-the-browser)).
- `join` carries the token. The room keeps its players in storage under their token, gives each a public id and sends only public ids. A second connection from the same tab replaces the first.
- The host is the earliest-joined player still connected, counted from when the player first joined, so a reconnect keeps the role.
- A player whose connection drops is away: they keep their seat and score until the game ends. An empty room waits about 2 minutes before clearing. That wait shares the room's single alarm with the game timer: a Durable Object has one alarm at a time, and `setAlarm()` replaces it ([Cloudflare docs](https://developers.cloudflare.com/durable-objects/api/alarms/)).
- A room holds at most 12 players, and a repeated name gets a number ("Ana 2").

Details such as how long an away player stays listed in the lobby are settled when the item is built. It must land before milestone 5.

2026-12-09: Built, except the 12-player cap and numbered names, which are the next roadmap item. Settled while building:

- The token is 16 random bytes as 32 hex characters, made with `crypto.getRandomValues`. `crypto.randomUUID` exists only in secure contexts ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)), and a phone testing over a LAN `http://` address isn't one. The server refuses any other shape as an invalid message.
- A new tab sends the browser's last token for the room as `resume`. If that seat is away, it moves to the new tab's token, so the old token stops working. If the seat is connected, the tab gets a seat of its own. The browser remembers only the last tab's token per room.
- A second socket on a seat wins, and the older one is closed with code 4001, which the client doesn't reconnect after (partysocket's `shouldReconnectOnClose`). The server can't tell a second tab with the same token from a real reconnect, and a page with an opener starts with a copy of the opener's sessionStorage ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)). The older tab says "Playing in another tab" and a reload takes the seat back.
- The joining socket gets `welcome {id}`. `state` gains `away` per player. Until the players sidebar comes ([D32](#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)), "away" is a muted "(away)" after the name in the lobby and the scores.
- The host role moves at once to the earliest-joined connected player and comes back when the host reconnects. There is no grace timer, so a room never waits on an away host, and no second timer competes for the alarm. A host's reload flickers the role for a moment.
- Away seats stay until the next `start` or `playAgain`, or until the room clears.
- Seats live under their own storage key, `players`, beside `game` ([D27](#d27-the-game-is-one-storage-key)). Away is worked out from the open sockets, so a drop or a plain reconnect writes nothing.
- When the room empties, the alarm moves to 2 minutes later and the game's deadline stays. The first player back sets the alarm to the game's end again, and an overdue phase ends at once.
- A question still ends once every connected player has answered ([D25](#d25-a-question-ends-when-everyone-has-answered)), so a player caught reloading at that moment misses it. Waiting for away players would make every question run its full time once someone has really gone.

2026-12-09: The 12-player cap and numbered names are built. Settled while building:

- Every seat counts toward the 12, away seats and watchers included. Away seats keep a score ([D26](#d26-players-who-leave-keep-their-score)) and watchers play the next game, so both hold a place. A full room refuses only a new seat: a tab's own seat and an away seat taken back with `resume` still work. A lobby with away seats stays full until `start` or `playAgain` drops them; freeing them earlier would need more code for a rare case.
- A full room closes the joining socket with code 4002 and the reason "Room is full", with no `error` message first. Cloudflare points application-defined codes to the private-use range 4000–4999 ([Cloudflare docs](https://developers.cloudflare.com/workers/runtime-apis/websockets/)), and browsers accept custom codes from 3000 to 4999 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket/close)). The client doesn't reconnect after 4002, as after 4001, and shows "Room ABCD is full" with a link to start a new room.
- Names clash ignoring case, with any other seat, away ones included, since those are still listed. A clash gets the lowest free number from 2. The name is cut so the name, a space and the number fit 20 characters, and a space left at the cut is trimmed.
- A seat keeps its stored name while that is the name asked for or a number of it, and no other seat has it. So a reload writes nothing, and "Ana 2" stays "Ana 2" after the first Ana leaves. Joining with another name picks again.

## D32. A players sidebar on desktop and a strip on phones

2026-12-08

Today you only see the other players in the lobby, the reveal and the results. From milestone 4, a sidebar on wide screens lists them with their avatar, the host badge, score, a ✓ once they have answered, and an away mark. It takes over the lobby's player list and the reveal's scores there. Phones have no room beside the card, so they get a strip of avatars during the game and keep the lobby list in the card. The share link stays in the lobby card, where people need it. Avatar colours stay with the player instead of following their place in the list. `state` gains who has answered, which revises [D29](#d29-the-server-says-who-is-watching-and-what-each-answer-scored).

2026-12-09: Built. Settled while building:

- Each player in `state` gains `answered`, `score` and `colour`. A boolean per player matches `watching` and `away`, so the client reads one list. `answered` is true only during a question, for a player with a stored answer, so watchers never have it and an away player keeps the ✓ of an answer that still counts. `score` comes from the running game, because a reload mid-question gets only the `question`, not the last `reveal`, and the sidebar would show 0 until the next reveal. Both are worked out from the stored game, so they add no writes. An answer that doesn't end the question sends `state` to everyone.
- The colour is stored on the seat: a new seat takes the colour the fewest seats have, lowest first, in the write that saves the seat anyway. The first four players always differ, and a colour survives reloads, players leaving and new games. A hash of the public id would need no storage, but with four colours, three players include a repeated colour 62.5% of the time (1 − 4·3·2 / 4³). A seat's place in the list changes when `start` drops away seats. The four colours are the answer colours, so from five players they repeat.
- The sidebar shows from Tailwind's `md` breakpoint, 48rem (768 px), where the 388 px card, a 24 px gap, the 288 px sidebar and the page's padding take 732 px ([Tailwind docs](https://tailwindcss.com/docs/responsive-design)). It lists every seat: sorted by score during the game with ties in join order, watchers last, a ✓ for answers during a question and the points just scored during a reveal. The lobby card shows the same list on phones.
- The results show no sidebar: the card's final scores would repeat it row for row. `Scoreboard` stays for the phone reveal and the results, because it lists the game's players with their names from the start of the game ([D24](#d24-scores-are-a-sorted-list)), while the sidebar lists seats.
- The phone strip shows initials only, in join order, for the players in the game, during questions and reveals: a ✓ badge for an answer, an outline only while away, and a white ring around you. Scores under each avatar would make both rows of a full room taller, and the phone reveal already lists them. The strip sits above the title in the page's top space, so the card moves down only 7 px. Under the title it moved 40 px, so even a one-line question pushed the last score row off a 375×667 reveal with three players.
- Score rows still get no right or wrong mark ([D30](#d30-the-reveal-says-right-or-wrong-with-an-icon-words-and-colour)).

## D33. The question script runs on Node and asks for base64

2026-12-09

`scripts/fetch-questions.ts` downloads 500 multiple-choice questions from any category and difficulty and replaces `data/questions.json`. The 30 hand-written questions stay in git history, and every question now comes from one source under one licence. Run it again for a fresh set.

- It runs with `node` directly. Node 26 strips TypeScript types without a flag or a warning, so no runner such as tsx is needed ([Node docs](https://nodejs.org/docs/latest-v26.x/api/typescript.html)). Imports inside `scripts/` carry the `.ts` extension, as Node requires, and `tsconfig.scripts.json` type-checks the folder with `@types/node`. That config uses `bundler` resolution, not the `nodenext` Node suggests: the script imports the `SourceQuestion` type from `game.ts`, whose own imports fail under `nodenext` (no extension, JSON without an import attribute).
- It asks for `encode=base64`, which encodes every field, and decodes it as UTF-8 with `Buffer`. The default encoding uses HTML entities, which would need a decoding library or a hand-made entity table.
- It uses a session token, waits 5.5 seconds before each call because the API allows one call per IP every 5 seconds, and retries a rate-limited call 3 times. When the token runs out of questions it keeps what it has ([Open Trivia DB API](https://opentdb.com/api_config.php)).
- It keeps a question only with 1 correct and 3 incorrect answers, no empty or repeated option, and text not seen before, ignoring case.

The first run gave 500 questions in all 24 categories, about a quarter of them about video games. The host's category setting in milestone 4 is the way to narrow it.

2026-12-09: After the 500, the script now downloads every easy question in nine broad categories, and the file holds 951 questions ([D42](#d42-easy-on-any-category-plays-only-broad-categories)).

2026-12-10: Superseded. Our own questions replace Open Trivia DB's, and the script goes ([D44](#d44-our-own-questions-replace-open-trivia-db)).

## D34. The question credit sits under every card

2026-12-09

Every screen ends with "Questions from Open Trivia DB, changed, under CC BY-SA 4.0". "Open Trivia DB" links to opentdb.com and "CC BY-SA 4.0" links to the licence. It sits in `Card`, which every screen uses, so no screen can drop it.

- CC BY-SA 4.0 asks for the source, a link to the licence, and whether the material was changed (section 3(a)(1) of the [legal code](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en)). Section 3(a)(2) allows pointing to a resource with the full information, so the footer stays short and [`data/README.md`](../data/README.md) lists the changes: base64 decoding, trimmed spaces, renamed fields and filtered questions. The game also shuffles the options.
- Open Trivia DB asks for no particular wording. Its [API page](https://opentdb.com/api_config.php) only says the data is under CC BY-SA 4.0.
- "changed" is in the footer even though the wording only lost the spaces around it: it costs one word and covers the licence's "indicate if changes were made".
- The questions stay inside the Worker. `wrangler deploy --dry-run --outdir <folder>` reports a total upload of about 165 KiB, and the Free plan allows 64 MiB uncompressed ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)).

2026-12-10: Superseded. With Open Trivia DB's questions gone, the credit goes too ([D44](#d44-our-own-questions-replace-open-trivia-db)).

## D35. The host's settings live in the lobby

2026-12-09

The host picks the question count, the time per question and the category in the lobby, and everyone sees them change. This supersedes [D23](#d23-start-carries-no-settings-until-milestone-4): `start` stays `{ type: "start" }`, and a new `settings {count, timeLimit, category}` message carries the choices.

- The room stores the settings under their own key, `settings`, and sends them in `state`. Only the host may send `settings`; anyone else gets an `error`, and outside the lobby the message is ignored, like `start`. A change to the same values writes nothing. Each change writes one row, a few per game next to the roughly 175 a game writes. A host could send changes in a loop, but a rejoin with another name already writes a row the same way, so this adds no new kind of hole.
- Keeping them in storage means a new host, after the old one leaves, starts from the same settings, and Play again keeps them. A room that empties and clears goes back to the defaults: 10 questions, 15 seconds, any category. Sending them with `start` would hide them from the others until the game began, and a new host would start from the defaults.
- The choices are fixed lists: 5, 10, 15 or 20 questions, and 10, 15, 20 or 30 seconds. The server accepts only those exact numbers. Times are in milliseconds, like `timeLeft`.
- The category is "any" or one of seven groups of Open Trivia DB categories: video games, film, TV and anime, music and theatre, science and nature, history and myth, general knowledge, and geography. Of the 24 categories in `data/questions.json`, 12 have fewer than 10 questions and 16 fewer than 20, so most couldn't fill a game on their own. Each group has at least 37, so even 20 questions fit; a test checks every category against the file for at least 20. Sports, books, comics, board games, vehicles, celebrities and art, 57 questions, come up only under "any". `game.ts` maps the groups, so the client bundle carries only the ids and labels.
- If a category ever has fewer questions than the count, for example after a fresh `pnpm questions`, the game plays all it has. A category with none would break `start`; the tests fail first, since they want at least 20 in each.
- The game stores its own time limit, which sets each deadline and the speed bonus: `500 + 500 × (time left ÷ time limit)`. So a correct answer still scores 500 to 1000 at any length.
- `question` gains `total` and `timeLimit`: the running game's question count and time, for "Question n of N" and the timer bar. A player who reloads mid-game gets them with the `question` they catch up on. `state.settings` is the next game's settings, which can differ.
- On the host's page the picked value shows straight away, before the server's `state` confirms it, since React's controlled `<select>` needs its value updated in `onChange` ([React docs](https://react.dev/reference/react-dom/components/select)). A `state` sent for something else in that moment can show the old value until the server's reply arrives.

2026-12-09: The settings gained a difficulty, Easy or Mixed, and a cleared room goes back to Easy with the other defaults ([D41](#d41-an-easy-or-mixed-difficulty-easy-by-default)).

2026-12-10: The difficulty goes again ([D45](#d45-hard-questions-count-double-and-easy-or-mixed-goes)), and the categories become "any", General knowledge, Video games, Film & TV and Football, from our own questions ([D44](#d44-our-own-questions-replace-open-trivia-db)). Settings saved before that are checked when the room loads them. Points become a tenth: `50 + 50 × (time left ÷ time limit)`, and double for hard questions.

## D36. A button copies the room link

2026-12-09

Copying the lobby link meant selecting it by hand. A Copy link button under it now copies it with `navigator.clipboard.writeText()`, which MDN marks Baseline "widely available" and which needs a secure context ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)). It shows "Copied!" for 2 seconds. If the write fails, for example with `NotAllowedError` or outside a secure context, a line says so and the link stays on screen.

- The device's share menu (`navigator.share`) was left out to keep it simple: MDN marks it "Limited availability", so it would need a check and a fallback to copying anyway.
- A QR code for friends in the same room would need a library or a hand-written encoder, so it waits too. The room code already shows large in the card's title, for typing on the home page.

## D37. The room's creator sees their lobby before the server answers

2026-12-09

After Create, the lobby showed only the title and the link until the server's first `state`. Then the player list, the settings and the Start button appeared at once, and on desktop the sidebar slid in beside the card and pushed it left. The tab that clicked Create already knows what that `state` will say: the room code, its own name, that it is host as the room's first seat, avatar colour 0 and the default settings. So it now draws that lobby straight away, and the server's `state` replaces it, usually with the same content.

- This follows the host's settings, which already show before the server confirms them ([D35](#d35-the-hosts-settings-live-in-the-lobby)). The server stays the owner of the room; the client only guesses what it will say.
- The "created" flag lives in React state in `App.tsx`. A reload, back or forward forgets it, so a tab returning to a room that others have joined never shows itself alone. `sessionStorage` was left out because it survives a reload, which is why `storage.ts` keeps the tab's nickname and token there. `history.state` was left out too: MDN says some browsers save it to disk ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/History/pushState)).
- `useOptimistic` was left out: React shows its value only while an Action runs ([React docs](https://react.dev/reference/react/useOptimistic)), and `state` arrives from the socket with no Action.
- `welcome` and `state` are separate messages. `welcome` also gives the stand-in the real id, so a render between them still shows this player as host.
- "Connecting…" stays hidden until `welcome`. It would otherwise show during the first connect and move the card when it goes, which is the jump this removes. It still shows for reconnects.
- Start and the settings now exist before the server knows this player. partysocket 1.3.0 sends messages queued while closed before its open handlers run, so ahead of `join`, and the room refuses them with "Only the host…". So `useRoom` holds the creator's messages until `welcome` and sends them then. Reconnects send as before: holding there too would fire a Start clicked during a long outage once it ends, which needs its own decision.
- The guess can be wrong for one message: if the random code hits a room in use, or if the server's cleaning changes the name, such as removing markup or extra spaces. The next `state` corrects it.
- The server sends `welcome` and then `state` for a join, so a settings change held until `welcome` reaches it after that `state`. The picker shows the default again until the server's reply, like the crossed `state` in [D35](#d35-the-hosts-settings-live-in-the-lobby).
- A name made only of markup, such as `<b></b>`, cleans to nothing. The server answers "Pick a nickname" and sends no `welcome`, so the stand-in lobby stays with that error and Start does nothing. Before, the lobby stayed empty with the same error.
- Joiners don't know the phase before `state`: a reload mid-game is in a question, not the lobby. So they wait one round trip as before. A short fade from the Animations item can soften that.

2026-12-09: The joiner's lobby now fades in its list, settings and Start when `state` arrives ([D38](#d38-short-css-animations-when-something-appears)). On desktop the sidebar still appears beside the card at the same moment and pushes it left.

2026-12-11: Superseded by [D46](#d46-create-and-join-wait-on-home-until-the-room-answers). The stand-in is gone: Create and Join wait on Home until the room's first `state`, then show the room whole.

## D38. Short CSS animations when something appears

2026-12-09

Every change of state was a jump, so a new question or a reveal was easy to miss. Now the moments that matter move, using CSS keyframe animations that play when an element appears:

- Screen changes: the card's contents fade in and rise 4 px over 200 ms. The white card stays still, so a reveal every few seconds doesn't flash. Each screen draws its own `Card`, so a new phase mounts it fresh and the fade plays with no extra code. A joiner's lobby fades in the player list, settings and Start when `state` arrives, which softens the round trip in [D37](#d37-the-rooms-creator-sees-their-lobby-before-the-server-answers).
- The reveal: the banner scales in from 90% with the spring easing, and the right answer grows to 104% and back once.
- Scores: in the reveal, the "+N" and the new score of each player who scored pop in. This follows the points scored, not a change seen between renders, because game screens remount the sidebar every phase.
- The lobby's list fades in new rows. Only the lobby: in the game the list remounts every phase, and every row would fade in again.
- The ✓ for an answer grows in, in the sidebar and on the strip.
- The timer bar turns `danger` for the last 5 seconds. It's a colour change, not motion, so it stays with reduced motion.

These stay instant: rows changing order in the sidebar, the away mark, players leaving, the title, the results rows and a wrong pick. Reordering needs each row's old position and leaving needs the old element kept on screen, which takes JavaScript or React's `<ViewTransition>`.

- `<ViewTransition>` is stable from React 19.3 ([release post](https://react.dev/blog/2026/09/09/react-19-3)), but it animates only updates inside a Transition, Suspense or `useDeferredValue` ([React docs](https://react.dev/reference/react/ViewTransition)). Every update here comes from the socket, so `useRoom` would have to wrap them all in `startTransition`, which marks them as not urgent, in a timed game. It can come later for the sidebar's reordering alone.
- Only transforms and opacity move, so the animations never shift the layout. The longest animation is 300 ms, half the button's 600 ms settle ([D13](#d13-tailwind-css-without-a-component-library)).
- Each animation is an `--animate-*` token in `@theme` with its keyframes, duration and easing, reusing `ease-settle` and `ease-spring`. The durations live in those tokens: every motion here is a keyframe animation, not a transition. Tailwind's docs list no theme namespace for `duration-*` ([Tailwind docs](https://tailwindcss.com/docs/transition-duration)), though the 4.3.5 source reads `--transition-duration-*` tokens, if a transition ever needs one.
- Every animation class has `motion-safe:`, so with reduced motion things appear without moving, as the buttons already do.

2026-12-11: The lobby no longer fills in after the card appears ([D46](#d46-create-and-join-wait-on-home-until-the-room-answers)), so its separate fade-in of the list, settings and Start went. The card's own fade covers it.

2026-12-11: Screens no longer draw their own card ([D47](#d47-the-room-keeps-one-card-across-phases)). The card's contents fade when its `screen` name changes, and player rows fade in on joining in every phase, since the sidebar stays mounted between phases.

## D39. Short generated sounds, on until muted

2026-12-09

Five short sounds mark your answer locking in, the reveal and the results, made with the Web Audio API in [`sound.ts`](../src/client/sound.ts):

- Lock-in: a click when your answer locks in.
- Right: two rising notes.
- Wrong: one low note that falls.
- Time's up: a dull double beep.
- Results: three rising notes when the final scores show.

Each note is a triangle wave with a short fade, at a quiet volume. The longest sound, the results, lasts 0.7 seconds. There's no background music and no tick in the last seconds: the bar already turns red at 5 seconds ([D38](#d38-short-css-animations-when-something-appears)), and a tick would repeat at the end of every question.

- Generated tones need no sound files, licence or credit line ([D34](#d34-the-question-credit-sits-under-every-card)), and add no downloads. Recorded sounds can replace them later inside `sound.ts`.
- Browsers start audio only after the player has interacted with the page, by clicking, tapping or pressing a key ([MDN autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)). Chrome says browsers don't yet agree on which events count, and suggests `click` ([Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)). So the page makes its `AudioContext` on the first `click` and calls `resume()` on any later click while it isn't running, which also brings it back after iOS Safari marks it `interrupted` in the background ([MDN `BaseAudioContext.state`](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)). The first tap is usually Create or Join, so nothing plays unasked.
- A sound plays only while the context is running. One asked for while a click's `resume()` is still pending plays if audio starts within 250 ms. Any other is skipped, and the page tries `resume()` once more, as MDN's iOS example does. So a page coming back from the background doesn't play stale sounds in a burst.
- Reveal and results sounds play when the phase changes, not when the message arrives. A reconnect resends the reveal ([D29](#d29-the-server-says-who-is-watching-and-what-each-answer-scored)) but not a new phase, so it stays quiet. Watchers get the results sound only, as they get no result banner. `revealResult` decides right, wrong or time's up for both the banner and the sound.
- Sound is on by default. A speaker button to the right of every screen's title mutes it, and localStorage remembers that per browser. Open tabs pick up a change made in another tab on their next reload. Turning sound on plays the click, so you hear that it works. Below `md` the title is padded on the button's side only: with padding on both sides, "Question 10 of 20" wraps at 375 px.
- `navigator.audioSession.type` stays at its default. The [Audio Session draft](https://w3c.github.io/audio-session/) gives an `AudioContext` the `ambient` type, which mixes with other audio, so by the draft a friend's music keeps playing. That wasn't tested. Whether the iPhone's silent switch mutes these sounds isn't covered by the docs read, and waits for a test on a real iPhone.
- Sounds ignore reduced-motion settings: they aren't motion, and the mute button covers players who want quiet.

## D40. Anlio runs on workers.dev

2026-12-09

Anlio is served at `https://anlio.<subdomain>.workers.dev`, the address every Worker gets on the account's workers.dev subdomain ([workers.dev docs](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)). `wrangler.jsonc` sets no `routes`.

- It costs nothing ([D1](#d1-run-everything-on-the-cloudflare-workers-free-plan)). A custom domain needs a domain on an active Cloudflare zone ([custom domains docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)), which means owning one.
- Cloudflare suggests workers.dev for personal and hobby projects, and routes or custom domains for production. Anlio is a game for friends.
- Browser Integrity Check runs on every workers.dev request and can't be turned off. Browsers pass; scripts with a library's default user agent can get error 1010.
- A custom domain can come later: a `routes` entry with `custom_domain: true`. The client needs no change, because `partysocket` connects to the host that served the page. Adding `routes` turns workers.dev off on the next deploy unless `workers_dev` is set.

## D41. An Easy or Mixed difficulty, Easy by default

2026-12-09

Friends found the questions too hard in the first test. The host now picks a difficulty in the lobby next to the other settings ([D35](#d35-the-hosts-settings-live-in-the-lobby)): Easy or Mixed. A new room starts on Easy. `settings` and `state.settings` gain `difficulty`, `"easy"` or `"mixed"`, and the server refuses any other value.

- Easy plays the category's easy questions. When there are fewer than the count, medium questions fill the rest, never hard ones, and the picked set is shuffled so the medium ones aren't all at the end. Easy questions alone can't fill a 20-question game in four of the seven groups, and not even the default 10 in Geography, which has 9. With medium ones every category has at least 26, so even 20 questions fit, and a test checks every category and difficulty against the file.
- Mixed plays every level, as games did before.
- No Medium or Hard choice. Of the seven groups, hard questions alone would fill a 20-question game only in Video games; in General knowledge, with 5 hard questions, a "hard" game would be mostly medium ones. Nobody asked for harder questions.
- Easy is the default because a Mixed default is the game friends found too hard.
- The levels are Open Trivia DB's. An easy video game question can still stump someone who doesn't play.
- More categories, and categories inside categories, were the other option. With 500 questions, 16 of the 24 Open Trivia DB categories have fewer than 20, so smaller categories need a new download, one category at a time. That is a Later item on the roadmap.
- The room stores the difficulty in the same `settings` key, so it adds no rows. Settings stored before this change get the default Easy when the room loads them.
- A tab that loaded the page before a deploy with this change shows no difficulty until it reloads. Read from the code, not tried: its host can still change the other settings, because the lobby sends back the whole settings object from the last `state`, difficulty included.

2026-12-09: Easy with "Any category" now plays only broad categories, from a bigger question file ([D42](#d42-easy-on-any-category-plays-only-broad-categories)).

2026-12-10: Superseded. Every game mixes in hard questions worth double, and the setting goes ([D45](#d45-hard-questions-count-double-and-easy-or-mixed-goes)).

## D42. Easy on "Any category" plays only broad categories

2026-12-09

Playing on Easy ([D41](#d41-an-easy-or-mixed-difficulty-easy-by-default)), the owner still found many questions hard. 99 of the 160 easy questions in the old file came from the entertainment, sports and celebrity categories, many about one game or show, such as the name of a dog in _Postal 2_. Now Easy with "Any category" plays only nine broad Open Trivia DB categories: General Knowledge, Geography, Science & Nature, History, Mythology, Art, Animals, Mathematics and Gadgets. `src/server/broad.ts` listed them, and the question script reads the same list.

- The script keeps its pass of 500 questions from any category and difficulty. Then, with a new session token, it asks `api_count.php` how many easy questions each broad category has and downloads them, at most 50 a call ([Open Trivia DB API](https://opentdb.com/api_config.php)). The count includes true/false questions, so those calls ask for every type and the script drops the true/false ones, as it drops any question without 3 wrong answers.
- The run on 2026-12-09 gave 951 questions, 503 of them easy and broad: General Knowledge 174, Geography 91, History 79, Science & Nature 70, Mathematics 22, Animals 19, Mythology 18, Art 16 and Gadgets 14. `wrangler deploy --dry-run` reports a total upload of 269.48 KiB, up from 172.04 KiB; the limit is 64 MiB.
- Politics stays out: both its easy questions in the old file were about US presidents. Computers stays out too: a question like "What language does Node.js use?" needs the topic.
- A group keeps its own questions on Easy. Picking Video games asks for video game questions. Every group but Music & theatre now has at least 30 easy questions, so Easy there plays only easy ones even in a 20-question game. Music & theatre, with 12, still fills up with medium ones.
- Sports, books, comics, board games, vehicles and celebrities belong to no group and aren't broad, so they now come up only on Mixed with "Any category".
- Mixed with "Any category" plays the whole file, where 610 of the 951 questions are easy, so it got easier too.
- The levels and categories are still Open Trivia DB's. In a sample of 30 easy broad questions, a few were still hard, such as who was behind the South Sea Bubble, and a test game asked "What is the name of the company in Lethal Company?", a video game question filed under General Knowledge. If Easy still feels hard, the next step is a hand-picked list.

2026-12-10: Superseded. Easy still felt hard and niche, so we write our own questions ([D44](#d44-our-own-questions-replace-open-trivia-db)).

## D43. A chat with only preset phrases and emojis

2026-12-10

Friends asked for a chat in the first test. Players pick from a fixed list instead of typing, so there is nothing to moderate and no text to clean: 12 phrases ("Hi!", "Ready!", "Good luck!", "Nice one!", "So close!", "GG", "Too easy", "Lucky guess", "Rigged!", "Big brain", "Skill issue", "Hurry up!") and 10 emojis (👍 😂 😮 🤔 🔥 🎉 🤡 💩 😈 ❤️). [protocol.ts](../src/shared/protocol.ts) holds the list, so both sides read the same ids and the client has the text.

- The client sends `chat {id}`. The server refuses an id that isn't in the list as an invalid message, and sends `chat {from, id}` to everyone, the sender included, with the sender's public id. No text goes either way.
- Chat works in every phase, questions included. A preset phrase can't give an answer away, and the reveal's 4 seconds is when people want to react.
- Watchers can't send. The phone strip and the results list only the game's players, so a watcher's message would have nowhere to show on a phone or in the results. The server drops their messages, and their own row doesn't open the picker. Everyone can chat again back in the lobby.
- One message per seat every 2 seconds. Faster ones are dropped without an error, like a late answer, and the picker's choices grey out for the same 2 seconds, so a player using the page never hits the limit. The server times it with `Date.now()`.
- You chat from yourself: your own row in the lobby's player list, the sidebar or the results, or your avatar on the phone strip, opens the picker beside it, with the phrases in two columns and the emojis in two rows. Card games do the same: in Hearthstone you tap or right-click your own portrait for an emote, which shows in a bubble beside it ([Hearthstone wiki](https://hearthstone.wiki.gg/wiki/emote)). Your avatar is on every room screen, so the picker needs no button of its own. Until a browser has sent its first message, your avatar carries a small chat badge, remembered in localStorage; the results, which have no avatars, mark your row with a chat icon.
- A message shows for 3 seconds where the sender already is, so nothing moves. An emoji takes the place of the initial in their avatar, as Google Meet shows a reaction on the sender's tile ([Meet help](https://support.google.com/meet/answer/13151720)). A phrase shows in a white speech bubble whose tail points at the avatar, over the start of their row or, on the phone strip, under the avatar and over the top of the title. The results' scores have no avatars, so emojis get a bubble there too. A new message from the same player replaces the old one. On phones the reveal shows it on the strip only, not again in its scores list. A bubble near the edge of the screen slides back inside its list, so the page never scrolls sideways, and its tail keeps pointing at the avatar. With 9 or more players on a phone, a bubble under the strip's first row covers part of the second row for its 3 seconds. Both pop in with `motion-safe:`, so with reduced motion they just appear ([D38](#d38-short-css-animations-when-something-appears)). Chat plays no sound, and screen readers don't announce messages.
- The emojis are plain text, drawn by each device's own emoji font, so friends see the designs of their own phone or computer. One set of bundled images, such as Noto's, under Apache 2.0 ([noto-emoji](https://github.com/googlefonts/noto-emoji)), would look the same everywhere, but needs the files and a licence notice.
- 2026-12-10, before the first commit: a round button fixed in the bottom right came first. It sat on top of Start game on a phone, and the spacer that let the page scroll clear of it made the desktop lobby scroll at 1024×768. Material Design keeps a floating action button for a screen's main action and warns that it can cover other touch targets ([Material Design](https://m1.material.io/components/buttons-floating-action-button.html)); chat isn't the main action here. A row of reactions in the card was the other option, but it would make every card taller and sit below Start game on a phone.
- Nothing is stored. Cloudflare doesn't charge for messages a Durable Object sends, and counts incoming ones as requests at 20 to 1 ([Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)). The limit keeps one player from flooding everyone's screen; it doesn't lower the bill, since a dropped message still arrived.
- The time of each seat's last message lives in memory. Hibernation resets in-memory state, after "a short period" with no events ([Cloudflare docs](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)), which the docs don't put a number on. By that reasoning, not tested: a room only sleeps after a quiet spell with no message from anyone, so a seat's limit is lost only once that seat has been quiet that long. If the spell is ever under 2 seconds, a player could send one message early after a sleep.

2026-12-11: The phrases' words moved to the client's language files, in English and Turkish, and [protocol.ts](../src/shared/protocol.ts) keeps only the ids ([D48](#d48-each-player-sees-their-own-language)).

## D44. Our own questions replace Open Trivia DB

2026-12-10

Even on Easy ([D42](#d42-easy-on-any-category-plays-only-broad-categories)), friends found the questions hard and niche: _Payday_ and _Dead Rising_ came up, Counter-Strike, GTA and FIFA hardly did. Open Trivia DB is open for anyone to add to, so its "easy" is whatever each contributor thought. We now write our own questions, and the owner approves each one.

- The level: someone who plays, watches or follows the subject knows the answer; someone who has only heard of it guesses. Subjects are mainstream and spread over many games, films and clubs. About 1 question in 5 is hard, the kind friends look up together afterwards. Some questions ask for the name or meaning behind something familiar, such as what "AWP" stands for. The owner set the level on sample questions: the main character or city of a famous game was too easy, the AWP's price or the C4 timer was right, and Rockstar North's old name was hard.
- How they're written: Claude drafts 15 at a time and checks every answer against a source, Wikipedia or the subject's own wiki, before the owner sees them. The owner approves, drops or changes each one. No answers that change over time, such as a current champion. The wording is our own, not copied from other quizzes.
- The categories: General knowledge, Video games, Film & TV and Football, about 45 questions each to start. "Any category" plays all four.
- The format: one file per category, `data/questions/<category>.json`, the file name being the category's id. Each entry has an id, a level and its text under `en`, so a Turkish `tr` can sit beside it later ([Roadmap](ROADMAP.md#later)):

  ```json
  {
    "id": "games-012",
    "level": "normal",
    "en": {
      "question": "What does \"AWP\" stand for?",
      "correct": "Arctic Warfare Police",
      "wrong": ["Arctic Warfare Precision", "Advanced Weapon Prototype", "Assault Weapon Precision"]
    }
  }
  ```

- Questions are up to 120 characters and answers up to 75, the limits Kahoot uses for its quiz questions ([Kahoot question types](https://support.kahoot.com/hc/articles/115002308428)).
- All at once: the game switches to our questions only once all four categories are written, and Open Trivia DB's questions, its download script and the credit under every card go in the same commit. Keeping some of them would bring the niche questions back under "Any category".
- A room doesn't repeat a question until it has played every question of that level in that category ([D45](#d45-hard-questions-count-double-and-easy-or-mixed-goes)). The played ids live under their own storage key: one row per game start, next to the roughly 175 a game writes. They go when the room empties and clears, so a new room the next day can repeat questions. A bigger bank is the fix for that, not more code.
- Only four-option questions. Kahoot also has true/false, typed answers, a slider for numbers and putting things in order ([Kahoot question types](https://support.kahoot.com/hc/articles/115002308428)). True/false is right half the time by luck, typed answers need typo handling, and the others need new screens. The owner doesn't want a new question type for now. bloob.io's trivia, which Anlio is modelled on, also plays multiple-choice questions ([bloob.io](https://bloob.io/trivia)).
- A line explaining the answer on the reveal was considered and dropped. The reveal lasts 4 seconds, and the owner prefers friends looking it up themselves.
- The licence: the CC BY-SA 4.0 credit goes with Open Trivia DB's questions. Our questions take whatever licence the owner picks for the repository ([Roadmap](ROADMAP.md#owner-decisions)). 2026-12-12: CC BY 4.0, with the code under MIT ([D49](#d49-mit-for-the-code-cc-by-40-for-the-questions)).

2026-12-11: A fifth category, Geography, with 45 questions written the same way. The geography questions already in General knowledge stay there.

2026-12-11: A sixth category, History, written the same way: mostly world history, with a few Ottoman and Turkish questions. The history questions already in General knowledge stay there.

2026-12-11: A seventh category, Tech & internet, written the same way: everyday tech, internet culture and inventions, with no programming or video games. The tech questions already in General knowledge stay there.

2026-12-11: The game reads a question's `tr` when it has one ([D48](#d48-each-player-sees-their-own-language)).

## D45. Hard questions count double, and Easy or Mixed goes

2026-12-10

With our own levels ([D44](#d44-our-own-questions-replace-open-trivia-db)), every game mixes in hard questions instead of the host picking a difficulty. This supersedes [D41](#d41-an-easy-or-mixed-difficulty-easy-by-default).

- Each game takes 1 hard question in 5, rounded: 1 in a 5-question game, 2 in 10, 3 in 15 and 4 in 20. They're shuffled in with the normal ones. Hard and normal questions each run their own round: a room doesn't repeat a hard question until it has played all of the category's hard ones, and the same for normal ones, so every game gets its share of hard ones. A round that runs out takes what is left of it first, then starts over. "Any category" shares the played ids with the four categories, so when it starts a level over, that level starts over in each of them too. One round per category was the other option, as first written here; near the end of a round a game could get more or fewer hard questions than 1 in 5.
- Points are a tenth of what they were: a right answer scores `50 + 50 × (time left ÷ time limit)`, rounded, so 50 to 100. The owner found the old totals too big. A point is still worth about 0.3 seconds of speed on a 15-second question, so speed keeps counting; a hundredth (5 to 10) would make it 3 seconds, and quick answers would mostly tie.
- A hard question scores double: 100 to 200, with the same speed bonus. A hard question then feels worth the risk, and one that most players miss can still change the scores. Kahoot lets each question be worth standard, double or no points ([Kahoot question types](https://support.kahoot.com/hc/articles/115002308428)).
- The question screen marks a hard question "×2", so players know before they answer. `question` gains a field for it. A game saved mid-question before the deploy has no such field, so its questions count as normal. Its earlier questions scored 500 to 1,000 and the rest score 50 to 100; a deploy mid-game should be rare, so nothing evens that out.
- The lobby loses its difficulty choice, and `settings` and `state` lose `difficulty`. A tab that loaded the page before the deploy still sends it until it reloads, and the server ignores the extra field. Saved settings are checked when the room loads them, and a category that no longer exists falls back to "Any category".
- The best possible game is 1,200 points with 10 questions and 2,400 with 20, so scores stay within the four digits the score lists already fit ([Roadmap](ROADMAP.md#milestone-5-ship)).

2026-12-23: In the game where a level runs out, a repeat can come before that level's last new questions, because the game's questions are shuffled together. We keep that order. New ones first would ask the same questions but put the repeats at the end, where the lead is decided.

## D46. Create and Join wait on Home until the room answers

2026-12-11

This supersedes [D37](#d37-the-rooms-creator-sees-their-lobby-before-the-server-answers). Its stand-in lobby made the creator's lobby instant, but the client had to guess what the server would say: a made-up player, Start and settings held until `welcome`, a held setting jumping back to the default, and a lobby stuck with "Pick a nickname" for a name the server cleans to nothing. Joiners took another path: a card with the title and link, filled in one round trip later. Now both wait on Home, and the room appears whole when the server's first `state` arrives. The owner asked for this.

- Create and Join push their button in straight away and lock the form, so a second click or Enter does nothing. NN/g says to give feedback at once, to show a progress indicator for anything over about 1 second, and not to use a looping animation under 1 second, because it flashes by and worries people ([NN/g](https://www.nngroup.com/articles/progress-indicators/)). So the label turns into a spinner only after 1 second, and the button keeps its size. React's docs also keep the current screen and show the pending state in the button that was clicked, instead of swapping the screen for a spinner ([React docs](https://react.dev/reference/react/useTransition)). `useTransition` itself isn't used: the room's state comes from the socket, not from an Action.
- After 10 seconds, "Still connecting…" and a Cancel button show. partysocket 1.3.0 keeps retrying: by default it waits up to 4 seconds for a connection, then 3 seconds before the first retry, each wait after that 1.3 times longer up to 10 seconds, with no limit on tries. That is what its code does (`dist/ws.js`); its README lists 1 to 5 seconds for the first wait. A fixed timeout could stop a retry that was about to work, so the player decides. 10 seconds is NN/g's limit for keeping someone's attention ([NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)). Cancel closes the socket.
- The URL and the remembered nickname change when the room is ready, not on the click. Home keeps its layout while it waits, and a name the server refused isn't remembered.
- If the room refuses the join before its first `state`, Home shows why under the form and the buttons come back: "Room ABCD is full…" for close code 4002, or the server's `error`, such as "Pick a nickname". Before, a full room replaced the page and a refused name left a lobby stuck on the error.
- A tab that opens a room's URL with a nickname for this tab, on a reload, back or forward, has no button to press. It shows only the background, then, if the wait passes 1 second, a card with the room's title and a spinner, and the same Cancel after 10 seconds, which goes to Home's Join form for that room. Before, it showed the lobby card first, even during a game.
- `App` keeps Home on screen and mounts `Room` beside it, so Home keeps what was typed. `Room` draws nothing until its first `state`. `useRoom` calls the ready and failure callbacks from the socket's message handler, and React 18 and later batch the updates from one native event into one render ([React blog](https://react.dev/blog/2022/03/29/react-v18)), so Home goes and the room appears in the same render.
- Every back or forward mounts `Room` afresh and waits for a new first `state`, like a reload.
- The spinner turns only with `motion-safe:`, like the other animations ([D38](#d38-short-css-animations-when-something-appears)). With reduced motion it stands still, and after 10 seconds the words say what is happening. It loops once a second, Tailwind's `animate-spin`, which D38's 300 ms limit for animations that play once doesn't cover.
- The cost: the creator now waits one round trip on Home instead of seeing an instant lobby. On localhost that took about 50 ms. It hasn't been measured on workers.dev.
- The browser still makes the room code. If the code hits a room in use, the creator joins that room, as before; with D37 they first saw a lobby where they were the host. A code made by the server would fix it, at the cost of an HTTP round trip before the socket. With 24⁴ = 331,776 codes, it waits.

2026-12-11: Two fixes. Home now fills in this tab's nickname when the tab has one, and the browser's last one otherwise, as [D7](#d7-nicknames-are-remembered-in-the-browser) meant for new tabs. Before, Cancel on the rejoin screen could fill in another tab's name and take this tab's seat back under it. And when a wait fails or is cancelled, keyboard focus goes back to the button that started it, since locking the form can drop it.

2026-12-12: The server now makes the room code and checks that the room isn't in use, so Create no longer lands in someone else's room ([D51](#d51-the-server-makes-every-room-code)).

## D47. The room keeps one card across phases

2026-12-11

Each game screen drew its own `Card`, so every phase change rebuilt the card, the sidebar and the phone strip: React resets everything inside a spot when a different component renders there ([React docs](https://react.dev/learn/preserving-and-resetting-state)). Whatever animates on mount played again, so a chat bubble or emoji still showing popped in a second time at each phase change. An open chat picker closed, and focus on your own row was lost. [D38](#d38-short-css-animations-when-something-appears) worked around it for player rows and score pops; the chat came later ([D43](#d43-a-chat-with-only-preset-phrases-and-emojis)) and wasn't covered. The owner saw the bubbles.

- `Room` draws one `Card` for every phase, and each screen returns only what goes inside it. Next.js layouts work the same way: shared between pages, they keep their state when you move between them ([Next.js docs](https://nextjs.org/docs/app/getting-started/layouts-and-pages)). `Room` picks the title, and which screens get the sidebar (lobby, questions, reveals) and the strip (questions, reveals), in one place instead of in each screen ([D32](#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)).
- `Card` takes a `screen` name and keys its contents by it, so they still fade in when the screen changes. `Room` passes the screen it draws, which isn't always the phase: until a question's message arrives, the lobby still shows.
- The sidebar and the strip now stay through the lobby, the questions and the reveals. A bubble keeps its place in its animation, and an open picker stays open. At a reveal the sidebar re-sorts by score; React 19.3.1 moves rows with `insertBefore` (react-dom has no `moveBefore`), and in Chrome a moved row keeps its running animations but loses keyboard focus. So focus on your own row survives a phase change unless the row moves. The results have no sidebar, so Play again builds it fresh.
- On phones the lobby's player list is part of the card, so a picker opened there still closes when the game starts and the strip takes over.
- The chat picker no longer lays a layer over the page. A press outside it, except on the button that opened it, closes it and still reaches what was pressed, so a tap on an answer answers. Kept open from a reveal, the old layer would have eaten the first tap of the next question, and it already did within a question. MDN describes non-modal popovers the same way: the rest of the page stays usable ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)). A pick or Escape puts focus back on the opener; a press elsewhere leaves focus where it lands. The `popover` attribute itself was left out: it shows in the top layer, so keeping it beside the row would need anchor positioning.
- Player rows fade in when someone joins, in every phase. The lobby-only rule was there because the game screens rebuilt the list. Score pops still follow the points scored.

## D48. Each player sees their own language

2026-12-11

The owner asked for Turkish. Friends who play together can prefer different languages, so each player picks their own, as the roadmap's Later item said, and a room mixes them.

- Every `question` carries the English and, when the question has one, a `tr` copy: `{text, options}` with the options in the same shuffled order. The client shows its own. The correct index still comes only in the reveal, and it holds for both, since the order is the same. A per-player send was the other option: the server would need each player's language and one send per socket. Sending both costs a few hundred bytes per question, and switching mid-question needs no round trip.
- `tr` is optional. `text` and `options` stay English, so a tab loaded before this change reads them as before, a game saved mid-question before the deploy plays on in English, and a question without a translation shows in English to Turkish players.
- The server sends no words. `error` carries a code, such as `nicknameRequired`, and the client has the words, as the chat already sent ids ([D43](#d43-a-chat-with-only-preset-phrases-and-emojis)). Category labels and chat phrases moved from [protocol.ts](../src/shared/protocol.ts) to the client. A tab loaded before the deploy shows an empty error until it reloads.
- No i18n library. The words live in two typed files, [en.ts](../src/client/i18n/en.ts) and [tr.ts](../src/client/i18n/tr.ts); TypeScript makes `tr` have every key `en` has, and words that take a value, like `Question 3 of 10`, are functions. `useLang()` gives a component the words and the language. Turkish needs almost no plural handling: a noun stays singular after a number ("10 soru"), and `Intl.PluralRules` gives Turkish the same `one` and `other` as English. A library starts to pay off with more languages or translators on a platform.
- Sentences with a player's name put the name first ("Ana oyunu başlatacak", "Ana will start the game"), so no suffix has to follow the name's vowels.
- The language: the one picked in this browser, from localStorage, else the first of the browser's languages that Anlio has, else English. `<html lang>` follows it.
- The switch is a globe button on Home, beside the mute button, naming the other language in its own words: "Türkçe" or "English". Rooms don't have it. bloob.io puts an "EN ▾" select at the top left of its welcome card ([bloob.io](https://bloob.io/)), and Gartic Phone a "🌐 EN" button at the top left of its home panel ([Gartic Phone](https://garticphone.com/)), both seen on their home screens. W3C advises plain links over a dropdown for a handful of languages, near the top, and each language named in itself ([W3C](https://www.w3.org/International/questions/qa-navigation-select)). Every screen was the other option, but room titles like "Question 10 of 20" would lose about 100 px at 375 px.
- Fredoka keeps ğ, Ğ, ş, Ş and İ in its `latin-ext` file, which loads only when such a letter shows, so the page preloads it too: 4.5 KiB. ı and the other Turkish letters are in the `latin` file.
- An avatar's initial is uppercased in the reader's language, so "ilker" shows İ in Turkish and I in English. The name's own language is unknown.
- The questions are translated separately, by the owner ([Roadmap](ROADMAP.md#milestone-8-turkish)). The bank test checks each `tr` like `en`: 3 different wrong answers and the same length limits.

## D49. MIT for the code, CC BY 4.0 for the questions

2026-12-12

The repository is public, and without a licence the code is all rights reserved. [`LICENSE`](../LICENSE) puts the code under MIT, and [`data/questions/LICENSE`](../data/questions/LICENSE) puts the questions, English and Turkish, under CC BY 4.0. The holder is Meenic, from 2026, the year of the first commit.

- Code under MIT: a fork keeps the copyright and licence notice and nothing else ([choosealicense.com](https://choosealicense.com/licenses/mit/)). Apache 2.0 adds a patent grant, marking changed files and NOTICE-file handling ([choosealicense.com](https://choosealicense.com/licenses/apache-2.0/)), more than a game for friends needs. AGPL 3.0 makes anyone who hosts a modified copy offer its source to its users, section 13 ([choosealicense.com](https://choosealicense.com/licenses/agpl-3.0/)). It is the one licence here that stops a closed hosted fork, and it asks more of friends who just want to tweak and host the game. The owner picked MIT.
- Questions under CC BY 4.0: Creative Commons recommends against its licences for software and says they can be used on databases ([CC FAQ](https://creativecommons.org/faq/)), and choosealicense.com lists CC BY 4.0 for data and media ([non-software](https://choosealicense.com/non-software/)). The licence covers our wording and our choice of questions. Facts are not subject to copyright (same FAQ), so a fork stays free to write its own question about the same fact. A fork that shares the questions must name the creator, link the licence and say if it changed them. Section 3(a)(2) lets it do so "in any reasonable manner based on the medium, means, and context", and a link to a page with the details can be enough ([legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en)). The attribution line is in [`data/README.md`](../data/README.md#licence).
- Not CC BY-SA 4.0: a fork's changed question sets would have to stay BY-SA (section 3(b) of the [legal code](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en)). That is the rule the game dropped with Open Trivia DB ([D44](#d44-our-own-questions-replace-open-trivia-db)). Not CC0: it asks for no credit. Not MIT for the questions: its text talks about "the Software".
- Two licence files. Licensee, which GitHub uses, scores the files "in the project's root" and returns no licence for the project when it has several matches that don't all match one well-known licence ([Licensee docs](https://github.com/licensee/licensee/blob/main/docs/what-we-look-at.md)). GitHub's advice is to keep `LICENSE` simple and note any complexity in the README ([GitHub docs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository)). So the root has only the MIT file, and the CC BY text sits beside the questions. The README names both.
- `package.json` gets `"license": "MIT"`, an SPDX id ([npm docs](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#license)). `"private": true` stays.
- The root `LICENSE` covers every file except `data/questions/`, and the README says so. Dependencies keep their own licences.
- The game shows no credit for the questions. A hosted fork that shows them gives the credit itself.

## D50. The reveal shows who picked each option

2026-12-12

The owner asked to see who picked what. The reveal showed only your own pick, and score rows have no right or wrong mark ([D30](#d30-the-reveal-says-right-or-wrong-with-an-icon-words-and-colour)). Each option in the reveal now shows the small avatars of the players who picked it.

- How others do it: Telegram polls can show who voted next to each option, and can hide results until time runs out ([Telegram blog](https://telegram.org/blog/ai-editor-mighty-polls-and-more)); its screenshot shows the count and overlapping avatars at the end of each option: three avatars for 4 votes, two for 2. Fibbage runs through the lies players picked "along with who guessed them" ([Windows Central](https://www.windowscentral.com/fibbage-xbox-one-review)). Kahoot, made for classrooms, shows only how many chose each option ([Kahoot help](https://support.kahoot.com/hc/en-us/articles/360039900153-Tips-for-hosting-a-live-game)). A room holds at most 12 friends, so Anlio shows who, like the games for friends.
- Client only. `reveal.answersByPlayer` already holds every pick, and picks stay hidden until the reveal, as the correct answer does.
- 24 px avatars with a white ring, overlapping by 8 px, at the end of the option. They are shorter than the option's text line, so options with one line of text stay 44 px tall. Up to 4 avatars show; from 5 pickers, 3 avatars and "+N". Showing every avatar and wrapping would make a full room's reveal taller on phones.
- Most points first, so on the right answer the fastest comes first; ties in seat order. Your own avatar is in the list like the others, with no "you" ring: the banner and ✗ already show your pick, and that ring is made for the night background.
- Both sides of an option take the stack's width, so its text stays centred like the options without avatars. Centring on what was left after the stack moved their text off the others: about 16 px with 1 avatar, as seen at 375 px, and by the widths up to 40 px with 4 (a 72 px stack and its 8 px gap on one side only). The cost is room for the text: with 4 avatars at 375 px, "Ubisoft Montreal" takes two lines.
- A player who leaves mid-game keeps their seat until the game ends: seats are only dropped when a game starts and on Play again. So everyone who answered shows. `pickersByOption` skips an id without a seat anyway.
- Watchers see the avatars too. Screen readers get "(picked by Ana, Bo, and Cy)" from `Intl.ListFormat` in the reader's language; the avatars are hidden from them.

## D51. The server makes every room code

2026-12-12

Anyone could type a code like PIZZA into Join and get a new room with themselves as host. A Durable Object is created the first time something reaches its name, and the room seated whoever came. The owner asked that nobody can pick a room's code. Now only the server makes codes, and a room lets players in only after the Worker has handed its code out.

- Create sends `POST /parties/new`. The Worker picks 4 random letters without I or O ([codes.ts](../src/server/codes.ts)) and calls `claim()` on that room over Durable Object RPC. A room with seats or an earlier claim says no, and the Worker tries another code, 5 times at most, then answers 503. A room that says yes stores `claimed` and sets the 2-minute clearing alarm, so a code nobody joins goes away. The client then joins the code it got, as before.
- Durable Object RPC needs a class that extends `DurableObject`, and Cloudflare recommends it from compatibility date 2024-04-03 ([Cloudflare docs](https://developers.cloudflare.com/durable-objects/best-practices/create-durable-object-stubs-and-send-requests/)). PartyServer's `Server` extends it, and ours is dated 2026-12-08. The Worker uses the namespace's `getByName()`, not PartyServer's `getServerByName()`, which first makes a `setName` call to run `onStart()` (read in its `dist/index.js`): one Durable Object request per try instead of two. A method called over RPC skips `onStart()`, so `claim()` reads storage itself.
- A room with no seats and no claim answers any message by closing the socket with 4003. It also deletes the record PartyServer writes when a room starts (`__ps_name`), so a guessed code leaves nothing stored. The client doesn't reconnect after 4003. Before the room's first `state`, Home shows "Room ABCD doesn't exist" with a link to a new room. A room that cleared while this tab was away shows the same in a card.
- The refusal is in `onMessage`, not `onConnect`. PartyServer calls `onConnect` before it returns the 101 response. Tried locally: a raw WebSocket closed there saw no close within 2 seconds, and the `join` it had sent was still handled and took a seat.
- Rooms in use when this deploys have seats but no `claimed` key, so seats count as a claim.
- A tab loaded before the deploy still makes its own code on Create. Its room closes it with 4003, which that page doesn't know, so it retries behind "Still connecting…" until Cancel or a reload. Read from the code, not tried.
- The path sits under `/parties/*`, which already runs the Worker first ([D4](#d4-worker-code-runs-only-for-room-traffic)). The Worker answers it before PartyServer's router, which only matches `/parties/<party>/<room>`, so it can't clash with a room. Anything but POST gets 405.
- The cost: Create waits for one HTTP request before the socket, and adds one Worker request and one Durable Object request. The Free plan allows 100,000 Durable Object requests a day ([Cloudflare pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)). A guessed code leaves nothing stored.
- What it doesn't stop: a script can call `/parties/new` over and over for rooms with codes it didn't choose, each cleared after 2 minutes. And a code in use can still be guessed: with one room open, 1 in 331,776 per try. Rate limits or longer codes would be their own items.

## D52. More games share one room, picked in the lobby

2026-12-13

The owner wants games besides trivia one day. Each game becomes a module inside the one Room Durable Object, and the host picks the game in the lobby. Friends switch games on the same link, keeping their seats, names, host and chat. Nothing is built until the owner picks the second game ([roadmap](ROADMAP.md#milestone-9-more-games)). Discussed on 2026-12-11.

- How others do it: bloob.io lists its games, each on its own page such as `/trivia`. Its game night guide says to pick a game, start a private one and share its link, and that "Bir tur bitince sıradaki oyunu seçebilirsin": you can pick the next game when a round ends ([bloob.io](https://bloob.io/virtual-game-night)). Whether the link stays the same was not checked.
- Not one Durable Object per game. PartyServer routes `/parties/:server/:name` (its README), so `/parties/draw/ABCD` could sit beside `/parties/room/ABCD` without a new code. But they would be two objects: switching games would reconnect everyone, seats and host would start over, and each game would need its own binding in `wrangler.jsonc`.
- The room keeps seats, host, settings, chat, the lobby, the alarm and the cleanup. A game module brings its settings and their checks, starts a game, handles its intents and its alarm, says when the game's next deadline is, reacts when players leave, gives each player's status for the player list (playing, answered, score), and catches up a player who joins mid-game.
- A module returns the messages to send, to everyone or to one player, not a snapshot per player. The client counts on a phase's message arriving before the `state` that enters it ([Room.tsx](../src/client/Room.tsx)), so the room's messages stay as they are. "Send the correct index only in the reveal" becomes "each player gets only what they may see". boardgame.io does the same with `playerView`, which strips from the game state what a given player may not see ([boardgame.io docs](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/secret-state.md)).
- The game stays one storage key, `game` ([D27](#d27-the-game-is-one-storage-key)), with a `kind` field, since only one game runs at a time. Settings gain `game`. A stored game or settings without them loads as trivia, since rooms are live when it deploys. Trivia keeps its `played` key.
- One alarm still works. A Durable Object can "schedule a single alarm at a time" ([Cloudflare docs](https://developers.cloudflare.com/durable-objects/api/alarms/)), so a game has one deadline at a time, shared with the room's cleanup as today.
- Scores start at 0 each game, as they do now.
- The picker is in the lobby, not on Home: the group sees the choice change and decides together, instead of the creator alone before anyone joins. Game cards on Home can come once there are 3 or more games, each creating a room with its game already picked.
- What fits: games where each player sends a few messages per round, timed by the alarm and scored on the server. A stream of input, like drawing, needs a cost estimate first, counting one request per incoming message ([limits](ARCHITECTURE.md#limits-we-design-around)). Fast real-time games don't fit. Games where players type their own text, like writing fake answers or making words from a letter grid, break [D48](#d48-each-player-sees-their-own-language) in a mixed room: a Turkish player's text can't be shown in English.
- Ideas, cheapest first: Closest number ("How tall is the Eiffel Tower in metres?", points by distance; reuses most of trivia), Emoji puzzles (guess a film or place from emojis, 4 options), Most likely to (everyone votes for a player in the room), Map pin (tap the place on a map), Imposter word (all but one player get the same secret word, describe it on the call, then vote; the first game with a secret for one player), turn-based board games for 2 with the rest watching, and drawing and guessing (see the cost above). Claude's pick for the second game is Closest number, the cheapest way to prove the split and the picker. The owner hasn't chosen.

2026-12-13: More ideas, and what each needs from the room. The owner hasn't chosen yet.

- A this-or-that bracket, like uwufufu's "World Cup": two options at a time, everyone picks, and half are knocked out each round until one is left. uwufufu also has "Winner Stays", where the winner meets the next challenger. In its multiplayer "the majority decides" (a [bracket's setup page](https://www.uwufufu.com/worldcup/trkiyede-oynam-yabanclar-mrtsngr/setup?mode=multiplayer)). A preference has no right answer, so Anlio would give points for picking with the majority; the reveal already shows who picked what ([D50](#d50-the-reveal-shows-who-picked-each-option)). The lists are ours, in text and emoji, approved like the questions ([D44](#d44-our-own-questions-replace-open-trivia-db)): uwufufu's are made by users, with an NSFW switch.
- Higher or Lower: which of two has the higher number. [The Higher Lower Game](https://www.higherlowergame.com/) asks which gets Googled more, with Classic, Beat The Clock and an Elimination mode in early access. In a group, a wrong answer knocks you out or ends your streak.
- Would you rather, as on [Either](https://either.io/), is the bracket's loop with no knockout, so it belongs in the bracket game, not a game of its own. uwufufu's "Who Dat Is" ("Name who is in the picture") is out: it needs pictures of real people and characters, which we'd need the rights to use. Whether its answers are typed or picked wasn't checked.
- Blackjack, as on [bloob.io](https://bloob.io/blackjack): each player against the dealer, for points, with house rules and "everyone playing at the same time" as one of its turn orders. With everyone at once, all 12 seats play, a round is one deadline, and one player can start alone ([D22](#d22-one-player-can-start-a-game)). Anlio would deal every player's hand face up and keep the dealer's second card hidden from everyone until the dealer's turn (bloob.io makes showing it a house rule), so messages still go to all. Chips are the score and are never bought. A first version has hit, stand and double, and the dealer stands on 17. The deck is shuffled with `crypto.getRandomValues`, like room codes, not `Math.random` as trivia does. About 300 to 350 rows written for 12 players over 10 rounds, an estimate.
- Battleship, as on [bloob.io](https://bloob.io/battleship), named "Amiral Battı" in Turkish; whether "Battleship" is a trademark wasn't checked. Its page calls it head-to-head and gives no player count, so a 12-seat room needs a way to pick the two players, and playing alone would need a bot. Two grids side by side would be too small in the 388 px card, so phones switch between them.

What each game needs beyond the split:

|                          | Who plays | Turns | Sends to one player |
| ------------------------ | --------- | ----- | ------------------- |
| This-or-that bracket     |           |       |                     |
| Blackjack, all at once   |           |       |                     |
| Blackjack, in turn order |           | ✓     |                     |
| Battleship               | ✓         | ✓     | ✓                   |

- Who plays: today every seat plays. Seats left out of a game already show as watching, since `watching` means "seated but not in this game".
- Turns: the player list's `answered` becomes "has acted" plus whose turn it is, and the phase's deadline becomes the turn's. A player away when their turn runs out gets a default move: stand in Blackjack, skip in Battleship. [D25](#d25-a-question-ends-when-everyone-has-answered)'s early end becomes "everyone who must act has acted".
- Sends to one player: today only `welcome`, `error` and catch-up go to one socket. PartyServer sets a connection's tags from the connect request, before `onConnect` (its `dist/index.js`), and so before `join` says whose socket it is. So a send to one player loops over the open connections and matches the id, as `join` does. Catch-up becomes per player: your own fleet after a reload, neither fleet for watchers.

Claude's order is now the bracket second, Blackjack with everyone at once third and Battleship last: each needs less from the room than the one after it. The bracket replaces Closest number as the pick for the second game, since it tests the split with a different flow and Closest number mostly repeats trivia.

2026-12-14: The owner picked Blackjack, with everyone playing at once, as the second game, and the bracket as the third. Blackjack needs no new content, and like the bracket it needs nothing from the room beyond the split. Unlike trivia, a player can act several times in a round, hitting until they stand, so a player's ✓ means "done" (stood, bust or doubled), and a round ends early once every connected player is done. A player still playing at the deadline stands.

## D53. Blackjack's rules

2026-12-14

Blackjack is the second game ([D52](#d52-more-games-share-one-room-picked-in-the-lobby)). Everyone plays their own hand against the dealer at the same time, for chips that are the score. The owner picked the rules below from Claude's recommendations.

- Every player starts each game with 1,000 chips and bets 100 a hand, or all they have when that's less. A player with no chips sits out the rest of the game, marked done. A fixed bet keeps each round one phase; a picked bet would need a betting phase every round and about 14 more rows written per round with 12 players. bloob.io plays for points by default, 5 for a won hand, and its "Bet only" preset gives everyone 25 points to bet ([bloob.io](https://bloob.io/articles/blackjack-rules)).
- The moves are hit, stand and double. Double takes one more card and stands, only on the first two cards and only with chips to cover twice the bet. A hand that reaches 21 stands by itself. Split, insurance and surrender wait.
- A win pays 1:1 and a natural blackjack 3:2, rounded down: 150 on 100. A natural ends that player's turn at the deal. On bloob.io a natural is an ordinary 21 unless a lobby setting turns it on.
- The dealer stands on every 17, soft ones included, as bloob.io does by default. The dealer peeks: with a blackjack, the round goes straight to the dealer's turn, so nobody doubles into a hidden one.
- Each round shuffles a fresh shoe of 2 decks, bloob.io's default, with Fisher–Yates and `crypto.getRandomValues` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues)). A 32-bit value past the last whole multiple of the range is drawn again, so no card is likelier than another. A shoe that runs out mid-round shuffles a new one; 13 hands of 3 cards use 39 of its 104.
- Chips change only on the dealer's turn, by what each hand won or lost, so the scores don't drop at the deal and come back.
- A player who is away is dealt in like everyone else, and their hand stands when play ends, as D52's notes say for a player still playing at the deadline. Their chips can still change while they're gone.
- The host picks 5, 10, 15 or 20 rounds, 10 by default like bloob.io, and 10, 15, 20 or 30 seconds for each round's play, 20 by default. A round ends early once every connected player is done, and a hand still playing at the deadline stands (D52's notes). The dealer's turn then shows for 5 seconds.
- One message, `table`, carries the whole table to everyone on each change: every hand, the dealer's face-up card, and on the dealer's turn all the dealer's cards and each player's result. The hidden card stays on the server until then.
- The game picker is a segmented control above the game's settings, one segment per game with its icon over its name. Material Design gives segmented buttons 2 to 5 choices, with labels that don't wrap ([Material 3](https://m3.material.io/components/segmented-buttons/guidelines)); it now points to connected button groups for the same job. Everyone else sees one line, such as "Blackjack · 10 rounds · 20 s each". Switching games sends that game's settings as this page last saw them, else its defaults.
- In Turkish the game stays "Blackjack", as on bloob.io's Turkish pages, with "Krupiye" for the dealer, "fiş" for chips, and bloob.io's "Kart çek", "Dur" and "İkiye katla" for the moves. Trivia is "Bilgi yarışması", bloob.io's name for it.
- Double sits on its own row under Hit and Stand: "İkiye katla" doesn't fit a third of the card on one line.
- A round writes the game once per move, plus the game and its alarm at the deal and an alarm when play ends: about 2 rows per player and 3 more. With 12 players making 2 moves each, that is 27 a round and about 270 over 10 rounds, or about 290 with the seats and settings, under D52's estimate of 300 to 350.

2026-12-14: Another player's move could unlock Hit while the first tap was still on its way. Each move now carries the hand size the player saw. The Room ignores a move if that size has changed. Every accepted move either adds a card or ends the hand, so this needs no extra counter or write. The page waits for its own hand to change. After a drop it waits for the new connection's welcome and table, since PartySocket 1.3.0 sends queued messages before the page can rejoin.

2026-12-14: [D54](#d54-blackjack-betting-and-table-pacing) revises the fixed bet, away hands, instant deal and dealer display, layout and cost estimate as each [redesign step](ROADMAP.md#blackjack-redesign) lands.

## D54. Blackjack betting and table pacing

2026-12-14

The owner approved the [five steps](ROADMAP.md#blackjack-redesign). All five are built. [Development](DEVELOPMENT.md#what-works-today) says what works now. Keep [D53's other rules](#d53-blackjacks-rules). The sketches and timings are starting points to try with friends.

Give the deal, each decision and the payout room to happen in order. Even a player who gets a natural should see the hand arrive. Keep everyone playing at once, from a solo game to twelve friends.

These ideas come from other games' published rules and screenshots. We didn't time their live games.

- [bloob.io](https://bloob.io/blackjack) offers simultaneous play. Its [table](https://bloob.io/img/games/shots/BLACKJACK.webp) has overlapping cards, a deck, totals beside hands and a clear bust mark.
- [BlackjackInfo](https://www.blackjackinfo.com/online-blackjack/multiplayer-blackjack-game/) lets players build a bet with chips and confirm it. Everyone ready ends the ten-second wait early. Miss a bet and you miss that hand.
- [House21](https://www.house21.app/) has Rebet. Its [table](https://www.house21.app/screens/blackjack.webp) keeps chips, totals and action labels close to each hand.
- [Ping44](https://ping44.com/blackjack) gives everyone the same play clock and skips dealer draws when everyone busts. Keep Anlio's dealer peek.

### Betting with friends

Keep the lobby game picker, the host's 5, 10, 15 or 20 rounds and 10, 15, 20 or 30 seconds of play. The defaults stay 10 rounds and 20 seconds. Explain the start balance, choosing a bet, blackjack paying 3:2 and standing on 17 under the settings. An optional “How to play” can explain soft hands, Double, limits and pushes.

Everyone starts each game with 1,000 fictional chips. Chips have no cash value. The final chip ranking stays on Results until the host picks Play again, which takes the room back to the lobby.

- Give everyone 12 seconds together to bet, separate from play. Show the balance, tentative stake, time left and ready count. Start with 100 selected when affordable. Later, suggest the previous opening bet if still affordable. The button shows the amount, such as **Bet 150**. Only pressing it commits those chips.
- Tap 10, 50, 100 or 250 to add chips. Clear empties the selection. Repeat restores the previous confirmed opening stake, before any Double. Max selects the highest legal amount. Keep all edits local until confirmation. Show a chip stack when the Room confirms the bet.
- Bet 10 to 500 in steps of 10, up to the balance. Allow the exact remaining balance when it fits under the cap, even below 10 or off the step. With 37 chips the choices are 10, 20, 30 and 37. With 505 the maximum is 500. The cap keeps a single opening loss from wiping out a new player.
- Double is legal on the first two cards of a playing hand with enough chips to cover twice the stake. The 500 cap applies to the opening bet. Double draws exactly one card, then stands or busts. Show the new stake. A doubled 150 risks 300.
- Change the balance once at settlement. A win adds the stake, a loss subtracts it, a push changes nothing. A natural earns 3:2 rounded down to whole chips. On 150 that's +225. On 37 it's +55.

| What happens                                  | What the Room does                                                                                                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everyone eligible and connected has confirmed | Close betting early. Check after a confirmation and when someone leaves. A confirmed bet is final.                                                                                  |
| Someone misses the deadline                   | Sit them out for this round with the balance unchanged. Make that visible. A leader could do this on purpose. We accept that trade-off for friends.                                 |
| Nobody confirms by the deadline               | Count the round and skip the deal. Move to the next betting window or results.                                                                                                      |
| A player leaves before confirming             | Don't wait on them or bet for them. They can confirm if they come back while betting is still open.                                                                                 |
| A player leaves after confirming              | Keep the bet and hand. Let them resume if play is still open. Otherwise stand an unfinished hand when the connected players finish or time runs out. Future rounds need fresh bets. |
| A player runs out                             | Mark them out for the game. If everyone runs out, show results early.                                                                                                               |
| Someone joins mid-game                        | They watch until the next game ([D20](#d20-players-who-join-mid-game-watch)).                                                                                                       |
| The room empties                              | Keep [D31's two-minute cleanup](#d31-players-get-a-secret-token-and-a-public-id). Restore the game deadline on return.                                                              |

Defer a numeric input, unrestricted All-in, more host settings, rebuys, persistent balances, stats, achievements and hand histories. Discuss split, insurance and surrender separately. Leave the broader [connection work](ROADMAP.md#connections) to its own items.

### The Blackjack table

Keep Fredoka, the purple page, one white card, the coloured avatars, chat and the raised buttons ([D13](#d13-tailwind-css-without-a-component-library), [D43](#d43-a-chat-with-only-preset-phrases-and-emojis), [D47](#d47-the-room-keeps-one-card-across-phases)). Give the table a rounded purple inset and a subtle curved line. Twelve seats around a casino semicircle would leave too little room for cards and controls on a phone.

At 375 px, the betting controls take the space used later for moves.

```text
╭──────────────────────────────╮
│ Place your bet          12 s │
│ ━━━━━━━━━━━━━━━━━━━━━━━      │
│        1,000 chips      ▱▱▱  │
│           ◉ 150              │
│   (10)  (50)  (100)  (250)   │
│    Clear    Repeat    Max    │
│    [       Bet 150       ]   │
│          3 of 5 ready        │
╰──────────────────────────────╯
```

During play, keep the dealer, your hand and all moves in view at 375 × 667.

```text
          ●  ●  ●  ●  ●
        Round 3 of 10      🔊
╭──────────────────────────────╮
│ Your move               16 s │
│ ━━━━━━━━━━━━━━━━━━━          │
│ ╭──────────────────────────╮ │
│ │ Dealer              ▱▱▱  │ │
│ │       [7♠][▧ ]    7      │ │
│ │          ◉ 100           │ │
│ │       [5♥][6♣]   11      │ │
│ │ You          1,000 chips │ │
│ ╰──────────────────────────╯ │
│   [   Hit   ] [  Stand  ]    │
│   [     Double · 200    ]    │
│ Friends · 2 still playing  ▾ │
╰──────────────────────────────╯
```

Keep the phone strip with chat. Show one or two friends directly below the actions in small rooms. In larger rooms let players expand a compact list. Reserve width for totals and stakes first, then truncate names. Keep Double on its own row so “İkiye katla” fits.

On desktop, aim for a 480–540 px main card where space permits. Combine the two lists of friends in the sidebar.

```text
          Round 3 of 10
╭────────────────────────────╮  ╭────────────────────────────╮
│ Your move             16 s │  │ Players · 4                │
│ ━━━━━━━━━━━━━━━━━━━        │  │ ● Ada                1,000 │
│        Dealer         ▱▱▱  │  │   5♥ 6♣    11       ◉ 100 │
│       [7♠][▧ ]   7         │  │ ● Deniz              1,150 │
│                            │  │   K♦ 9♠    19        ◉ 50 │
│          ◉ 100             │  │   Stood                    │
│       [5♥][6♣]  11         │  │ ● Ece                  900 │
│ You            1,000 chips │  │   A♣ J♥    21       ◉ 100 │
│                            │  │   Blackjack!               │
│    [ Hit ]    [ Stand ]    │  │ ● Mert               1,050 │
│    [   Double · 200   ]    │  │   8♣ 4♦    12       ◉ 150 │
╰────────────────────────────╯  ╰────────────────────────────╯
```

- Keep seats in a stable order during a round. Reorder by chips at settlement or results. Keep the host, away, spectator and chat cues. Reserve the action area's height when the buttons go away.
- Try 54 × 76 px cards on phones and 64 × 90 px on desktop. Put rank and suit in the corner and a larger suit in the middle. Overlap long hands with ranks still visible. Put the total next to the hand. Show both soft values, such as 7 / 17.
- Give the backs an original blue and purple geometric Anlio pattern. Offset a few backs beside the dealer for the shoe. Draw chips with inset rings, labelled values and the `sun`, `mint`, `sky` and `pop` colours.
- Use the existing components, CSS and small inline SVGs. Keep colours and motion in `@theme`. No new dependency is expected.

### Dealing and settlement

The flow after step 4.

```text
Lobby → Betting → Dealing → Play → Dealer → Betting or Results
                     └───────────────↑
                Dealer natural or nobody left to act
```

Use one real dealing phase. It keeps the hole card private on a dealer natural, stops early moves and leaves the full play clock for decisions. A client-only delay would start the clock while cards were still moving.

1. Deal in two passes in seat order. Give each bettor one card, then the dealer one face up. Repeat with the dealer's second card face down. Draw from the shoe in that same order. Keep the fresh two-deck shuffle with `crypto.getRandomValues`.
2. Send the public deal once. Fly cards from the shoe, show their faces and update totals as they land. Stagger the flights so they overlap. With 12 players, spacing 26 cards 250 ms apart would take over six seconds. Try about 80 ms between starts. On phones, friends' cards can land at their compact hands or avatars.
3. Give a two-card natural a sun highlight and “Blackjack!” when it lands. That player is done. Keep the dealer peek on the server. If the dealer has a natural, finish the deal, pause, flip and settle without showing move buttons. Two naturals push. A natural beats a three-card 21. When nobody connected needs to act, skip play.
4. Otherwise start the host's full play clock. Everyone acts at once. Show whose action is needed and how many friends are still playing. Keep [the move lock](DEVELOPMENT.md#checking-blackjack-moves) through acknowledgement and until the changed hand is visible. Make the new card readable immediately, with a short finishing motion. Shorten or skip blocking motion near the deadline. Keep one shared clock.
5. Stand unfinished hands when time runs out or the last connected player finishes. Show any last Hit or Double even when it arrives in the dealer table. Say “Dealer's turn”, flip the back in place and show the new total. Draw one at a time to 17, standing on soft 17. If every participating hand busts, flip and settle without extra draws.
6. Hold the final total briefly. Show the outcome, signed change and updated balance together. Keep the sidebar's scores, order and other players' changes from giving away the result. Count down to the next round during the result display. On the last round go to results instead.

| Moment                              | First timing to try                                           |
| ----------------------------------- | ------------------------------------------------------------- |
| Chip tap and confirmed placement    | 100–140 ms and 200–250 ms                                     |
| One card travelling                 | 200–250 ms                                                    |
| Whole opening deal                  | Solo 1.2–1.4 s, two players 1.5–1.7 s, up to 2.4 s for twelve |
| Natural emphasis                    | 450–600 ms                                                    |
| Hit or Double card                  | 180–220 ms                                                    |
| Hole card flip                      | 300 ms                                                        |
| Dealer draws                        | 350–450 ms apart                                              |
| Final total before payout           | 300–400 ms                                                    |
| Chip collection and balance change  | 300–450 ms                                                    |
| Readable result including countdown | 3 s                                                           |

Show each action where it happens. Hit adds one card. Stand adds a check and “Stood”. Double adds a second chip, the new stake and a “Doubled” label. An ordinary 21 bumps the total once and stands. Mark a bust immediately with a red total and “Bust”, even if others are playing. A win gets a mint banner and chips moving to the balance. A loss gets a red banner and chips leaving the spot. For a push, show an equals sign, neutral purple, zero change and the stake returning.

### Room messages and catch-up

Keep [one Room and game module](#d52-more-games-share-one-room-picked-in-the-lobby), [one stored game](#d27-the-game-is-one-storage-key), `hibernate: true` and one [Durable Object alarm](https://developers.cloudflare.com/durable-objects/api/alarms/). Persist each phase and its deadline. Keep empty-room cleanup on the same alarm. Use the existing PartyServer hooks. Server timers never use `setTimeout`.

- Add a `bet {round, amount}` intent beside `move {round, cardCount, move}`. Keep the [Blackjack send guard](../src/client/useRoom.ts) for both. Check message shape, whole numbers, round, phase, server receipt time, seat, eligibility, balance, step, cap and one confirmation per player. Keep the hand size, status and Double checks for moves.
- Store confirmed bets and previous opening bets. Distinguish waiting to bet, sitting out one hand and out of chips. Keep enough information to identify a Double. Work out readiness from the game and connected seats. A tentative bet never reaches storage.
- Extend `table` with phase, duration, time remaining and the relevant public hand and bet data. Send it before `state` as today. Never send the remaining shoe. Before the dealer phase, omit results and any hidden-card value even on catch-up.
- Resolve the dealer and settle once in the Room. Send one dealer table with all now-public cards and results. Set the dealer deadline from the sequence length, leaving time to read the payout. Each visual step runs locally without another alarm, message or write.
- Keep a table mounted through the round. The original [screen key](../src/client/games/blackjack/screen.tsx) remounted [Card's contents](../src/client/ui/Card.tsx) at the dealer turn ([React on keys](https://react.dev/learn/preserving-and-resetting-state)). Use stable card positions. Two decks can give a hand the same card twice.
- Keep the latest authoritative table separate from what's visible. A small pure function can derive the visible cards, totals, feedback and payout from the phase and elapsed time. One Blackjack hook can drive it. Use [D28's clock](#d28-the-timer-bar-counts-down-from-the-time-left) and the time left when the message arrived. Preserve the server's deadline on repeated updates. Network delay can still make a last-moment action late.
- On refresh, late join, reconnect or [return from a background tab](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), jump to the current point. [Animation frames can pause](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame). Skip elapsed effects and sounds. A repeated table mustn't restart a sequence. Clear old effects on a phase or round change.
- A game stored under D53 finishes its current hand with its existing stake, keeps an already settled result and starts betting next round. Repeat becomes available after a confirmed opening bet. Older open pages may need a reload to understand new phases.

### Blackjack sounds

Keep [D39](#d39-short-generated-sounds-on-until-muted), [sound.ts](../src/client/sound.ts) and the [outcome helper](../src/client/games/blackjack/result.ts) fixed in `008f472`. A dealer table can arrive before the room's phase changes. Use its result to choose the sound, then play it once when the payout appears.

- Try a small clink on a chip tap, a fuller placement on confirmation, soft slides for cards, a lower flip and a bright natural accent.
- Prioritise your own cards and the dealer. Aim for four to six quiet slides during a full opening deal. Leave friends' Hits quiet.
- Keep the rising win notes and falling loss note. A bust gets the loss sound once at settlement. Try a soft chip collection on wins and a neutral return on pushes. Keep the final results sound. Watchers hear only results.
- Preserve mute, click to start or resume audio and the 250 ms cutoff for late sounds ([Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)). Skip historical sounds on catch-up. Leave background music, confetti and elaborate effects out.

### Blackjack on Workers Free

2026-12-14. Step 2 keeps the instant deal. With 12 bets, 24 moves and early finishes, the Room writes 2 rows to open betting, 12 for confirmations, 1 to set the play alarm, 24 for moves and 1 for the dealer alarm. The final confirmation includes the deal and the final move includes settlement. That gives `3n + 4` rows for `n` bettors, or 40 per full round and about 420 per ten-round game including setup. An expiry can add a game write. Chip taps stay local. The timed deal in step 4 adds two rows per round.

Step 4 estimate from the Room's writes, using [D53's baseline](ARCHITECTURE.md#limits-we-design-around). Assume 12 players confirm, make two moves each and finish early. The [Room](../src/server/room.ts) saves a changed game once and sets the alarm when its deadline moves. The last confirmation also saves the deal. The last move also saves settlement.

| Rows written each round        | D53 | D54 |
| ------------------------------ | --: | --: |
| Open betting and set its alarm |   0 |   2 |
| Confirm 12 bets                |   0 |  12 |
| Set the dealing alarm          |   0 |   1 |
| Open play and set its alarm    |   2 |   2 |
| Accept 24 moves                |  24 |  24 |
| Set the dealer alarm           |   1 |   1 |
| Card and chip effects          |   0 |   0 |
| Total                          |  27 |  42 |

For `n` bettors under those assumptions, about `2n + 3` becomes `3n + 6` writes a round. Solo goes from 5 to 9, two players from 7 to 12 and six from 15 to 24. D53 allowed about 14 extra writes for betting. The separate deal brings the increase to 15. An expiry can cost another game write when an action didn't already save the transition.

Over ten full rounds with about 20 rows for room setup and other overhead, that's roughly 290 versus 440 writes. At 100,000 rows a day, that's about 340 versus 227 games if nothing else uses the allowance. These figures exclude unusual reconnects, retries and cleanup costs.

Compared with D53, the full game adds 120 incoming confirmations, ten dealing alarm invocations and up to ten betting expiries. It adds no Worker HTTP requests during play. [Cloudflare pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) counts each `setAlarm()` as one row written. Outgoing messages are free. Keep budgeting one request per incoming message, even though compute billing uses 20:1. The daily Free allowances include 100,000 Durable Object requests, 13,000 GB-s of duration, 5 million rows read and 100,000 rows written.

The extra CPU work is checking bets, serialising and broadcasting updates for up to twelve seats. Shuffling and settling still happen once per ordinary round. Keep [hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) so idle eligible time stays free. [Worker HTTP limits](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Object limits](https://developers.cloudflare.com/durable-objects/platform/limits/) are separate. CPU, duration and actual row use still need measurement.

### Checking the Blackjack redesign

Follow [Checking a change](DEVELOPMENT.md#checking-a-change) and [the move regression](DEVELOPMENT.md#checking-blackjack-moves). Keep pure rules and timing tests next to the code in Vitest. Exercise the real Room locally. Use the [Room tests](../src/server/room.test.ts) for WebSockets, saved state and alarms.

- **Bets.** Try invalid amounts, short balances, repeated confirmation, a late bet, Repeat after Double, nobody betting, everyone out, an away player, a watcher and old stored hands. Check that chip taps send nothing until confirmation.
- **Layout.** Try solo, two tabs and twelve seats, long names, long hands and large balances. Two browser tabs and ten local WebSocket seats can fill the room. Check 375 × 667 and desktop, including English and Turkish in one room. Keep chat, mute and keyboard focus usable. Add all player-facing words in both language files ([D48](#d48-each-player-sees-their-own-language)).
- **Pacing.** Use known hands in tests for each natural, both naturals, a three-card 21, busts, soft 17, multiple dealer draws, pushes and Doubles. Check the last move arriving with settlement, early ends, expired and stale alarms, slow delivery, repeated tables and reconnects midway through each phase. Inspect messages for the hidden card and the screen for early scores.
- **Accessibility and sound.** Give cards localised names and the timer readable seconds. Announce key changes, including bust, blackjack, dealer turn and outcome. Pair words with icons and colour. Use [motion-safe](https://tailwindcss.com/docs/animation) for transforms and opacity. Reduced motion keeps the order without flights or flips. Verify the sounds against visible events, mute across reloads, background return and one win or loss cue per payout.

2026-12-14: Step 3 keeps one Blackjack screen through betting, play and the dealer’s turn. Only the bet picker resets by round. The phase and round still identify the sound. The Room includes the opening stakes it already stores in play and dealer tables, so a reload can tell a Double from a Hit followed by a Stand. No extra write.

2026-12-15: Step 4 uses [shared timings](../src/shared/games/blackjack-timing.ts). The deal takes 1.3 seconds solo, 1.5 for two bettors and up to 2.4 for twelve. Each flight takes 220 ms. Spacing the starts by bettor count leaves 450 ms after the last card for every deal, including a dealer natural. The Room checks who still needs to play when the alarm fires.

The dealer table gives a final Hit or Double 200 ms before the 300 ms flip. Each draw adds 400 ms. The final total holds for 350 ms before the 3-second payout display. The page uses the same visible cards and scores for the table and both player lists. The existing win or loss sound waits for the payout.

Compared with step 3, a normal round adds one game save and one alarm write when dealing ends. Over ten full rounds that's 20 extra rows and ten extra alarm invocations. Skipping play saves the play alarm and the moves. A betting or play deadline can add a save when the transition doesn't share a bet or move. The animations add no messages, alarms or writes.

With the same early finishes, ten rounds use 120 bets, 240 moves and 20 alarm invocations (deal and dealer). Budget 380 Durable Object requests before setup, chat and reconnects. The last dealer alarm saves Results once, included in the roughly 20 rows of overhead above.

2026-12-15: Step 5 keeps the step 4 timings. A chip tap clinks locally. Placement waits for the Room to show the bet, even when the same message starts the deal. A bettor hears four opening slides, one for each of their cards and the dealer's. Hit and Double sound when the new card appears. Double adds a placement and Stand keeps the click. A natural gets its accent when visible, including the dealer's at the flip.

The [table sounds](../src/client/games/blackjack/result.ts) follow the visible cards with or without motion. The flip sounds as the face appears. A win adds a chip collection to the rising notes, a push gets a neutral return and a loss plays once at payout, even after a bust. A reconnect or return from a hidden tab skips past sounds. Watchers hear only the final results.

2026-12-15: [Blackjack](../src/client/games/blackjack/sounds.ts) now has its own table tap for Stand and its own payout notes. Each sound mixes in one [Web Audio buffer](https://developer.mozilla.org/en-US/docs/Web/API/AudioBuffer/getChannelData). A light paper brush starts 56 ms before a flying card lands so the soft impact lines up with the card. The dealer flip adds a snap. Small variations keep repeated slides and chip taps from sounding identical. The natural still waits for the face and the payout still waits for settlement.

2026-12-16. The [timings](../src/shared/games/blackjack-timing.ts) now leave more time to read the last move and the dealer's hand. Deal in 1.6 seconds solo, 1.8 for two bettors, then add 60 ms per extra bettor up to 2.4 seconds. Wait 400 ms before the 350 ms flip. Draw every 550 ms, hold the final total for 600 ms and show the payout for 3.5 seconds. Betting and play keep their clocks.

On short phones, two friends' hands can push the dealer off screen when you scroll to see payouts. Below 50 rem tall, put two friends behind the same button as larger groups. Bring the heading back into view at the dealer's turn if needed. Start the table stack to the right of the stake and move chips along the divider first so the amount and both totals stay readable.
