# Architecture

Where Anlio is going. Each section says what is built today and what is planned, with the milestone from the [roadmap](ROADMAP.md). Decisions are linked by number from [DECISIONS.md](DECISIONS.md).

## Overview

One Cloudflare Worker does two jobs ([D1](DECISIONS.md#d1-run-everything-on-the-cloudflare-workers-free-plan)):

- It serves the React client as static files. Room links like `/ABCD` get `index.html` ([D4](DECISIONS.md#d4-worker-code-runs-only-for-room-traffic)).
- It routes WebSocket connections on `/parties/room/<CODE>` to that room's Durable Object ([D5](DECISIONS.md#d5-rooms-accept-websockets-only)).
- It hands out new room codes on `POST /parties/new` ([D51](DECISIONS.md#d51-the-server-makes-every-room-code)).

Each room is one Durable Object. Only the server makes room codes, and a room lets players in only after the Worker has handed its code out ([D51](DECISIONS.md#d51-the-server-makes-every-room-code)). `partyserver` handles routing and connections on the server, and `partysocket` connects and reconnects from the browser. The design targets a few rooms at a time, with 2 to 12 players each.

The Worker is served on the account's workers.dev address, `anlio.<subdomain>.workers.dev` ([D40](DECISIONS.md#d40-anlio-runs-on-workersdev)).

Status: built, and live since 2026-12-09.

## The room

The Room Durable Object ([room.ts](../src/server/room.ts)) owns everything about its game ([D2](DECISIONS.md#d2-the-server-runs-the-game)). It uses the WebSocket Hibernation API: when a room goes quiet, it leaves memory and stops costing duration, while players stay connected.

Each game is a module inside the room, picked by the host in the lobby ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby)). The room keeps the seats, the host, the settings, the chat, the lobby, the results, the alarm and the cleanup. The module brings its settings, starts a game, handles its intents and its alarm, ends a step early when players leave, catches up a joiner and says who is done with the current step. It returns the messages to send everyone, so each player still gets only what they may see. Built, with trivia as the only game so far; Blackjack, with everyone playing at once, comes next ([roadmap](ROADMAP.md#milestone-9-more-games)).

### Game flow

1. **Home**: create a room, whose code the server picks, or join with a code. A code nobody created gets "Room ABCD doesn't exist". A nickname is the only setup. Built.
2. **Lobby**: the share link with a Copy button ([D36](DECISIONS.md#d36-a-button-copies-the-room-link)), the player list with the host marked, and a Start button for the host, who can start alone ([D22](DECISIONS.md#d22-one-player-can-start-a-game)). The host picks the question count (5 to 20), the seconds per question (10 to 30) and the category, and everyone else sees the choices change ([D35](DECISIONS.md#d35-the-hosts-settings-live-in-the-lobby)). Built.
3. **Round**: the host's number of questions and seconds each, 4 options in shuffled order, with a timer bar ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left)). A question ends early once every player still connected has answered ([D25](DECISIONS.md#d25-a-question-ends-when-everyone-has-answered)).
4. **Reveal**: about 4 seconds showing your result in a banner, the four options again with the right one marked and the avatars of who picked each ([D50](DECISIONS.md#d50-the-reveal-shows-who-picked-each-option)), who scored on the question and the scores. Right, wrong and no answer each have their own icon, words and colour ([D30](DECISIONS.md#d30-the-reveal-says-right-or-wrong-with-an-icon-words-and-colour)). Built.
5. **Results**: the final scoreboard, then "Play again" takes everyone back to the lobby of the same room.

Built.

### Scoring

A correct answer scores 50 plus a speed bonus of up to 50: `50 + 50 × (time left ÷ time limit)`, rounded, using the time the server received the answer. The time limit is the game's, so a correct answer scores 50 to 100 at any length ([D35](DECISIONS.md#d35-the-hosts-settings-live-in-the-lobby)). A hard question scores double, 100 to 200, and the question screen marks it "×2" ([D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)). A wrong or missing answer scores 0. Each player gets one answer per question, and answers after the deadline are ignored. Players who leave keep their score on the scoreboard ([D26](DECISIONS.md#d26-players-who-leave-keep-their-score)).

Built, with Vitest tests ([D15](DECISIONS.md#d15-tests-for-pure-logic-first)).

### State and timers

The room keeps its phase (lobby, question, reveal, results), the question order, the time limit, the current question, the deadline, the answers and the scores in Durable Object storage ([D27](DECISIONS.md#d27-the-game-is-one-storage-key)). The host's settings for the next game sit under their own key ([D35](DECISIONS.md#d35-the-hosts-settings-live-in-the-lobby)), and so do the ids of the questions already played ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db)). Each question and each reveal sets an alarm for when it ends, and the alarm moves the game to the next phase. Results wait for the host's "Play again". Because both live in storage, a room that hibernates mid-question picks up where it left off. Timers never use `setTimeout`, which is lost on hibernation and keeps the object awake.

When the last player leaves, the room keeps its seats and game for 2 minutes. If nobody comes back by then, it clears its storage. That wait uses the same alarm as the game timer, since a Durable Object has one alarm. The first player back puts the game's alarm back ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)). A room whose code was handed out but that nobody joins clears after the same 2 minutes.

Built.

### Players and the host

Built: each tab makes a secret token and sends it in `join`. The room keeps its seats in storage, each with the token, a public id from the server, the name and an avatar colour, in join order. Other players only ever see the public id ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)).

- A reload or a dropped connection comes back to the same seat, with its name, score and host role.
- A seat with no open connection is away. It stays until the next game starts or the host presses Play again.
- A new tab in the same browser can take back an away seat with `resume`, the browser's last token for the room.
- A second connection on a seat replaces the first, which stops reconnecting.
- The host is the earliest-joined seat that is connected, so the role moves on while the host is away and comes back with them.
- A room holds at most 12 seats, away ones and watchers included. A full room turns away anyone who would need a new seat; anyone with a seat can still come back.
- No two seats share a name, ignoring case. The server adds the lowest free number ("Ana 2"), cutting the name to fit 20 characters. A player keeps that name on reload while nobody else has it.
- A new seat gets the avatar colour the fewest seats have, from four, and keeps it as long as the seat lasts ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)).

Someone who joins while a game runs watches it and plays from the next game ([D20](DECISIONS.md#d20-players-who-join-mid-game-watch)). The room records who is playing when the game starts and ignores answers from anyone else. `state` marks everyone else as watching, so their screen shows the question without answer buttons ([D29](DECISIONS.md#d29-the-server-says-who-is-watching-and-what-each-answer-scored)). Built.

## Message protocol

The types live in [protocol.ts](../src/shared/protocol.ts) and, for each game, in `src/shared/games/`. The server validates every incoming message: its type, its shape and a 1,024-character cap. A token, and `resume` when present, must be 32 lowercase hex characters. Nicknames are trimmed to 20 characters with markup removed. In `answer`, `questionIndex` is a whole number from 0 and `choice` a whole number from 0 to 3. In `settings`, `game` is a known game, or missing for trivia, `count` is 5, 10, 15 or 20, `timeLimit` is 10,000, 15,000, 20,000 or 30,000, and `category` is a known id. In `chat`, `id` is one of the preset phrases and emojis ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis)). Only the host may send `settings`, `start` and `playAgain`; anyone else gets an `error`.

Three close codes stop a page from reconnecting: 4001 when a newer connection took the seat, 4002 when the room is full and the join needed a new seat, and 4003 when nobody created the room. Neither of the last two sends a `welcome` or `error` first.

| Direction        | Built                                                                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client to server | `join {name, token, resume?}`, `settings {game, count, timeLimit, category}`, `start`, `answer {questionIndex, choice}`, `playAgain`, `chat {id}`                                                                                                                     |
| Server to client | `welcome {id}`, `state {roomCode, game, phase, players, settings}`, `question {index, text, options, tr?, hard, total, timeLimit, timeLeft}`, `reveal {correct, scores, answersByPlayer, pointsByPlayer}`, `results {finalScores}`, `chat {from, id}`, `error {code}` |

`game` is the running game, or in the lobby the next one, and `phase` is `lobby`, `question`, `reveal` or `results`, so the client can pick a screen from them. `lobby` and `results` are the room's; the phases between belong to the game. When the room moves to a question, a reveal or the results, it sends that phase's message first and `state` second, so a new screen finds its data already there. Going back to the lobby sends only `state`, and so does an answer that doesn't end the question. A player who joins mid-game gets what the others already have: the current `question` with the time it has left, the `question` and `reveal` during a reveal, or `results`. The client keeps the latest of each message.

Messages that don't fit the moment are ignored without an error: a second answer, a late answer, an answer for another question or from someone watching, and, from the host, `settings` and `start` outside the lobby and `playAgain` outside the results. So is a `chat` from someone watching or sent within 2 seconds of the same seat's last one.

`scores` and `finalScores` are lists of `{id, name, score}`, highest score first ([D24](DECISIONS.md#d24-scores-are-a-sorted-list)). `welcome` goes only to the socket that joined and tells it its public id. Each entry in `players` is `{id, name, isHost, watching, away, answered, score, colour}`, in join order. `watching` is true for someone who isn't in the running game ([D29](DECISIONS.md#d29-the-server-says-who-is-watching-and-what-each-answer-scored)) and `away` for a seat with no open connection. `answered` is true during a question for a player whose answer the server stored. `score` is the running game's score, 0 in the lobby and for watchers. `colour` is the seat's avatar colour, from 0 to 3 ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)). `text` and `options` are English, and `tr`, when the question has a Turkish version, is `{text, options}` with the options in the same order ([D48](DECISIONS.md#d48-each-player-sees-their-own-language)). `error` carries a code, such as `nicknameRequired`, and the client has the words. `hard` is true for a question that scores double ([D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)). `timeLeft` is the milliseconds left when the server sent the question ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left)). `total` and `timeLimit` are the running game's number of questions and milliseconds per question. `settings` in `state` is `{game, count, timeLimit, category}` for the next game ([D35](DECISIONS.md#d35-the-hosts-settings-live-in-the-lobby)). `answersByPlayer` maps a player id to their choice and leaves out players who didn't answer. `pointsByPlayer` maps the same players to the points their answer scored. `start` carries no settings; the room uses the stored ones. `chat` goes to everyone, the sender included, with `from` the sender's public id, and is never stored ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis)).

## Client

Built: Tailwind CSS with the design tokens in `@theme` as the only colours ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library)), small shared pieces in `src/client/ui/`, and one folder per screen in `src/client/screens/`: Home, Connecting, Lobby, Question, Reveal and Results. A `useRoom` hook owns the socket, the latest server state and this player's answer, so screens only render props and call back. Create and Join wait on Home with their button pushed in, a spinner after 1 second and a Cancel after 10, and the room appears whole with the server's first `state` ([D46](DECISIONS.md#d46-create-and-join-wait-on-home-until-the-room-answers)). `Room.tsx` picks the screen from the phase in `state` and draws one card around it, so the sidebar and the strip stay mounted between phases ([D47](DECISIONS.md#d47-the-room-keeps-one-card-across-phases)). Phone layout comes first. Nicknames are remembered per browser and per tab ([D7](DECISIONS.md#d7-nicknames-are-remembered-in-the-browser)).

The timer bar counts down from the time left when the question arrived, on the `performance.now()` clock ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left)); with reduced motion it moves once a second. Answer buttons are the 3D `Button` in the four answer colours ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library)). After answering, the pick stays pressed and the others fade until the reveal. The bar turns red for the last 5 seconds.

Built: short CSS animations mark what appears: each new screen, the reveal's banner and right answer, the points just scored, new players in the player list and the ✓ for an answer. Only transforms and opacity move, none takes longer than 300 ms, and with reduced motion they don't play. Reordering and leaving stay instant ([D38](DECISIONS.md#d38-short-css-animations-when-something-appears)).

Built: short tones made with Web Audio mark an answer locking in, the reveal's right, wrong or time's up, and the results. Audio starts on the player's first click, and a speaker button beside every title mutes it per browser. The tones are made in the page, from oscillators ([D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted)).

Built: from Tailwind's `md` breakpoint (768 px), a players sidebar sits beside the card in the lobby, the questions and the reveals. It shows avatars that keep their colour, the host badge, scores, who has answered and who is away, and takes over the lobby's player list and the reveal's scores there. The results show only the card, whose final scores would repeat it. Narrower screens get a strip of avatars above the title during questions and reveals, and keep the lobby list in the card ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)).

Built: English and Turkish, each player in their own language within one room. The words live in `src/client/i18n/`, and the server sends ids and codes, never words. A browser set to Turkish starts in Turkish, and a button on Home switches language for the browser ([D48](DECISIONS.md#d48-each-player-sees-their-own-language)).

Built: a chat with only preset phrases and emojis. Your own row or avatar opens them, and a pick shows for 3 seconds where the sender is: an emoji in their avatar, a phrase in a speech bubble beside it, in the player list, the sidebar, the phone strip or the results. Watchers can't send, and each player sends at most one every 2 seconds ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis)).

## Questions

Built: our own questions, 45 in each of seven categories, General knowledge, Video games, Film & TV, Football, Geography, History and Tech & internet, in `data/questions/<category>.json` ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db)). Claude drafts them and checks each answer against a source, and the owner approves each one. The host picks one category or "Any category", which plays all seven. [data/README.md](../data/README.md) shows an entry and how to add questions and categories. A question can carry a Turkish version beside the English one; until it does, Turkish players see it in English ([D48](DECISIONS.md#d48-each-player-sees-their-own-language)).

Each game takes 1 hard question in 5 (1 in a 5-question game, 4 in 20), picks the rest from the normal ones, shuffles them together and shuffles each question's options. A room doesn't repeat a question until it has played every question of that level in the category. The played ids live under their own storage key, and when a level has run out, its round starts over. They go when the room clears, so a new room can repeat questions ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db), [D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)).

The Worker bundles the question files, so the game calls no outside service while running.

## Limits we design around

| Limit                               | Free plan                                                                             | Source                                                                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Worker requests                     | 100,000 a day, then 429 on `/parties/*`, which runs the Worker first                  | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| Worker CPU time                     | 10 ms per request                                                                     | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)                                                                                                            |
| Worker size                         | 64 MiB uncompressed; Anlio's is about 188 KiB with the 315 questions in two languages | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)                                                                                                            |
| Durable Object requests             | 100,000 a day, including alarms, RPC calls and incoming WebSocket messages            | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)                                                                                          |
| Durable Object duration             | 13,000 GB-s a day                                                                     | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)                                                                                          |
| Durable Object storage rows written | 100,000 a day                                                                         | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)                                                                                          |
| Static file requests                | Free and unlimited                                                                    | [Static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)                                                                               |

Daily limits reset at 00:00 UTC. The pricing page counts incoming WebSocket messages 20 to 1 for billing, but doesn't say whether the Free plan's daily limit counts them that way, so plan for one request per message. For the design, that means: keep message handlers small, count storage writes against the 100,000 rows a day, and keep page loads on static files.

Key-value writes, deletes and each `setAlarm()` count as rows written. A game writes about one row per answer, plus the game and its alarm at each phase change: about 160 rows for 12 players over 10 questions, and about 320 over 20. Seats add a row when a player first joins, takes a seat back or changes name, one when the room empties, one when the first player comes back, and one each time `start` or `playAgain` drops away seats; reconnecting writes nothing. Each change to the host's settings adds one, and so does each game start, for the played ids. Each new room adds three: the `claimed` key and its clearing alarm when Create claims the code ([D51](DECISIONS.md#d51-the-server-makes-every-room-code)), and PartyServer's `__ps_name` record when the first player connects (read in its `dist/index.js`). Chat writes nothing. That makes about 180 rows, or roughly 550 such games a day; with 20 questions, about 340 rows, or roughly 300 games. The pricing page doesn't say how many rows `deleteAll()` counts when a room clears.
