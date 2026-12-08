# Architecture

Where Anlio is going. Each section says what is built today and what is planned, with the milestone from the [roadmap](ROADMAP.md). Decisions are linked by number from [DECISIONS.md](DECISIONS.md).

## Overview

One Cloudflare Worker does two jobs ([D1](DECISIONS.md#d1-run-everything-on-the-cloudflare-workers-free-plan)):

- It serves the React client as static files. Room links like `/ABCD` get `index.html` ([D4](DECISIONS.md#d4-worker-code-runs-only-for-room-traffic)).
- It routes WebSocket connections on `/parties/room/<CODE>` to that room's Durable Object ([D5](DECISIONS.md#d5-rooms-accept-websockets-only)).

Each room is one Durable Object, created the first time someone connects to its code. `partyserver` handles routing and connections on the server, and `partysocket` connects and reconnects from the browser. The design targets a few rooms at a time, with 2 to 12 players each.

Status: built.

## The room

The Room Durable Object ([room.ts](../src/server/room.ts)) owns everything about its game ([D2](DECISIONS.md#d2-the-server-runs-the-game)). It uses the WebSocket Hibernation API: when a room goes quiet, it leaves memory and stops costing duration, while players stay connected.

### Game flow

1. **Home**: create a room, or join with a 4–6 letter code. A nickname is the only setup. Built.
2. **Lobby**: the share link and the player list, with the host marked. Built. The host's Start button comes in milestone 2 and works with one player ([D22](DECISIONS.md#d22-one-player-can-start-a-game)). Host settings come in milestone 4.
3. **Round**: 10 questions, 15 seconds each, 4 options in shuffled order. Milestone 2.
4. **Reveal**: about 4 seconds showing the correct answer, who got it right and the scores. Milestone 2.
5. **Results**: the final scoreboard, then "Play again" takes everyone back to the lobby of the same room. Milestone 2.

### Scoring

A correct answer scores 500 plus a speed bonus of up to 500: `500 + 500 × (time left ÷ time limit)`, using the time the server received the answer. A wrong or missing answer scores 0. Each player gets one answer per question, and answers after the deadline are ignored. Milestone 2.

### State and timers

The room keeps its phase (lobby, question, reveal, results), the current question, the deadline, the answers and the scores in Durable Object storage. Each phase change sets an alarm for its deadline, and the alarm moves the game to the next phase. Because both live in storage, a room that hibernates mid-question picks up where it left off. Timers never use `setTimeout`, which is lost on hibernation and keeps the object awake. Milestone 2.

Today the room stores nothing, so an empty room leaves nothing behind. Once milestone 2 stores game state, a room clears its storage when the last player leaves.

### Players and the host

Built: each connection is one player, and the connection id is the player id until milestone 4 ([D21](DECISIONS.md#d21-connection-ids-until-milestone-4)). The nickname and join time live on the connection ([D6](DECISIONS.md#d6-player-state-lives-on-the-websocket)). The earliest-joined player still connected is the host, so the host role moves on when the host leaves.

Limitation: a player's id lasts as long as the page. After a dropped connection, the page rejoins with the same id but a new join time, so it can lose the host role. A page reload joins with a new id. That costs nothing today, because there are no scores yet. Milestone 4 adds an id stored in the browser and sent on join, so a reconnecting player keeps their name and score.

Someone who joins while a game runs watches it and plays from the next game ([D20](DECISIONS.md#d20-players-who-join-mid-game-watch)). Milestone 2.

## Message protocol

The types live in [protocol.ts](../src/shared/protocol.ts), and the server validates every incoming message: its type, its shape and a 1,024-character cap. Nicknames are trimmed to 20 characters with markup removed. In `answer`, `questionIndex` is a whole number from 0 and `choice` a whole number from 0 to 3. Only the host may send `start` and `playAgain`; anyone else gets an `error`.

| Direction        | Built                                                                 | Milestone 2                                                                                                       |
| ---------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Client to server | `join {name}`, `start`, `answer {questionIndex, choice}`, `playAgain` |                                                                                                                   |
| Server to client | `state {roomCode, players}`, `error {message}`                        | `question {index, text, options, deadline}`, `reveal {correct, scores, answersByPlayer}`, `results {finalScores}` |

Today the room checks `start`, `answer` and `playAgain` but doesn't act on them, and it doesn't send `question`, `reveal` or `results` yet. The client keeps the latest of each when they arrive.

`scores` and `finalScores` are lists of `{id, name, score}`, highest score first ([D24](DECISIONS.md#d24-scores-are-a-sorted-list)). `deadline` is the server's time in milliseconds since the epoch. `answersByPlayer` maps a player id to their choice and leaves out players who didn't answer. `start` carries no settings until the host settings in milestone 4 ([D23](DECISIONS.md#d23-start-carries-no-settings-until-milestone-4)).

## Client

Built: Tailwind CSS with the design tokens in `@theme` ([D13](DECISIONS.md#d13-tailwind-css-without-a-component-library)), small shared pieces in `src/client/ui/`, and one folder per screen in `src/client/screens/` (Home and Lobby so far). A `useRoom` hook owns the socket and the latest server state, so screens only render it. Phone layout comes first. Nicknames are remembered per browser and per tab ([D7](DECISIONS.md#d7-nicknames-are-remembered-in-the-browser)).

Milestone 2 adds the question, reveal and results screens, picked by `Room.tsx` from the room's phase.

## Questions

Milestone 2 starts with about 30 hand-written questions in `data/questions.json`, in the shape the fetch script will write ([D19](DECISIONS.md#d19-hand-written-questions-until-milestone-3)).

Milestone 3. `scripts/fetch-questions.ts` downloads a few hundred multiple-choice questions from Open Trivia DB once, with a session token so none repeat. It waits at least 5 seconds between requests, decodes HTML entities and saves `data/questions.json`. The Worker bundles that file, so the game never calls Open Trivia DB while running. The footer shows "Questions from Open Trivia DB, CC BY-SA 4.0", and the question file stays under that licence.

## Limits we design around

| Limit                               | Free plan                                                                         | Source                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Worker requests                     | 100,000 a day, then Error 1027                                                    | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)                              |
| Worker CPU time                     | 10 ms per request                                                                 | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)                              |
| Durable Object requests             | 100,000 a day, including alarms and incoming WebSocket messages (counted 20 to 1) | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)            |
| Durable Object duration             | 13,000 GB-s a day                                                                 | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)            |
| Durable Object storage rows written | 100,000 a day                                                                     | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)            |
| Static file requests                | Free and unlimited                                                                | [Static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| Open Trivia DB API                  | One request every 5 seconds per IP; data under CC BY-SA 4.0                       | [Open Trivia DB API](https://opentdb.com/api_config.php)                                                  |

Daily limits reset at 00:00 UTC. For the design, that means: keep message handlers small, count storage writes against the 100,000 rows a day, and keep page loads on static files.
