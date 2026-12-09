# Question data

`questions.json` holds 951 multiple-choice questions from [Open Trivia DB](https://opentdb.com/), a user-contributed trivia database maintained by PIXELTAIL GAMES LLC: 500 from any category and difficulty, then every easy question in nine broad categories that wasn't already among them.

The questions are under the [Creative Commons Attribution-ShareAlike 4.0 International licence](https://creativecommons.org/licenses/by-sa/4.0/) (CC BY-SA 4.0), as Open Trivia DB publishes them. This file stays under that licence, whatever licence the code gets. If you copy or change it, keep the credit and the licence.

`scripts/fetch-questions.ts` changed them like this:

- decoded the text from base64 and trimmed the spaces around it
- renamed `correct_answer` to `correct` and `incorrect_answers` to `incorrect`, and dropped `type`
- left out questions without exactly 3 wrong answers, with an empty or repeated option, or repeating an earlier question

The game also shuffles each question's options before showing them.

The questions come as they are, with no warranty, as section 5 of the licence says.
