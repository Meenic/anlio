# Development

How Anlio works today and how to work on it. For where it's going, see [ARCHITECTURE.md](ARCHITECTURE.md).

## What works today

- English and Turkish. A browser set to Turkish starts in Turkish, and the button beside the mute button on Home switches language; the browser remembers it. Players in one room can each use their own. 311 of the 315 questions have a Turkish version; the four about English words show in English to everyone ([D48](DECISIONS.md#d48-each-player-sees-their-own-language)).
- Create a room or join one with its code or share link. The button stays pushed in and the form locks until the room answers, then the room shows whole. If the wait passes 1 second, the label turns into a spinner, and past 10 seconds "Still connecting…" offers Cancel. A reload, back or forward into a room shows only the background, and past 1 second a card with a spinner and the same Cancel ([D46](DECISIONS.md#d46-create-and-join-wait-on-home-until-the-room-answers)).
- A Copy link button under the lobby's link copies it and shows "Copied!" for 2 seconds. If copying fails, it says so and the link stays on screen to select by hand.
- The lobby lists everyone in the room, marks the host, and updates live as people join and leave.
- From 768 px wide (Tailwind's `md`), a players sidebar sits beside the card in the lobby, the questions and the reveals. Each row has the avatar, the name, the host badge and "you", "away" or "watching". During the game it is sorted by score with watchers last, and shows each player's score, a ✓ for everyone who has answered the current question, and in the reveal the points just scored. It replaces the lobby's player list and the reveal's scores at that width. The results show only the card.
- On narrower screens, the questions and reveals show a strip of avatars above the title: the players in the game, in join order, with a ✓ badge once they have answered, an outline only while they are away, and a white ring around you. The lobby keeps its list in the card.
- Every seat keeps its avatar colour from when it joined. A new seat gets the colour the fewest seats have, so the first four players never share one and nobody's colour changes when someone leaves.
- Each tab keeps a secret token, so a reload or a dropped connection comes back to the same seat: same name, score and host role. Meanwhile the player lists say "away" and the reveal and results scores show "(away)", and the host role goes to the next player who joined until the host is back.
- A closed tab can come back: open the room again in the same browser, and the new tab takes the seat while it is away.
- A second tab with the same token takes the seat, and the older tab stops with "Playing in another tab". A tab opened by this one with an opener starts with a copy of its sessionStorage, token included.
- A room holds 12 seats, away players and watchers included. A 13th player gets "Room ABCD is full" under the form on Home, and the page stops trying. Players who already have a seat can still come back, by reloading or by taking back their away seat in a new tab.
- No two players share a name. The server adds a number, ignoring case: "Ana", then "Ana 2", cutting a long name so the number fits 20 characters. A player keeps their number on reload, even after the first Ana leaves.
- An empty room keeps everything for 2 minutes. If nobody comes back by then, it clears.
- The host starts a game from the lobby, even alone. Everyone else sees who will start it.
- Two games: Trivia and Blackjack. The host picks one in the lobby, on a two-part switch above its settings, and everyone else sees a line like "Blackjack · 10 rounds · 20 s to play". Switching back gives a game the choices this page last saw for it ([D53](DECISIONS.md#d53-blackjacks-rules)).
- For trivia, the host picks the number of questions (5, 10, 15 or 20), the seconds per question (10, 15, 20 or 30) and the category: Any category, General knowledge, Video games, Film & TV, Football, Geography, History or Tech & internet. Everyone else sees a line like "10 questions · 15 s each · Any category" change as the host picks. The settings stay for Play again and when the host role moves on, and go back to 10, 15 and Any category when an empty room clears.
- The questions are our own: 45 in each category, 10 of them hard ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db)). Each game takes 1 hard question in 5, shuffled in with the normal ones. A hard question shows "×2" above it and scores double ([D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)).
- A room plays every question of a level in the category before that level starts over. The game where it runs out takes the last new ones and fills up with repeats, in random order.
- A game is the host's number of questions and seconds each: the question, four answer buttons and a timer bar. An answer locks in straight away, and the question ends early once everyone has answered. An answer or chat picked while the page is reconnecting is dropped, and the buttons stay open.
- The timer bar turns red for the last 5 seconds.
- Short animations show what changed ([D38](DECISIONS.md#d38-short-css-animations-when-something-appears)). Each screen's contents fade in, the reveal's banner pops in and the right answer bumps once, the "+N" and new score of each player who scored pop in, new players fade into the player list, and the ✓ for an answer grows in. Players changing places in the sidebar and players leaving still jump. With reduced motion none of these play.
- Short sounds mark your answer locking in, the reveal (right, wrong or time's up) and the results ([D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted)). They start after your first click on the page. The speaker button beside every title mutes them, and the browser remembers it. The last seconds of a question stay silent; the red bar marks them.
- A chat with only preset phrases and emojis ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis)). Tap your own row in the player list, the sidebar or the results, or your own avatar on the phone strip, to open 12 phrases, such as "Nice one!" and "Skill issue", and 10 emojis, such as 🤡 and 💩. Until you first chat, your avatar has a small chat badge. Everyone sees your pick for 3 seconds: an emoji fills your avatar, and a phrase shows in a speech bubble pointing at it. In the results, which have no avatars, both show in a bubble over your row. It works in every phase, and an open picker stays open when the phase changes. A tap anywhere else closes it and still does what it tapped, so tapping an answer answers. Watchers can't open the picker. After a message its choices grey out for 2 seconds, and the server drops anything faster.
- A 4-second reveal follows each question: a banner with your result and points, the four options with ✓ on the right one and ✗ on your wrong pick, and the scores (in the sidebar on wide screens). Each option shows the small avatars of the players who picked it, most points first, yours included; watchers see them too. From 5 pickers, 3 avatars and "+N" show. Screen readers hear "(picked by Ana, Bo, and Cy)" ([D50](DECISIONS.md#d50-the-reveal-shows-who-picked-each-option)).
- The results show the final scores, including players who left. The host's Play again takes everyone back to the lobby.
- Someone who joins mid-game sees the questions and reveals without answer buttons, and plays from the next game.
- Blackjack ([D53](DECISIONS.md#d53-blackjacks-rules)): the host picks 5, 10, 15 or 20 rounds (10 by default) and 10, 15, 20 or 30 seconds for each round's play (20). Everyone starts with 1,000 chips. The game ends early if everyone runs out.
- Each round starts with [12 seconds to bet](DECISIONS.md#betting-with-friends). Add chips, Clear, Repeat the last opening stake or choose Max. Confirm once to play. Choose 10 to 500 in steps of 10, or your exact balance up to 500. Miss the deadline and your balance stays the same. If nobody bets, the round counts and the deal is skipped.
- The Room deals in two passes, with each bettor in seat order and the dealer last. The dealer's second card lands face down. A natural shows as the second card lands. The full play clock starts after the deal. Everyone plays at once: Hit, Stand, or Double on the first two cards with the chips for it. A hand at 21 stands by itself, and a natural is done at the deal. The player list shows a ✓ for each player who is done, and the round ends once every connected player is. A hand still playing when the timer bar runs out stands.
- Then the dealer turns the card over and draws to 17, standing on a soft 17. If every bettor went bust, the dealer skips the draws. Each hand pays 1:1 for a win, 3:2 for a natural, the bet back for a tie. A banner shows your result. Each other hand shows the change in chips. The balance, rankings and results change together after the dealer's final total. The result stays for 3.5 seconds before betting or the final scores. The countdown rounds up. A dealer's natural skips the players' turn.
- The table shows the dealer, your stake, your hand and both totals. Soft hands show both values, like `7 / 17`. A bust turns the total red straight away. Double shows two stacks and the new stake. When it's unavailable, the button explains whether you already hit or need more chips. A natural gets a yellow 21. The buttons give way to your hand’s status and result.
- Chip buttons clink and update the stack preview. A check mark confirms the bet. You hear a paper slide as your cards and the dealer’s land, a snap at the flip and a soft tap for Stand. A natural has its own accent. You hear a win, loss or push when the chips settle. Watchers hear only the final results ([D54](DECISIONS.md#blackjack-sounds)).
- On phones, one friend shows under the controls. Two also fit when the screen is at least 50 rem tall. Otherwise, use the Friends button for two or more. Chat stays in the avatar strip. From 768 px, the sidebar has the hands, bets and scores in one list. It scrolls on its own. A watcher sees the table without the controls.
- The final scores show chip balances in each player's language. The top balance gets a crown, including ties, unless everyone finished on zero.

Limits of the layout today ([D32](DECISIONS.md#d32-a-players-sidebar-on-desktop-and-a-strip-on-phones)):

- There are four avatar colours, so from the fifth player on, colours repeat. The initial and the name tell players apart.
- The phone reveal fits a 375×667 screen with three players only when the question, the banner and every option take one line each. Each extra line pushes the last score row further below the fold.
- A reveal option with avatars keeps the same width free on its left, so its text stays centred, and that leaves less room for the text. At 375 px, with 4 avatars, "Ubisoft Montreal" takes two lines; 1 avatar takes as much room as a ✓ or ✗.
- From 9 players the strip takes two rows at 375 px. In the lobby and trivia with a full room the sidebar is taller than an 800 px window, so the page scrolls.
- Long names end in "…" in the lists. In the sidebar during a reveal, the host's row with "+200" and "2400" leaves the name about 50 px, so most names show their first four or five letters. The phone reveal leaves about 145 px.

Limits of seats today ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)):

- A question ends once every connected player has answered ([D25](DECISIONS.md#d25-a-question-ends-when-everyone-has-answered)). A player who is reloading counts as away for that moment, so if everyone else has answered, they miss the question.
- The browser remembers one token per room, the last tab's that joined. With two tabs open, closing the other one loses its seat to new tabs.
- Away players stay until the host starts the next game or presses Play again. A name changed when taking a seat back shows in the player list, but the running game's scoreboard keeps the name from its start ([D24](DECISIONS.md#d24-scores-are-a-sorted-list)).
- A lobby with away seats can be full while fewer than 12 are connected. Away seats go only when the host starts a game or presses Play again.

Limits of Blackjack today ([D53](DECISIONS.md#d53-blackjacks-rules), [D54](DECISIONS.md#d54-blackjack-betting-and-table-pacing)).

- The moves are Hit, Stand and Double. A leader can deliberately miss bets to protect a lead.
- The clock starts from the time left when a message arrives. A last-moment move can still reach the Room late. A tab that returns mid-sequence skips past effects.
- A hand saved before player bets has no opening stake on record. The table shows its current stake without a Double label.
- The expanded friends list can take the page past the bottom of a phone. If the heading has scrolled out of view, the dealer's turn brings it back.
- A page remembers each game's choices only from the `state` it has seen. After a reload, switching to the other game gives it its defaults.
- An older open page may need a reload to show dealing. A saved hand from before betting keeps its stake and any settlement. Betting starts next round.

Limits of the questions today ([D44](DECISIONS.md#d44-our-own-questions-replace-open-trivia-db), [D45](DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)):

- A room forgets which questions it played when it clears, 2 minutes after the last player leaves. A new room can repeat them.
- "Any category" and the seven categories share one list of played ids. When "any" runs out of a level and starts it over, that level starts over in every category too.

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
| `pnpm test`      | Runs the Vitest tests once                                                    |
| `pnpm deploy`    | Builds and deploys with `wrangler deploy` (the owner runs this)               |

## How dev works

`wrangler dev` runs the Worker and the Room Durable Object locally in `workerd`, the same runtime Cloudflare uses. Before it starts, and again whenever a file in `src/` changes, it runs `vite build` into `dist/client` and reloads the Worker. Open pages reload when the client changed ([D8](DECISIONS.md#d8-wrangler-dev-builds-the-client)). Pages that lose their connection, for example when you restart `pnpm dev`, reconnect and rejoin by themselves.

Local Durable Object data lives in `.wrangler/state`, which git ignores. A game left running when you stop `pnpm dev` stays there with its alarm. On the next start the alarm fires, finds nobody connected and clears the room.

Rooms hibernate locally too. A room that sits idle for a while mid-question leaves memory and reloads the game from storage when its alarm or the next message arrives.

## How the room runs a game

[room.ts](../src/server/room.ts) keeps the whole game under one storage key, `game`, with the synchronous KV API ([D27](DECISIONS.md#d27-the-game-is-one-storage-key)). No key means the room is in the lobby. The seats live under a second key, `players`, and the host's settings under a third, `settings`. `onStart()` loads all three after every wake, and every change writes back straight away. A fourth key, `played`, holds the ids of the questions already played; only trivia's `start` reads and writes it. A fifth, `claimed`, marks a room whose code the Worker handed out ([D51](DECISIONS.md#d51-the-server-makes-every-room-code)). `claim()`, which the Worker calls over RPC, sets it and the 2-minute clearing alarm, reading storage itself because RPC skips `onStart()`; `onStart()` loads it.

Players and seats ([D31](DECISIONS.md#d31-players-get-a-secret-token-and-a-public-id)):

- `join` carries the tab's token, 32 hex characters, and sometimes `resume`, the browser's last token for the room. [players.ts](../src/server/players.ts) picks the seat: the token's own seat, then an away seat named by `resume`, which moves to the new token, then a new seat with a random public id, unless the room already has 12 seats. It also picks the name: the one asked for, or the lowest free number of it, and a seat keeps its numbered name while nobody else has it. A new seat gets the avatar colour, 0 to 3, that the fewest seats have. The token stays on the server; everyone sees only the id.
- The socket's state holds just the seat's id. `state`, the game's messages and `chat` go only to sockets with one, since PartyServer's `broadcast()` would also reach sockets that never joined. A socket that already has one ignores another `join`. The joining socket gets `welcome {id}`, and any other socket on that seat loses its seat id and is closed with code 4001, so a message still on its way from it is dropped. A join that needs a new seat in a full room is closed with 4002 and gets no `welcome`. The client doesn't reconnect after either code.
- A room with no seats and no `claimed` key closes any socket that sends a message with 4003 and deletes PartyServer's `__ps_name` record, so it stores nothing. The client doesn't reconnect after 4003 either.
- A seat with no open socket is away. That comes from the open sockets, so a drop writes nothing. The host is the earliest-joined seat that is connected.
- `start` and `playAgain` drop away seats.
- When the last player leaves, the alarm moves to 2 minutes later. A socket without a seat id that closes, because it never joined or was replaced, changes nothing. The game's deadline stays as it was. The first player back sets the alarm to the game's end again, so an overdue question or reveal ends at once. An alarm that finds nobody connected clears the room with `deleteAll()`.
- A socket that ends in an error, such as an invalid WebSocket frame, gets PartyServer's `onError` instead of `onClose`. The Room logs the error and then does what `onClose` does.

The room runs each game through a module ([D52](DECISIONS.md#d52-more-games-share-one-room-picked-in-the-lobby)). [games/module.ts](../src/server/games/module.ts) says what a module gives: checking and loading its settings, checking its intents, `start`, `act` for an intent, `onAlarm`, `onLeave`, `catchUp` for a joiner, and `done`, whether a player has done what the phase asks. Every stored game has `kind`, `phase`, `endsAt` and `players`, the players at the start with their scores, so the room works out watchers, scores and results itself. A module changes the game in place and returns the messages to send, or null when nothing changed. The room's `change()` then saves the game, sends the messages and `state`, and sets the alarm when `endsAt` moved, so an answer that changes nothing else writes no alarm. [games/index.ts](../src/server/games/index.ts) maps each `kind` to its module and loads stored games and settings: a game without `kind` and settings without `game`, stored before modules, load as trivia. The modules are trivia, in [games/trivia/](../src/server/games/trivia/), and Blackjack, in [games/blackjack/](../src/server/games/blackjack/). `onAlarm` gets the connected players too, so a deal where every connected player is already done can go straight on.

Trivia:

- `settings` from the host in the lobby is stored, unless nothing changed, and sent to everyone in `state`. No key means the defaults. `game` names the game; a `settings` message without it is trivia's. `loadSettings()` checks the stored settings on load: a field that is missing or no longer valid gets its default, so an old category becomes Any category, and fields that no longer exist, such as the old difficulty, are dropped.
- `start` picks the set number of questions from the set category, 1 in 5 of them hard and unplayed ones first, stores the new played ids, shuffles the options, with a Turkish version's in the same order, stores the time limit with the game, records who is playing and sends question 0.
- Each phase change saves the game, sends the phase's message, then `state`. A question or a reveal then sets an alarm for when it ends; results wait for `playAgain`.
- `onAlarm()` moves question to reveal, then reveal to the next question or to results. An alarm that fires before the stored end time sets itself again.
- An answer is stored with `Date.now()` from when the message arrived. Points are added at the reveal. An answer that doesn't end the question sends `state`, so everyone sees who has answered.
- `state` works out each player's `answered` and `score` from the stored game, so they add no writes.
- `playAgain` deletes the key.
- `chat` from a joined player who isn't watching goes to everyone as `chat {from, id}`, unless the seat sent one less than 2 seconds ago ([chat.ts](../src/server/chat.ts)). The time of each seat's last message is kept in memory only, so chat writes nothing.

Blackjack ([D53](DECISIONS.md#d53-blackjacks-rules)):

- `start` sets every player's score to 1,000 chips and opens betting for round 0. The Room accepts one legal `bet` per eligible player by the deadline. Each confirmation saves the game. The last one also saves the deal when all connected players with chips are ready. Leaving can trigger the deal too. A confirmed stake stands even when its owner leaves. They can resume while play is open. Each new round needs a fresh confirmation.
- `dealing` shuffles a fresh 2-deck shoe, deals both passes and sets one alarm. The Room ignores moves until that alarm opens `play` with the full time limit. If the dealer has a blackjack or nobody connected needs to act, the alarm goes straight to the dealer's turn.
- A `move` counts only for the current round, before the deadline, from a player whose hand is still playing and has exactly the `cardCount` they sent, and for a double, whose chips cover it. It changes the hand in place and sends `table`, or moves to the dealer's turn once every connected player is done. Each accepted move writes one row for the game. A move that ends play writes a second row to set the dealer's alarm unless the deadline stays the same.
- The dealer's turn stands unfinished hands, draws if needed and settles all bets once. [Shared timings](../src/shared/games/blackjack-timing.ts) give the dealer 4.85 seconds plus 550 ms per draw. Its alarm opens betting again or shows the results.
- During betting, `table` has the confirmed bets and each player's most recent opening stake. It carries no cards. During dealing and play it leaves out the dealer's second card and the results. A player who joins mid-game gets the current `table`. The opening bets stay in `bets` through settlement. After a Double, the hand’s `bet` is twice its opening stake.

In [games/trivia/](../src/server/games/trivia/), [index.ts](../src/server/games/trivia/index.ts) is the module: its settings and `answer` checks, the phases and their messages. [bank.ts](../src/server/games/trivia/bank.ts) loads the question files and gives the questions in a category. [game.ts](../src/server/games/trivia/game.ts) holds the rules that need no storage or sockets: picking questions, hard ones and unplayed ones included, and shuffling them, whether an answer counts and points for an answer. [module.ts](../src/server/games/module.ts) also sorts scores. [players.ts](../src/server/players.ts) holds the seat rules. [messages.ts](../src/server/messages.ts) checks incoming messages, tokens and chat ids included, hands settings and intents to the games, and cleans nicknames. [chat.ts](../src/server/chat.ts) holds the chat rate limit. [codes.ts](../src/server/codes.ts) makes room codes. In [games/blackjack/](../src/server/games/blackjack/), [index.ts](../src/server/games/blackjack/index.ts) is the module and builds `table`, [game.ts](../src/server/games/blackjack/game.ts) holds the hand rules, the dealer's play and the payouts, and [deck.ts](../src/server/games/blackjack/deck.ts) shuffles the shoe. A hand's value is in [shared/games/blackjack.ts](../src/shared/games/blackjack.ts), since the table shows it too. Each has tests next to it, except trivia's `index.ts`, and `games/index.test.ts` tests loading stored games and settings.

## How the client follows the game

[useRoom.ts](../src/client/useRoom.ts) keeps the game, phase, players and settings from `state` and the latest `results`. It sends the tab's token from [storage.ts](../src/client/storage.ts) in every `join`, and takes this player's id from `welcome`. It hands every other message to each game's state, which ignores the others'. Trivia's [state.ts](../src/client/games/trivia/state.ts) keeps the latest `question` and `reveal` and this player's answer to the current question, cleared on a disconnect and when the room goes back to the lobby, and sends the answer through `useRoom`'s socket. Blackjack's [state.ts](../src/client/games/blackjack/state.ts) keeps the latest `table`. [Betting.tsx](../src/client/games/blackjack/Betting.tsx) keeps edits local. Confirm locks the controls until your bet appears or the phase or round changes. Each move locks the buttons until this player's changed hand is on screen or the round changes. Other players' moves leave the lock alone. On disconnect it drops the pending action and waits for `welcome` and a fresh `table` before allowing another action. A tab open from before `cardCount` was added needs a reload to play Blackjack. [Room.tsx](../src/client/Room.tsx) shows the lobby and the results itself, and asks the running game's `screen.tsx` for the title, contents and points of a game phase.

- [App.tsx](../src/client/App.tsx) keeps Home on screen while a Create or Join connects, and mounts `Room` beside it, which draws nothing until `useRoom` has its first `state` ([D46](DECISIONS.md#d46-create-and-join-wait-on-home-until-the-room-answers)). `useRoom` then calls `onReady`, and `App` pushes the URL, saves the nickname and drops Home in the same render. A `ref` tells the socket handlers whether that `state` came, since they can run again before React re-renders. Create first asks `POST /parties/new` for a code. Until it comes, `pending.room` is null and no `Room` mounts; a counter drops a code that comes after Cancel or a history move, and a failed request shows "Couldn't create a room" on Home. Before the first `state`, an `error` or close code 4002 or 4003 calls `onFail` instead, and Home shows the reason; after it, they show in the room as before. A tab that opens a room's URL with this tab's nickname shows `Connecting` instead of Home, and Cancel there holds the room so Home shows its Join form. Every back or forward bumps a counter in `Room`'s key, so it connects afresh. `useAfter` gives the 1-second spinner delay and the 10-second `StillConnecting`. `Connecting` mounts hidden for its first second, so its 10 seconds start with the wait. Home fills in this tab's nickname if it has one, else the browser's last, and after a failed or cancelled wait it focuses the button that started it.
- The host's lobby has the game picker ([GamePicker.tsx](../src/client/screens/Lobby/GamePicker.tsx)), radio buttons styled as one switch, and the game's own `SettingsPicker.tsx`: three `<select>`s for trivia and two for Blackjack, with a chevron icon in place of the browser's arrow (`ui/Select.tsx`). A change shows straight away and goes to the server as `settings`; the next `state` confirms it. `useRoom` keeps the latest settings it has seen for each game, so picking a game sends what it last had, else its defaults from `GAME_DEFAULTS`. Everyone else sees the game's name and its `summary.ts` line.
- "Question n of N" and the timer bar's full length come from `total` and `timeLimit` in `question`.
- [timeline.ts](../src/client/games/blackjack/timeline.ts) works out what to show from the latest table and the time left. It shows a final Hit or Double even if it comes with the dealer's cards. The Room sends the settled scores in `state` after the dealer table. Until payout, the page subtracts each change from those scores before sorting either list. That works after a reload too.
- When a `question` or a `table` arrives, the game's state adds `timeLeft` to `performance.now()` ([D28](DECISIONS.md#d28-the-timer-bar-counts-down-from-the-time-left)). The timer bar ([ui/TimerBar.tsx](../src/client/ui/TimerBar.tsx)) draws towards that point with `requestAnimationFrame`, which most browsers pause in background tabs, so a tab you come back to jumps to the right place. With reduced motion it moves once a second.
- Answering locks the buttons straight away, if the socket is open. `useRoom` sets PartySocket's `maxEnqueuedMessages` to 0: while offline, `send()` drops the message and returns false, since a queued one would reach the Room before `join`. Trivia's answer and chat lock only when it returns true. Settings, Start and Play again sent offline are dropped too. The server can still ignore the answer, for example when it arrives after the deadline; the reveal shows what the server counted. A disconnect or a reload forgets the pick, so an answer lost with the connection can be given again. When `state` says this player has `answered`, all four buttons lock with none pressed.
- A player marked `watching` in `state` gets the options as flat tiles instead of buttons, and no result banner or ✗ in the reveal.
- `Room.tsx` draws one `Card` for every phase and puts the screen's contents in it ([D47](DECISIONS.md#d47-the-room-keeps-one-card-across-phases)). It builds the players sidebar (`PlayerList`) for the lobby and both games, and the phone strip (`PlayerStrip`) for both games. `Card` shows the strip above the title below `md` and the sidebar beside the card from `md`. The lobby card reuses `PlayerList` on phones.
- The sidebar and strip stay mounted between those phases, so their state, a chat bubble's animation and an open picker carry over. `Card` keys its contents by the `screen` name `Room` passes, so they fade in on each new screen. `PlayerList` fades a row in when it mounts, so only new players fade in, and score pops follow `pointsByPlayer` ([D38](DECISIONS.md#d38-short-css-animations-when-something-appears)). The results have no sidebar, so Play again mounts it, and every row fades in.
- `ChatPicker` closes on Escape or a pick, then focuses the button that opened it, which `PlayerList`, `PlayerStrip` or `Scoreboard` passes as `opener`. A `pointerdown` outside the picker and the opener closes it without stopping the event.
- `useRoom` keeps the chat message showing for each player and removes it after 3 seconds, unless a newer one from that player replaced it. `Room.tsx` passes them to `PlayerList`, `PlayerStrip` and the results' `Scoreboard`, and, for a player who isn't watching, the `chat` that turns their own row or avatar into the button for `ChatPicker`. [chat.ts](../src/client/chat.ts) tells emojis, which go in the avatar, from phrases, which go in a `ChatBubble`. The badge goes away once the browser's localStorage says it has chatted ([D43](DECISIONS.md#d43-a-chat-with-only-preset-phrases-and-emojis)).
- [LangProvider.tsx](../src/client/i18n/LangProvider.tsx) picks the language: the browser's saved pick, else the first of `navigator.languages` that we have, else English. Components call `useLang()` from [lang.ts](../src/client/i18n/lang.ts) for `t`, the words from [en.ts](../src/client/i18n/en.ts) or [tr.ts](../src/client/i18n/tr.ts), and `lang`. `questionText()` gives a question's Turkish version to Turkish players and the English otherwise. Error codes, category ids and chat ids from the server become words through `t` ([D48](DECISIONS.md#d48-each-player-sees-their-own-language)).
- [sound.ts](../src/client/sound.ts) makes one `AudioContext` on the page's first `click` and resumes it on any later click while it isn't running. Trivia plays a click when you lock in an answer. `Room.tsx` plays the trivia reveal and the final results on a screen change. A sound asked for while the context isn't running is skipped, unless a click's `resume()` starts it within 250 ms ([D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted)). The mute setting lives in `sound.ts` and in localStorage; another open tab sees a change after a reload.
- [Blackjack sounds](../src/client/games/blackjack/sounds.ts) mix short tones and filtered noise in a mono buffer. The slide starts 56 ms before a flying card lands. Hit and Double start it when the new card appears. A natural waits for the face to show.
- [Table.tsx](../src/client/games/blackjack/Table.tsx) compares consecutive visible frames with [tableSounds](../src/client/games/blackjack/result.ts). The first frame after joining or returning sets the starting point. Later cards and payouts sound once, even if the Room sends the table again. Only the bet picker resets by round, so consecutive empty rounds reset it too.

## Project layout

```
index.html              Vite entry
src/client/             React app
  main.tsx              mounts <App />
  index.css             Tailwind import and design tokens (@theme)
  App.tsx               picks Home or Room from the URL, and keeps Home up while a room connects
  useAfter.ts           true once some time has passed, for the spinner and "Still connecting…"
  Room.tsx              connects with useRoom and picks the screen from the game and phase
  useRoom.ts            owns the socket and the room's latest state, and hands game messages on
  storage.ts            nickname, room tokens, mute, the chat badge and the language in localStorage and sessionStorage
  sound.ts              the Web Audio sounds and the mute setting
  chat.ts               which chat messages are emojis and which are phrases
  i18n/                 en.ts and tr.ts (the words), lang.ts (useLang, languages), LangProvider.tsx
  screens/Home/         create or join a room
  screens/Connecting/   the spinner while a reload, back or forward rejoins a room
  screens/Lobby/        share link and button, player list, game picker, the game's settings and Start button
  screens/Results/      final scores and Play again
  ui/                   AnswerTile, Avatar, Button, Card, ChatBubble, ChatPicker, Field, LangButton, MuteButton, PlayerList, PlayerStrip, Scoreboard, Select, Spinner, StillConnecting, TimerBar, icons
  games/screen.ts       what a game gives Room.tsx for each of its phases
  games/trivia/         trivia's state, its screens (question, reveal) and what Room shows for each, settings picker and summary, reveal result
  games/blackjack/      Blackjack's state, chip picker, timeline, table and cards, what Room shows for each phase, settings picker and summary, table sounds
src/server/
  index.ts              Worker entry: hands out room codes, routes /parties/* to rooms
  room.ts               Room Durable Object: seats, host, settings, chat, alarms, runs the game's module
  games/
    module.ts           what a game module gives the room, score order, the results message
    index.ts            each game's module, loading stored games and settings
    trivia/
      index.ts          trivia's module: settings, answers, phases and their messages
      bank.ts           loads data/questions/ and gives a category's questions
      game.ts           question picking, answer rules and points
    blackjack/
      index.ts          Blackjack's module: settings, bets, moves, deals, the dealer's turn, the table message
      game.ts           hands, moves, the dealer's play and payouts
      deck.ts           the shuffled 2-deck shoe
  players.ts            seats: rejoining, taking an away seat back, the cap, names, the host
  chat.ts               the chat rate limit
  codes.ts              random room codes
  messages.ts           message validation, nickname cleaning
  *.test.ts             Vitest tests for the file of the same name
src/shared/
  protocol.ts           the room's message types and constants for both sides
  games/trivia.ts       trivia's settings, choices and messages
  games/blackjack.ts    Blackjack's settings, choices, cards, messages and hand values
  games/blackjack-timing.ts  deal and dealer timings
data/
  README.md             the question format, and how to add questions and categories
  questions/            one file of questions per category, and their CC BY 4.0 LICENSE
wrangler.jsonc          Worker, static files, Durable Object and build settings
vitest.config.ts        the Room tests in workerd, every other test in Node
LICENSE                 MIT, for everything except data/questions/
.github/workflows/      CI
docs/                   these docs
```

### Where does a new file go?

- Code used by both the client and the server, such as message types and limits: `src/shared/`.
- Room state: `src/server/`. Keep `index.ts` to routing. A rule that needs no storage or sockets goes in a plain function outside `room.ts`, so it can be tested.
- A game's rules: its module in `src/server/games/<game>/`, added to `GAMES` in `games/index.ts`. Its messages and settings go in `src/shared/games/<game>.ts`, and its screens and state in `src/client/games/<game>/`.
- A test: next to the file it tests, named after it, for example `game.test.ts`. A test that needs the Room, its sockets, storage or alarms goes in `src/server/room.test.ts`, which runs in `workerd`.
- A new room screen: its own folder in `src/client/screens/`, for example `screens/Lobby/Lobby.tsx`; a game's screens go in its own folder instead. A screen gets its data as props. A room screen returns only its card's contents, and `Room.tsx` draws the card and decides when it shows. Home and Connecting draw their own card, and `App.tsx` decides when they show.
- A piece used by more than one screen, such as a button: `src/client/ui/`. A piece only one screen uses stays in that screen's folder.
- Talking to the room: `src/client/useRoom.ts`. Screens never touch the socket.
- Words the player sees: a key in both `src/client/i18n/en.ts` and `tr.ts`, read with `useLang()`. Never in a component or from the server.
- A new colour, font or other design token: `@theme` in `src/client/index.css`.
- A question or a category: `data/questions/`, as [data/README.md](../data/README.md) says.

## Conventions

- TypeScript strict mode everywhere. Message types live only in `src/shared`.
- The server validates every incoming message. Never trust a value from the client.
- Phone layout first, then desktop.
- Short code comments: the fact, not the story. Reasons go in [DECISIONS.md](DECISIONS.md).
- LF line endings, set by `.gitattributes`.
- Style with Tailwind classes and the tokens from `@theme` (`bg-night`, `text-pop`), not new CSS files. oxfmt sorts the classes.
- Colours come only from the tokens in `@theme`. Tailwind's default palette is off (`--color-*: initial`), so a class like `bg-red-500` produces no CSS at all. A see-through colour gets its own token with the alpha built in, such as `shadow`, instead of an opacity modifier like `/25`. `transparent` and `current` still work ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library)).
- Motion is an `--animate-*` token in `@theme`, used as `motion-safe:animate-*` so reduced-motion settings skip it. Move only transforms and opacity, and stay under the button's 600 ms ([D38](DECISIONS.md#d38-short-css-animations-when-something-appears)).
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

The tests cover scoring with different time limits and hard questions, every entry in the question files, picking hard and unplayed questions, the answer rules, the seat rules with the cap, numbered names and avatar colours, message validation with tokens, settings, moves and chat ids, loading stored games and settings, those from before game modules and Blackjack's included, the chat rate limit, nickname cleaning, the reveal result behind the banner and its sound, who picked each option and in what order, picking the language, a question's Turkish text, the chat phrases fitting the picker in both languages, Blackjack's bet limits, saved hands, hand values with aces, moves, who is done, the dealer standing on soft 17, payouts, the shuffle and its unbiased random numbers, the dealer's hidden card staying out of `table`, the module's rounds, deadlines and early ends, and sounds through the deal, dealer turn, payout and catch-up. They run in Node.

[room.test.ts](../src/server/room.test.ts) runs the Room itself in `workerd`, through the Worker, with WebSockets ([D15](DECISIONS.md#d15-tests-for-pure-logic-first)). It covers handing out codes, joining, room messages reaching only joined sockets, a second `join` on one socket, reloads, `resume`, 4001, 4002 and 4003, a replaced socket's late answer, broken messages, the host's rights, chat, the empty room's 2-minute clearing, which an unjoined socket closing leaves alone and the last socket's close or error starts at once, a trivia game from start to Play again on its alarms, catch-up after a reload, the reloader's `answered` included, watchers, ending early when a player leaves, hibernation, and Blackjack with known cards. It checks bets, missed deadlines, leaving and rejoining, Double, the hidden card, a repeated Hit, a malformed move, settlement and the next betting window. Run only these:

```sh
pnpm exec vitest run --project room
```

Run `pnpm exec vitest watch` to rerun them on every save.

For a UI change, look for colours that skip the tokens: arbitrary values, colour codes and opacity modifiers outside `index.css`:

```sh
git grep -nE -e '-\[' -e '#[0-9a-fA-F]{3}' -e '(rgb|hsl|oklch)a?\(' -e '-[a-z]+/[0-9]' -- src ':!src/client/index.css'
```

Every hit needs a reason. Today there is one, in `Card.tsx`: `pt-[8vh]`, a spacing value the scale doesn't have.

Then try it the way a player would: `pnpm dev`, at least two tabs in the same room, at phone width (375 px) and desktop width. For a server change, also send a broken message and check that it gets an `error` reply instead of breaking the room.

For a change to the game loop or the game screens, play a whole game in at least two tabs, through the results and Play again. Answer from one tab only, let a question time out, and reload a player mid-question: it should come back in its seat with its score and answer buttons, locked if it had answered.

For a change to players or seats, also close a tab mid-game and open the room again in a new tab: it should take the seat back. Leave the room empty for over 2 minutes: rejoining should say the room doesn't exist. And send a `join` with a broken token from a raw WebSocket: it should get `Invalid message`. Fill a room made with `POST /parties/new` to 12 from raw WebSockets: a 13th join should close with 4002, and a reload of a seated player should still get in. A `join` to a code nobody created should close with 4003.

### Checking Blackjack moves

Play five rounds in two tabs through results and Play again. Check that chip taps send nothing. Hold a confirmation while the other player bets. The first player's controls should stay locked. Reload after confirming, miss a bet, let a round pass without bets and try Repeat after Double. Use a desktop and a 375 × 667 viewport. For the timing bug fixed in `6bc25b6`, delay one tab's outgoing Hit while the other stands. A local browser test can hold the message before it reaches the Room. The Stand should show up, all three controls should stay locked and another tap should send nothing. Release the Hit. Exactly one card should arrive. A new Hit is legal if the hand is still playing.

Drop the connection with a Hit pending. Rejoin the same seat. The buttons should stay locked through `welcome` until the fresh `table` arrives. A dropped move stays dropped. A move the Room already counted should be visible once. Reload mid-hand and let the deadline stand an unfinished hand. A malformed move such as `cardCount: 1` should get `invalidMessage`. A well-formed move for a different hand size should do nothing.

Reload during the deal and during the dealer's turn. Check that cards already down stay down. No move buttons should appear during the deal. A last Hit or Double should show before the dealer flips. Check the phone list and the desktop rankings before and after payout. On a short phone, expand two friends, scroll down and stand last. Check that the dealer comes back into view and that moving chips leave totals readable. Try a 500-chip Double and compare the stake, payout and final scores in both languages. With reduced motion the order stays the same and the cards appear in place.

Try [D54's checks](DECISIONS.md#checking-the-blackjack-redesign) with sound on and muted. In a full deal listen for four slides, two for you and two for the dealer. Return from another tab during the deal or payout. Past sounds should stay quiet. Use Tab and Enter or Space to bet and play. Hold Enter on Hit. If you can still play, focus should return to Hit unless you moved it elsewhere. Only a fresh press should draw another card.

## CI

[`.github/workflows/ci.yaml`](../.github/workflows/ci.yaml) runs on every push to `main`. It installs pnpm and Node 26 with `pnpm/setup`, installs dependencies from the lockfile, then runs `pnpm typecheck`, `pnpm lint`, `pnpm fmt:check`, `pnpm build` and `pnpm test`. It needs no Cloudflare login and no secrets.

A failed run shows a red cross next to the commit on GitHub. It doesn't block anything: there is no branch protection ([D14](DECISIONS.md#d14-commit-straight-to-main)). Fix it in the next commit.

See the latest runs:

```sh
gh run list --limit 5
```

## Deploying

Only the owner deploys ([D16](DECISIONS.md#d16-the-owner-deploys)). Anlio is live at https://anlio.meenic.workers.dev, deployed on 2026-12-09. The address is `https://anlio.<subdomain>.workers.dev`, where `<subdomain>` is the Cloudflare account's workers.dev subdomain, `meenic` here ([D40](DECISIONS.md#d40-anlio-runs-on-workersdev)). The dashboard shows it, and can change it, under Workers & Pages.

### Log in once

Log in to Cloudflare. This opens the browser, and Wrangler saves the login in a plain-text file (add `--use-keyring` to keep it in the system keychain instead):

```sh
pnpm exec wrangler login
```

Check which account you're logged in to:

```sh
pnpm exec wrangler whoami
```

### Deploy

Run every check in [Checking a change](#checking-a-change) first. Then, to see what would upload without uploading anything:

```sh
pnpm exec wrangler deploy --dry-run --outdir .wrangler/dry-run
```

It builds the client and prints the upload size and the bindings. On 2026-12-09 that was `Total Upload: 172.04 KiB / gzip: 47.49 KiB`, well under the Free plan's 64 MiB, and one binding, `env.Room (Room)`, a Durable Object. It doesn't print the storage type; SQLite comes from `exports` in `wrangler.jsonc`.

Build and deploy:

```sh
pnpm deploy
```

pnpm has a built-in `deploy` command, but for `deploy` a script with the same name wins ([pnpm docs](https://pnpm.io/cli/pm)), so this runs `wrangler deploy` from `package.json`.

The first deploy also creates the Room's Durable Object namespace ([Cloudflare docs](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/)). Its output wasn't kept. A re-deploy of unchanged code on 2026-12-09 printed this, with the build and asset-listing lines left out and with the same upload size and Room binding as the dry run and no errors:

```text
No updated asset files to upload. Proceeding with deployment...
Total Upload: 172.04 KiB / gzip: 47.49 KiB
Worker Startup Time: 5 ms
Your Worker has access to the following bindings:
Binding              Resource
env.Room (Room)      Durable Object

Uploaded anlio (7.78 sec)
Deployed anlio triggers (1.73 sec)
  https://anlio.meenic.workers.dev
Current Version ID: 2f70ae5a-5034-45ab-af32-a4543aa520a1
```

Then open the workers.dev URL and play a game.

To read past deploys, list the Worker's 10 most recent deployments with their versions and times (needs the login above):

```sh
pnpm exec wrangler deployments list
```

- The Room is declared in `exports`, not `migrations`. The two can't be mixed, and once a deploy has used `exports`, later deploys must keep using it.
- workers.dev runs Browser Integrity Check on every request, and it can't be turned off there ([workers.dev docs](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)). Browsers pass. A script that opens raw WebSockets with a library's default user agent can get error 1010.

### Test with friends

After a deploy that changed anything players see, play with at least two phones and a desktop in one room:

1. One player creates the room. One joins from the shared link, another by typing the code.
2. Play a whole game, through the results and Play again.
3. Mid-question, reload a phone before it answers. It should come back in its seat, with its score and the answer buttons.
4. Mid-game, switch a phone to another app or lock it for a few seconds, then come back. It should reconnect to its seat.
5. Sounds: after the first tap, the lock-in click, the reveal and the results should play. Mute on one phone, reload: it should stay muted.
6. On an iPhone, play a question with the silent switch on, then off. Write down whether the sounds play each time, and whether music from another app keeps playing ([D39](DECISIONS.md#d39-short-generated-sounds-on-until-muted)).
7. Write down anything odd with the device, browser and time. Problems become roadmap items.
