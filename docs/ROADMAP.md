# Roadmap

Work goes top to bottom: a session picks the first unchecked item unless the owner names another. Each item is one commit or a few small ones. Finished items stay ticked.

## Milestone 1: Scaffold

- [x] Worker, PartyServer room and React client running with `wrangler dev`; two tabs join the same room and see each other
- [x] Tooling: pnpm, TypeScript 7, oxlint, oxfmt, LF line endings, VS Code settings
- [x] Project docs: README, AGENTS.md and `docs/`
- [x] CI: a GitHub Actions workflow that runs typecheck, lint, format check and build on every push to `main`. It reports; it doesn't block ([D14](DECISIONS.md#d14-commit-straight-to-main)).

## Milestone 2: Game loop

Lobby to 10 timed questions to reveal to results to play again, scored on the server.

- [x] Client structure: Tailwind CSS 4, `ui/`, `screens/` and a `useRoom` hook, replacing `styles.css` ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library))
- [x] Protocol: `start`, `answer`, `playAgain`, `question`, `reveal` and `results` in `src/shared`, validated on the server
- [x] Room state: phases, deadline and answers in storage, alarms driving the timer, a small question set until milestone 3. Scoring and the answer rules were built here too.
- [x] Colours only from design tokens: Tailwind's default palette off, see-through colours as their own tokens ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library))
- [x] Reveal says right or wrong: a banner with an icon, words and a colour, and the four options again with ✓ on the right one and ✗ on your pick ([D30](DECISIONS.md#d30-the-reveal-says-right-or-wrong-with-an-icon-words-and-colour))
- [x] Vitest tests for scoring, the answer rules, message validation and nickname cleaning ([D15](DECISIONS.md#d15-tests-for-pure-logic-first))
- [x] Screens: Start button for the host, question with a timer bar, reveal, results, play again. The protocol gained `timeLeft`, `watching` and `pointsByPlayer` for them ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left), [D29](DECISIONS.md#d29-the-server-says-who-is-watching-and-what-each-answer-scored)).

Decided before milestone 2: hand-written questions until milestone 3 ([D19](DECISIONS.md#d19-hand-written-questions-until-milestone-3)), mid-game joiners watch ([D20](DECISIONS.md#d20-players-who-join-mid-game-watch)), connection ids until milestone 4 ([D21](DECISIONS.md#d21-connection-ids-until-milestone-4)), and one player can start ([D22](DECISIONS.md#d22-one-player-can-start-a-game)).

## Milestone 3: Questions

- [x] `scripts/fetch-questions.ts`: download a few hundred multiple-choice questions from Open Trivia DB into `data/questions.json`. 500 questions, base64 decoded, run with Node's type stripping ([D33](DECISIONS.md#d33-the-question-script-runs-on-node-and-asks-for-base64)).
- [x] Bundle the questions into the Worker and add the credit line to the footer. The bundle is about 165 KiB of the Free plan's 64 MiB ([D34](DECISIONS.md#d34-the-question-credit-sits-under-every-card)).

## Milestone 4: Polish

- [x] Players keep their seat: a secret token per tab and a public id from the server. Reloads and dropped connections keep the name, score and host role. A dropped player stays, marked away, until the game ends, and a closed tab can come back from the same browser. An empty room waits about 2 minutes before clearing. This closes the hole where anyone can use another player's id, so it lands before milestone 5 ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)). About 15 more rows written per 12-player game.
- [x] Room limits: at most 12 players, with a "room is full" message, and repeated names get a number ("Ana 2") ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)). Away seats and watchers count; a full room closes a new joiner with 4002 and still lets seated players back.
- [x] Room layout: a players sidebar on desktop and a strip of avatars on phones, with scores, who has answered and who is away. Avatar colours stay with the player ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)). The sidebar shows from 768 px in the lobby, questions and reveals; the strip shows above the title on phones during the game. `state` gained `answered`, `score` and `colour` per player, with no new storage writes.
- [x] Host settings: question count, time per question, category. The host picks 5 to 20 questions, 10 to 30 seconds and "any" or one of seven category groups in the lobby, and everyone sees them change. They come in their own `settings` message instead of `start` and stay for Play again ([D35](DECISIONS.md#d35-the-hosts-settings-live-in-the-lobby)). One row written per change.
- [x] Instant lobby for the room's creator: Create draws the full lobby straight away instead of growing it when the server answers ([D37](DECISIONS.md#d37-the-rooms-creator-sees-their-lobby-before-the-server-answers)). Joiners still wait one round trip.
- [x] Create and Join wait on Home until the room answers. 2026-12-11: asked for by the owner, replacing the instant lobby above. The button stays pushed in and the form locks, a spinner replaces the label if the wait passes 1 second, and "Still connecting…" with Cancel shows past 10. The room appears whole with its first `state`, for creators and joiners alike. A full room or a refused name comes back to Home with the reason. A reload, back or forward into a room shows only the background, and a spinner card past 1 second, instead of the lobby card ([D46](DECISIONS.md#d46-create-and-join-wait-on-home-until-the-room-answers)).
- [ ] Phone layout pass on real devices. 2026-12-09: on hold until the owner says otherwise; sessions skip it.
- [x] Animations: CSS keyframes when something appears: screen changes, the reveal's banner and right answer, points scored, lobby joins and answer ✓ marks, all skipped with reduced motion. The timer bar turns red for the last 5 seconds. Reordering and leaving stay instant ([D38](DECISIONS.md#d38-short-css-animations-when-something-appears)).
- [x] Sounds: short Web Audio tones for an answer locking in, the reveal (right, wrong, time's up) and the results, after the first click. A speaker button beside every title mutes them per browser. The last seconds stay silent ([D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted)).

## Milestone 5: Ship

- [x] The owner deploys with `pnpm deploy` and tests with friends on phones and desktops, following [Deploying](DEVELOPMENT.md#deploying). 2026-12-09: checks and a dry run pass; the steps and the test plan are written, on workers.dev ([D40](DECISIONS.md#d40-anlio-runs-on-workersdev)). Deployed and tested with friends the same day; the owner reports everything runs smoothly apart from the list below. Nobody used an iPhone or switched apps mid-game, so those checks below stay open.
- [x] The players list overflows its card with four-digit scores. In the reveal's list a score like 2609 touches the card's right edge, and the "you" row's highlight runs past it. Seen in the friends test on 2026-12-09; the window width wasn't noted. 2026-12-09: reproduced. The list's one `grid` column was `auto`, so it grew to the widest row's shortest width: the avatar, the name's longest word, the host badge, "+N" and the score. The sidebar is 288 px wide from 768 px on: there "Mehmet 🎉" with host, +803 and 2609 ran 16 px past the card at 1280 px, and a 17-letter name plus an emoji 86 px at 768 and 1280 px. On a 375 px phone the reveal's [`Scoreboard`](../src/client/ui/Scoreboard.tsx), which the results also use, did the same with that name (27 px, and the page scrolled sideways). `grid-cols-1` (`minmax(0, 1fr)`) on both lists keeps every row inside, and long names end in "…" as intended. Checked after the fix with 2 rows at 375, 768 and 1024 px, 12 rows at 375 and 768 px, and the lobby at 375 and 768 px.

Only a real deploy can show these. Each gets its answer in the docs, or a fix as its own item:

- [x] Write down what `pnpm deploy` prints and the live URL in [Deploying](DEVELOPMENT.md#deploying), and put the URL in the README. 2026-12-09: the first deploy's output was lost, so the page shows a re-deploy's.
- [ ] iPhone silent switch: whether the sounds play with it on and off, and whether music from another app keeps playing. A dated note on [D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted).
- [ ] Phones on mobile data, and a phone that switches apps or locks mid-game: does it get back to its seat in time to answer.
- [ ] A deploy during a game: do the players reconnect, and does the game carry on.
- [ ] Free-plan use after a test evening: Worker and Durable Object requests and rows written in the dashboard, against the estimates in [ARCHITECTURE.md](ARCHITECTURE.md#limits-we-design-around), and how many rows `deleteAll()` counts.

## Milestone 6: After the friends test

- [x] Easier questions. 2026-12-09: friends found the questions too hard. The owner's idea is more categories, and categories inside categories. Another option is a difficulty setting: every question has a `difficulty` (160 easy, 228 medium, 112 hard of the 500). The owner picks. 2026-12-09: the host picks Easy or Mixed in the lobby, Easy by default. Easy fills up with medium questions when a category has too few easy ones; Mixed is the old game. More categories wait for a bigger question file, below ([D41](DECISIONS.md#d41-an-easy-or-mixed-difficulty-easy-by-default)).
- [x] Easy questions anyone can answer. 2026-12-09: playing on Easy, the owner found many questions still hard. 99 of the 160 easy ones come from the entertainment, sports and celebrity categories, many about one game or show, such as the name of a dog in _Postal 2_. On "Any category", Easy draws only from the broad categories (general knowledge, geography, science, history, myths, art, animals, maths, politics, gadgets: 55 easy questions today), and the question script downloads more easy questions for them so games don't repeat ([D41](DECISIONS.md#d41-an-easy-or-mixed-difficulty-easy-by-default)). 2026-12-09: done without politics. The script adds every easy question in nine broad categories after its 500, so the file holds 951 questions, 503 of them easy and broad, and the upload grew to about 270 KiB ([D42](DECISIONS.md#d42-easy-on-any-category-plays-only-broad-categories)).
- [x] A chat with only preset phrases and a fixed set of emojis. Asked for in the friends test on 2026-12-09. 2026-12-10: 12 phrases and 10 emojis, opened from your own row or avatar and shown for 3 seconds where the sender is: an emoji in their avatar, a phrase in a speech bubble. It works in every phase; watchers can't send, and each player sends at most one every 2 seconds. Nothing is stored ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis)).
- [x] Chat bubbles pop in again at every phase change. 2026-12-11: seen by the owner. Every game screen drew its own card, so a phase change rebuilt the sidebar and strip, replaying their animations and closing an open picker. `Room` now draws one card for every phase, the picker no longer blocks taps outside it, and player rows fade in on joining in every phase ([D47](DECISIONS.md#d47-the-room-keeps-one-card-across-phases)).
- [x] The reveal shows who picked each option. Asked for by the owner on 2026-12-12. 2026-12-12: each option shows the small avatars of its pickers, most points first, and "+N" from 5 pickers. It is client only: `reveal` already carried every answer ([D50](DECISIONS.md#d50-the-reveal-shows-who-picked-each-option)).
- [x] Nobody picks a room's code. 2026-12-12: the owner typed PIZZA into Join and got a new room as its host. Create now asks the server for a code, and a room lets players in only once the server has handed its code out. A code nobody created says "Room PIZZA doesn't exist" ([D51](DECISIONS.md#d51-the-server-makes-every-room-code)).

## Milestone 7: Our own questions

2026-12-10: even on Easy, friends found Open Trivia DB's questions hard and niche, such as _Payday_ and _Dead Rising_ instead of Counter-Strike, GTA or FIFA. We write our own instead, and the owner approves each one ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db)). Nothing from this milestone is committed until both items are done, so they land in one commit.

- [x] Write the question bank: about 45 questions in each of General knowledge, Video games, Film & TV and Football, in `data/questions/<category>.json`. Claude drafts 15 at a time and checks every answer against a source; the owner approves, drops or changes each one. 2026-12-10: done, 45 questions with 10 hard ones in each of `general.json`, `games.json`, `screen.json` and `football.json`.
- [x] Swap Open Trivia DB for the bank ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db), [D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)):
  - The game reads `data/questions/*.json`. A test checks every entry: a unique id, a level of `normal` or `hard`, 3 different wrong answers, a question of up to 120 characters and answers of up to 75. Every category needs at least 16 normal and 4 hard questions, so a 20-question game fits.
  - The categories are "Any category", General knowledge, Video games, Film & TV and Football. Music & theatre, Science & nature, History & myth and Geography go.
  - Points become a tenth: 50 to 100 for a right answer. Each game takes 1 hard question in 5, shuffled in with the normal ones. A hard question scores double, 100 to 200, and the question screen marks it "×2". `question` gains a field that says so. Update the formula's tests and ARCHITECTURE.md's scoring line.
  - The Easy/Mixed setting goes, from the lobby, `settings`, `state` and storage.
  - A room doesn't repeat a question until it has played every question in that category. The played ids live under their own key, one row per game start.
  - Settings saved before the change are checked when the room loads them, and an unknown category falls back to "Any category". A game saved mid-question before the deploy plays on, with every question counted as normal.
  - Remove `data/questions.json`, `scripts/` with `tsconfig.scripts.json`, its reference in `tsconfig.json` and the `pnpm questions` script, `src/server/broad.ts` and the credit line in `Card.tsx`. Rewrite `data/README.md`, the README's question count, and the question parts of ARCHITECTURE.md and DEVELOPMENT.md.
  - 2026-12-10: done. Hard and normal questions each run their own round of no repeats, so every game gets exactly 1 hard question in 5 ([D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)). The upload went from about 270 KiB to 94.83 KiB.
- [x] A Geography category. 2026-12-11: asked for by the owner. Write 45 questions with 10 hard ones in `data/questions/geography.json`, the same way as the others, then add it to `CATEGORIES` and `BANK` ([data/README.md](../data/README.md#add-a-category)) in one commit. The geography questions already in General knowledge stay there, and the new ones don't repeat them. 2026-12-11: done, 45 questions with 10 hard ones, and the lobby offers Geography.
- [x] A History category. 2026-12-11: asked for by the owner. Write 45 questions with 10 hard ones in `data/questions/history.json`, the same way as Geography, then add it to `CATEGORIES` and `BANK` in one commit. Mostly world history across eras, with a few Ottoman and Turkish questions, and surprising facts and names over dates to memorise. The history questions already in General knowledge stay there, and the new ones don't repeat them. 2026-12-11: done, 45 questions with 10 hard ones, and the lobby offers History.
- [x] A Tech & internet category. 2026-12-11: asked for by the owner. Write 45 questions with 10 hard ones in `data/questions/tech.json`, the same way as History, then add it to `CATEGORIES` and `BANK` in one commit. Everyday tech, internet culture, and inventions with the people behind them, plus a few light "how it works" questions. No programming or jargon, and no video games, which have their own category. The tech questions already in General knowledge stay there, and the new ones don't repeat them. 2026-12-11: done, 45 questions with 10 hard ones, and the lobby offers Tech & internet.

## Milestone 8: Turkish

2026-12-11: asked for by the owner. Each player sees the game in their own language, English or Turkish, in the same room ([D48](DECISIONS.md#d48-each-player-sees-their-own-language)).

- [x] The interface in Turkish. Its words live in `src/client/i18n/en.ts` and `tr.ts`, and the server sends ids and error codes instead of English. A browser set to Turkish gets Turkish, and a button beside the mute button on Home switches it, remembered per browser. `question` gains an optional `tr` with the options in the same order, from a question's `tr` key, so a question without one shows in English. The Turkish wording is a draft for the owner to check. 2026-12-11: done.
- [x] Turkish questions. The owner translates each category's file, adding `tr` beside `en` as [data/README.md](../data/README.md#turkish) says, and `pnpm test` checks it. A question that only works in English keeps no `tr`. 2026-12-11: done. The owner translated all seven files. Claude then read every translation, and 46 questions were fixed with the owner. 311 of 315 questions have `tr`. The four about English words (general-001, 002, 012 and 031) stay English. The Turkish asks the penalty spot and goal width in metres, and keeps Pokémon types in English. The English changed in three questions: two right answers no longer stand out by their spelling, "Suleiman I" (history-004) and "Italy 1990" (football-011), and history-038 asks when Turkish women won the vote (1934), since they first voted in 1935. The upload grew from about 124 KiB to 205 KiB.

## Milestone 9: More games

2026-12-13: games besides trivia share the one room, and the host picks the game in the lobby ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby)). Sessions skip this milestone until the owner picks the second game, below.

- [ ] Split the room with no change in behaviour. Move trivia into `src/server/games/trivia/`, `src/shared/games/trivia.ts` and `src/client/games/trivia/`, behind the module D52 describes. The stored game gains `kind`, settings gain `game`, and `state` gains `game`; old stored data loads as trivia. All tests and the two-tab check pass unchanged. Update ARCHITECTURE.md and DEVELOPMENT.md.
- [ ] Add the second game in its own folders, with its screens and its strings in both languages, and a game picker in the lobby above the settings.

## Owner decisions

- [x] Choose a licence for the code. The repository is public, and without a licence the code is all rights reserved. 2026-12-10: once our own questions replace Open Trivia DB's ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db)), CC BY-SA 4.0 and its credit go too, so the licence covers the question files as well. 2026-12-12: done. The code is under MIT and the questions under CC BY 4.0 ([D49](DECISIONS.md#d49-mit-for-the-code-cc-by-40-for-the-questions)). The game shows no credit for the questions.
- [ ] Pick the second game. D52 lists ideas and what fits the Free plan; Claude's pick is Closest number ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby)). 2026-12-13: Claude's pick is now a this-or-that bracket, then Blackjack, then Battleship; D52's note says what each needs from the room.

## Cut first if time runs short

Sounds, then animations.

## Later

- 2026-12-08: Switch to pull requests with required CI once someone else contributes or deploys run from `main`. Until then, commits go straight to `main` ([D14](DECISIONS.md#d14-commit-straight-to-main)).
- 2026-12-08: Tests that run the Room Durable Object, once a bug gets past the unit tests ([D15](DECISIONS.md#d15-tests-for-pure-logic-first)).
- 2026-12-13: Trivia modes, if friends want more variety. bloob.io's trivia offers several ways to score (speed, answering first, a fixed amount, points that grow, streak bonuses), teams, and "Hardcore Versus", where after the first few questions one wrong answer knocks you out ([bloob.io](https://bloob.io/trivia)). A streak bonus fits best: a host setting and a change to the server's scoring. Elimination also needs knocked-out players shown as out, and teams need screens for picking sides.
