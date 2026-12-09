// Downloads multiple-choice questions from Open Trivia DB into data/questions.json.
// The questions are under CC BY-SA 4.0: https://opentdb.com/
import { writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { BROAD_CATEGORIES } from "../src/server/broad.ts";
import type { SourceQuestion } from "../src/server/game.ts";
import { type RawQuestion, toSourceQuestions } from "./opentdb.ts";

// Questions from any category and difficulty, before the easy broad ones.
const TARGET = 500;
const API = "https://opentdb.com";
// The API allows one call per IP every 5 seconds.
const GAP_MS = 5500;
const MAX_RATE_LIMIT_RETRIES = 3;
const MAX_AMOUNT = 50;
const OUT = new URL("../data/questions.json", import.meta.url);

type ApiResponse = { response_code: number; results?: RawQuestion[] };
type Categories = { trivia_categories: { id: number; name: string }[] };
type Count = { category_question_count: { total_easy_question_count: number } };

async function getJson<T>(url: string): Promise<T> {
  await sleep(GAP_MS);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

// `query` adds API parameters, such as "&category=9&difficulty=easy".
async function fetchBatch(
  token: string,
  amount: number,
  query: string,
): Promise<RawQuestion[] | "empty"> {
  const url = `${API}/api.php?amount=${amount}&encode=base64&token=${token}${query}`;
  for (let attempt = 0; ; attempt++) {
    const data = await getJson<ApiResponse>(url);
    switch (data.response_code) {
      case 0:
        return data.results ?? [];
      // 1: fewer questions left than asked; 4: the token has none left.
      case 1:
      case 4:
        return "empty";
      case 5:
        if (attempt < MAX_RATE_LIMIT_RETRIES) continue;
        throw new Error("Rate limited too many times");
      default:
        throw new Error(`Open Trivia DB response code ${data.response_code}`);
    }
  }
}

async function newToken(): Promise<string> {
  return (await getJson<{ token: string }>(`${API}/api_token.php?command=request`)).token;
}

const seen = new Set<string>();
const questions: SourceQuestion[] = [];

const token = await newToken();
while (questions.length < TARGET) {
  const amount = Math.min(TARGET - questions.length, MAX_AMOUNT);
  const batch = await fetchBatch(token, amount, "&type=multiple");
  if (batch === "empty") {
    console.log("The token has no questions left");
    break;
  }
  questions.push(...toSourceQuestions(batch, seen));
  console.log(`${questions.length} questions`);
}

// Every easy question in the broad categories. The count includes true/false
// questions, so these calls ask for every type and toSourceQuestions drops them.
const { trivia_categories } = await getJson<Categories>(`${API}/api_category.php`);
const easyToken = await newToken();
for (const name of BROAD_CATEGORIES) {
  const id = trivia_categories.find((c) => c.name === name)?.id;
  if (id === undefined) throw new Error(`No Open Trivia DB category named ${name}`);
  const count = await getJson<Count>(`${API}/api_count.php?category=${id}`);
  let left = count.category_question_count.total_easy_question_count;
  const before = questions.length;
  while (left > 0) {
    const amount = Math.min(left, MAX_AMOUNT);
    const batch = await fetchBatch(easyToken, amount, `&category=${id}&difficulty=easy`);
    if (batch === "empty" || batch.length === 0) break;
    left -= batch.length;
    questions.push(...toSourceQuestions(batch, seen));
  }
  console.log(`${name}: ${questions.length - before} new easy questions`);
}

await writeFile(OUT, JSON.stringify(questions, null, 2) + "\n");
console.log(`Wrote ${questions.length} questions to data/questions.json`);
