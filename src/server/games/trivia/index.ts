import {
  CATEGORIES,
  type CategoryId,
  DEFAULT_TRIVIA_SETTINGS,
  OPTION_COUNT,
  QUESTION_COUNTS,
  type QuestionMessage,
  type RevealMessage,
  TIME_LIMITS_MS,
  type TriviaIntent,
  type TriviaSettings,
} from "../../../shared/games/trivia";
import type { ServerMessage } from "../../../shared/protocol";
import { everyoneDone, type GameModule, resultsMessage, sortScores } from "../module";
import { questionsIn } from "./bank";
import { answerPoints, canAnswer, type Game, pickQuestions } from "./game";

// Ids of the questions played since each level's round began, across all categories.
const PLAYED_KEY = "played";
const REVEAL_TIME_MS = 4_000;

export const trivia: GameModule<Game, TriviaSettings> = {
  parseSettings(raw) {
    const { count, timeLimit, category } = raw;
    if (!isOneOf(count, QUESTION_COUNTS) || !isOneOf(timeLimit, TIME_LIMITS_MS)) return null;
    if (!isCategory(category)) return null;
    return { game: "trivia", count, timeLimit, category };
  },

  loadSettings(s) {
    const d = DEFAULT_TRIVIA_SETTINGS;
    return {
      game: "trivia",
      count: isOneOf(s.count, QUESTION_COUNTS) ? s.count : d.count,
      timeLimit: isOneOf(s.timeLimit, TIME_LIMITS_MS) ? s.timeLimit : d.timeLimit,
      category: isCategory(s.category) ? s.category : d.category,
    };
  },

  parseIntent(raw): TriviaIntent | null {
    if (raw.type !== "answer") return null;
    const { questionIndex, choice } = raw;
    if (!isIntInRange(questionIndex, 0, Number.MAX_SAFE_INTEGER)) return null;
    if (!isIntInRange(choice, 0, OPTION_COUNT - 1)) return null;
    return { type: "answer", questionIndex, choice };
  },

  start({ count, timeLimit, category }, players, kv, now) {
    const played = kv.get<string[]>(PLAYED_KEY) ?? [];
    const picked = pickQuestions(questionsIn(category), count, played);
    kv.put(PLAYED_KEY, picked.played);
    const game: Game = {
      kind: "trivia",
      phase: "question",
      questions: picked.questions,
      timeLimit,
      index: 0,
      deadline: 0,
      endsAt: 0,
      players,
      answers: [],
    };
    return { game, send: ask(game, 0, now) };
  },

  act(game, id, intent, now, connected) {
    if (intent.type !== "answer" || !canAnswer(game, id, intent.questionIndex, now)) return null;
    game.answers.push({ id, choice: intent.choice, at: now });
    return everyoneDone(game, connected, trivia.done) ? reveal(game, now) : [];
  },

  onAlarm(game, now) {
    if (game.phase === "question") return reveal(game, now);
    if (game.index + 1 < game.questions.length) return ask(game, game.index + 1, now);
    game.phase = "results";
    return [resultsMessage(game)];
  },

  onLeave(game, now, connected) {
    if (game.phase === "question" && everyoneDone(game, connected, trivia.done)) {
      return reveal(game, now);
    }
    return null;
  },

  // During a reveal, the question first.
  catchUp(game, now) {
    const question = questionMessage(game, now);
    return game.phase === "reveal" ? [question, revealMessage(game)] : [question];
  },

  done(game, id) {
    return game.phase === "question" && game.answers.some((a) => a.id === id);
  },
};

function ask(game: Game, index: number, now: number): ServerMessage[] {
  game.phase = "question";
  game.index = index;
  game.deadline = now + game.timeLimit;
  game.endsAt = game.deadline;
  game.answers = [];
  return [questionMessage(game, now)];
}

function reveal(game: Game, now: number): ServerMessage[] {
  const points = pointsByPlayer(game);
  for (const player of game.players) player.score += points[player.id] ?? 0;
  game.phase = "reveal";
  game.endsAt = now + REVEAL_TIME_MS;
  return [revealMessage(game)];
}

// No correct index until the reveal.
function questionMessage(game: Game, now: number): QuestionMessage {
  const { text, options, tr, hard } = game.questions[game.index];
  return {
    type: "question",
    index: game.index,
    text,
    options,
    ...(tr && { tr }),
    hard,
    total: game.questions.length,
    timeLimit: game.timeLimit,
    timeLeft: Math.max(game.deadline - now, 0),
  };
}

function revealMessage(game: Game): RevealMessage {
  return {
    type: "reveal",
    correct: game.questions[game.index].correct,
    scores: sortScores(game.players),
    answersByPlayer: Object.fromEntries(game.answers.map((a) => [a.id, a.choice])),
    pointsByPlayer: pointsByPlayer(game),
  };
}

// Points for each answer to the current question.
function pointsByPlayer(game: Game): Record<string, number> {
  const { correct, hard } = game.questions[game.index];
  return Object.fromEntries(
    game.answers.map((a) => [
      a.id,
      answerPoints(a.choice === correct, game.deadline - a.at, game.timeLimit, hard),
    ]),
  );
}

function isOneOf(value: unknown, list: readonly number[]): value is number {
  return typeof value === "number" && list.includes(value);
}

function isCategory(value: unknown): value is CategoryId {
  return CATEGORIES.some((id) => id === value);
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}
