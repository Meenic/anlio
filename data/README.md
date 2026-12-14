# Questions

Our own questions, one file per category ([D44](../docs/DECISIONS.md#d44-our-own-questions-replace-open-trivia-db)). Each has 45 questions, 10 of them hard:

- `general.json`: General knowledge
- `games.json`: Video games
- `screen.json`: Film & TV
- `football.json`: Football
- `geography.json`: Geography
- `history.json`: History
- `tech.json`: Tech & internet

The file name is the category's id. "Any category" plays all seven.

One entry:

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

- `id`: the category's id and a number. It must be unique across all the files, because the room remembers played questions by id.
- `level`: `normal` or `hard`. A game takes 1 hard question in 5, and a hard question scores double ([D45](../docs/DECISIONS.md#d45-hard-questions-count-double-and-easy-or-mixed-goes)).
- `en`: the question, the right answer and 3 wrong ones, in English. A question is up to 120 characters and each answer up to 75. The game shuffles the four answers.
- `tr`, optional: the same in Turkish, below.

## Turkish

Add `tr` beside `en`, with the same three fields ([D48](../docs/DECISIONS.md#d48-each-player-sees-their-own-language)):

```json
"tr": {
  "question": "\"AWP\" neyin kısaltması?",
  "correct": "Arctic Warfare Police",
  "wrong": ["Arctic Warfare Precision", "Advanced Weapon Prototype", "Assault Weapon Precision"]
}
```

- `correct` is the right answer and `wrong` the 3 wrong ones, as in `en`. The game shows the Turkish answers in the same order as the English ones.
- The same limits: up to 120 characters for the question and 75 for each answer, and the 3 wrong answers different from each other and from the right one.
- Units and names can follow what Turkish players know, as long as the fact stays the same: football-008 asks for the penalty spot in metres, and games-008 keeps Pokémon types in English.
- A question without `tr` shows in English to Turkish players. Leave it out for a question that only works in English, such as one about an English word.

`pnpm test` checks every `tr` the same way as `en`.

## Add a question

Add the entry to its category's file with the next free id, then run the tests. [`bank.test.ts`](../src/server/games/trivia/bank.test.ts) checks every entry: the id, the level, 3 different wrong answers and the lengths.

```sh
pnpm test
```

## Add a category

1. Create `data/questions/<id>.json` with at least 16 normal and 4 hard questions, so a 20-question game fits.
2. Add the id to `CATEGORIES` in [`trivia.ts`](../src/shared/games/trivia.ts), and its label to `categories` in [`en.ts`](../src/client/i18n/en.ts) and [`tr.ts`](../src/client/i18n/tr.ts).
3. Import the file in [`bank.ts`](../src/server/games/trivia/bank.ts) and add it to `BANK`.

## Licence

The questions, in English and Turkish, are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The full text is in [`questions/LICENSE`](questions/LICENSE), and the code is under MIT in the root [`LICENSE`](../LICENSE) ([D49](../docs/DECISIONS.md#d49-mit-for-the-code-cc-by-40-for-the-questions)).

You may copy, change and share the questions, even commercially. In return, a fork credits the creator, links the licence and says if it changed them. A line like this is a reasonable credit:

```text
Questions by Meenic (https://github.com/Meenic/anlio), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed.
```

The licence covers our wording and our choice of questions, not the facts behind them. Drop "Changed." when you changed nothing. Where the credit goes is up to you, as long as it's reasonable for the medium: a README for a copy of the repository, a footer or an about page for a hosted game.
