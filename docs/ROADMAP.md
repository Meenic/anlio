# Roadmap

The [Blackjack redesign](#blackjack-redesign) is complete. The remaining [friends tests](#milestone-5-ship) need a deploy or real devices. The next local item is under [Trivia](#trivia).

Work goes top to bottom: a session picks the first unchecked item unless the owner names another. Each item is one commit or a few small ones. Finished items stay ticked, in one line; the decisions and the git history hold the details.

## Milestone 1: Scaffold

- [x] Worker, PartyServer room and React client running with `wrangler dev`; two tabs join the same room and see each other
- [x] Tooling: pnpm, TypeScript 7, oxlint, oxfmt, LF line endings, VS Code settings
- [x] Project docs: README, AGENTS.md and `docs/`
- [x] CI on every push to `main`, reporting, not blocking ([D14](DECISIONS.md#d14-commit-straight-to-main))

## Milestone 2: Game loop

- [x] Client structure: Tailwind CSS 4, `ui/`, `screens/` and a `useRoom` hook ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library))
- [x] Protocol: `start`, `answer`, `playAgain`, `question`, `reveal` and `results`, validated on the server
- [x] Room state: phases, deadline and answers in storage, alarms driving the timer, scoring and the answer rules
- [x] Colours only from design tokens ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library))
- [x] The reveal says right or wrong ([D30](DECISIONS.md#d30-the-reveal-says-right-or-wrong-with-an-icon-words-and-colour))
- [x] Vitest tests for the pure logic ([D15](DECISIONS.md#d15-tests-for-pure-logic-first))
- [x] Screens: Start, question with a timer bar, reveal, results, Play again ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left), [D29](DECISIONS.md#d29-the-server-says-who-is-watching-and-what-each-answer-scored))

## Milestone 3: Questions

- [x] Open Trivia DB questions bundled into the Worker ([D33](DECISIONS.md#d33-the-question-script-runs-on-node-and-asks-for-base64), [D34](DECISIONS.md#d34-the-question-credit-sits-under-every-card)), replaced in milestone 7

## Milestone 4: Polish

- [x] Players keep their seat across reloads, with a secret token and a public id ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id))
- [x] Room limits: 12 seats and numbered repeat names ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id))
- [x] A players sidebar on desktop and a strip on phones ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones))
- [x] Host settings: question count, time per question, category ([D35](DECISIONS.md#d35-the-hosts-settings-live-in-the-lobby))
- [x] Create and Join wait on Home until the room answers ([D46](DECISIONS.md#d46-create-and-join-wait-on-home-until-the-room-answers)), replacing the instant lobby ([D37](DECISIONS.md#d37-the-rooms-creator-sees-their-lobby-before-the-server-answers))
- [ ] Phone layout pass on real devices. 2026-12-09: on hold until the owner says otherwise; sessions skip it.
- [x] Animations ([D38](DECISIONS.md#d38-short-css-animations-when-something-appears))
- [x] Sounds ([D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted))

## Milestone 5: Ship

- [x] The owner deploys and tests with friends, following [Deploying](DEVELOPMENT.md#deploying) ([D40](DECISIONS.md#d40-anlio-runs-on-workersdev)). Deployed and tested on 2026-12-09.
- [x] Four-digit scores no longer push the player lists past their card
- [x] The deploy output and the live URL in [Deploying](DEVELOPMENT.md#deploying) and the README

Only a real deploy can show these. Each gets its answer in the docs, or a fix as its own item. Nobody in the first friends test used an iPhone or switched apps mid-game.

- [ ] iPhone silent switch: whether the sounds play with it on and off, and whether music from another app keeps playing. A dated note on [D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted).
- [ ] Phones on mobile data, and a phone that switches apps or locks mid-game: does it get back to its seat in time to answer.
- [ ] A deploy during a game: do the players reconnect, and does the game carry on.
- [ ] Free-plan use after a test evening: Worker and Durable Object requests and rows written in the dashboard, against the estimates in [ARCHITECTURE.md](ARCHITECTURE.md#limits-we-design-around), and how many rows `deleteAll()` counts.

## Milestone 6: After the friends test

- [x] A host-picked Easy or Mixed difficulty ([D41](DECISIONS.md#d41-an-easy-or-mixed-difficulty-easy-by-default), [D42](DECISIONS.md#d42-easy-on-any-category-plays-only-broad-categories)), later replaced by hard questions in every game ([D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes))
- [x] A chat with only preset phrases and emojis ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis))
- [x] One card across phases, so chat bubbles stop replaying ([D47](DECISIONS.md#d47-the-room-keeps-one-card-across-phases))
- [x] The reveal shows who picked each option ([D50](DECISIONS.md#d50-the-reveal-shows-who-picked-each-option))
- [x] The server makes every room code ([D51](DECISIONS.md#d51-the-server-makes-every-room-code))

## Milestone 7: Our own questions

- [x] 45 questions with 10 hard ones in each of seven categories: General knowledge, Video games, Film & TV, Football, Geography, History, Tech & internet ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db))
- [x] Open Trivia DB swapped for our questions, with hard ones scoring double and no repeats until a category runs out ([D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes))

## Milestone 8: Turkish

- [x] The interface in Turkish, each player in their own language in one room ([D48](DECISIONS.md#d48-each-player-sees-their-own-language))
- [x] Turkish questions: 311 of 315 have `tr`; the four about English words stay English ([data/README.md](../data/README.md#turkish))

## Milestone 9: More games

Games besides trivia share the one room, and the host picks the game in the lobby ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby)). 2026-12-14: Blackjack, with everyone playing at once, comes second and the this-or-that bracket third (D52's notes).

- [x] Trivia moved behind a game module in `games/` folders, with no change in behaviour ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby))
- [x] Blackjack in its own folders, with its screens and its strings in both languages, and a game picker in the lobby above the settings. Everyone plays at once against the dealer, with hit, stand and double, and the dealer stands on 17 ([D53](DECISIONS.md#d53-blackjacks-rules))

### Blackjack redesign

The five steps follow [D54](DECISIONS.md#d54-blackjack-betting-and-table-pacing). It has the rules, sketches, timings and Free plan estimate.

- [x] **1. Move acknowledgement** (`6bc25b6`). Blackjack waits for your own hand to change. The Room ignores a second Hit on the same cards. Reconnecting waits for a fresh table ([D53](DECISIONS.md#d53-blackjacks-rules)).
- [x] **2. Player bets.** [Simultaneous betting](DECISIONS.md#betting-with-friends), server checks, chip picker, missed bets and reconnects. The deal is still instant. Saved hands finish on their existing terms. [Step 2 costs](DECISIONS.md#blackjack-on-workers-free) include the betting window.
- [x] **3. Table and cards.** [Phone and desktop tables](DECISIONS.md#the-blackjack-table), original cards, shoe, chip stacks and hand feedback. The table and chat stay mounted. Full rooms use a scrolling sidebar or an expandable list.
- [x] **4. Dealing and payouts.** The [timed deal and dealer sequence](DECISIONS.md#dealing-and-settlement) give naturals and the last move time to show. Rejoining skips elapsed effects. Payouts and rankings appear together before the next round or results. [Room costs](DECISIONS.md#blackjack-on-workers-free) include the dealing alarm.
- [x] **5. Sounds and final polish.** [Generated sounds](DECISIONS.md#blackjack-sounds) follow visible bets, cards and payouts. Improved keyboard focus, spoken feedback and long hands in both languages.

Use the [development checks](DEVELOPMENT.md#checking-a-change) and the [Blackjack cases](DECISIONS.md#checking-the-blackjack-redesign) for changes to the table. Keep unrelated audit fixes separate.

### Connections

- [x] Tests that run the Room itself in `workerd` ([D15](DECISIONS.md#d15-tests-for-pure-logic-first))
- [x] A trivia answer or chat tapped while disconnected is dropped and leaves the buttons open
- [x] After a reload, a player who answered sees the buttons locked, with none pressed
- [x] Room messages go only to sockets that have joined
- [x] A trivia answer lost as the connection dies unlocks when the socket closes, so the player can answer again. If it did arrive, `answered` in `state` locks the buttons.

These take a modified client or rare timing.

- [x] A second `join` on a socket that has joined is ignored
- [x] An unjoined socket closing in an empty room leaves the 2-minute wait alone
- [x] A replaced socket loses its seat id before it closes, so its late answer is dropped
- [x] An alarm firing as the last player leaves doesn't clear the room early. 2026-12-15: checked in local `workerd`, not on Cloudflare: the last socket leaves `getConnections()` in the same step that runs `onClose`, which starts the 2-minute wait. A Room test checks this order.
- [x] A socket that ends in an error, such as an invalid WebSocket frame, counts as leaving: the others see "away", and an empty room clears after 2 minutes. Checked with a real invalid frame in local `workerd`, not on Cloudflare. The Room test calls PartyServer's `webSocketError` itself, since the test client can't send an invalid frame.

### Trivia

- [ ] When a level runs out, repeats can appear before the last unseen questions in the same game. [DEVELOPMENT.md](DEVELOPMENT.md#what-works-today) says every question comes up before any repeat. Fix the wording or, if the owner prefers, change the order.
- [ ] The next question may appear for one frame with the previous answer marks. Check in a browser first.
- [ ] When every player has left and only watchers remain, the remaining questions run their full time, up to about 11 minutes. Owner's call: going straight to the results would also end a lone player's game on a short drop.

### Accessibility

- [ ] A screen reader can't tell how much time is left from the timer bar.
- [ ] Home's placeholders (`muted-faint` on `mist`) have 2.33:1 contrast, below [WCAG's 4.5:1](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- [ ] With four picks on one option, “Electromagnetic” may overlap the avatars in the reveal. Check at 375 px.
- [ ] Trivia announces neither the result nor the next question to screen readers, and keyboard focus drops to the page after an answer. Home's and the lobby's error messages aren't announced either.
- [ ] A Blackjack win amount on your own sidebar row (`mint-edge` on `mist`) has 4.09:1 contrast, below WCAG's 4.5:1.

### Names

- [ ] An emoji at the start of a name shows as "�" in the avatar. Cutting a name to 20 characters, or to fit a number like "Ana 2", can also split an emoji.

### Docs

- [ ] Four lines don't match the code. [ARCHITECTURE.md](ARCHITECTURE.md): the Worker's "two jobs" are three, Question and Reveal live in `games/trivia/`, and the Worker is about 201 KiB, not 188. [DEVELOPMENT.md](DEVELOPMENT.md#checking-a-change): the colour check has five hits, not one.

### Next game

- [ ] The this-or-that bracket: two options at a time, the majority's pick goes through, and points for picking with the majority. Its lists are ours, approved like the questions (D52's notes).

## Owner decisions

- [x] A licence: MIT for the code, CC BY 4.0 for the questions ([D49](DECISIONS.md#d49-mit-for-the-code-cc-by-40-for-the-questions))
- [x] The second game. 2026-12-14: Blackjack, with everyone at once; the bracket third ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby)).

## Cut first if time runs short

Sounds, then animations.

## Later

- 2026-12-08: Switch to pull requests with required CI once someone else contributes or deploys run from `main`. Until then, commits go straight to `main` ([D14](DECISIONS.md#d14-commit-straight-to-main)).
- 2026-12-13: Trivia modes, if friends want more variety. bloob.io's trivia offers several ways to score (speed, answering first, a fixed amount, points that grow, streak bonuses), teams, and "Hardcore Versus", where after the first few questions one wrong answer knocks you out ([bloob.io](https://bloob.io/trivia)). A streak bonus fits best: a host setting and a change to the server's scoring. Elimination also needs knocked-out players shown as out, and teams need screens for picking sides.
- [ ] Anyone can look up the answer in the public question bank before the reveal. Keep the bank public and add a dated note to [D2](DECISIONS.md#d2-the-server-runs-the-game) explaining that a modified client can do this.
- [ ] Invisible Unicode format characters (`\p{Cf}`, such as `U+200B`) get through nickname cleaning. A name can look blank or identical to another player's.
- [ ] Each name or settings change writes a row with no rate limit. Repeated changes can use up the day's writes for every room.
