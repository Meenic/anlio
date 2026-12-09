// Downloads multiple-choice questions from Open Trivia DB into data/questions.json.
// The questions are under CC BY-SA 4.0: https://opentdb.com/
import { writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import type { SourceQuestion } from "../src/server/game.ts";
import { type RawQuestion, toSourceQuestions } from "./opentdb.ts";

const TARGET = 500;
const API = "https://opentdb.com";
// The API allows one call per IP every 5 seconds.
const GAP_MS = 5500;
const MAX_RATE_LIMIT_RETRIES = 3;
const OUT = new URL("../data/questions.json", import.meta.url);

type ApiResponse = { response_code: number; results?: RawQuestion[] };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function fetchBatch(token: string): Promise<RawQuestion[] | "empty"> {
  const url = `${API}/api.php?amount=50&type=multiple&encode=base64&token=${token}`;
  for (let attempt = 0; ; attempt++) {
    await sleep(GAP_MS);
    const data = await getJson<ApiResponse>(url);
    switch (data.response_code) {
      case 0:
        return data.results ?? [];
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

const { token } = await getJson<{ token: string }>(`${API}/api_token.php?command=request`);
const seen = new Set<string>();
const questions: SourceQuestion[] = [];
while (questions.length < TARGET) {
  const batch = await fetchBatch(token);
  if (batch === "empty") {
    console.log("The token has no questions left");
    break;
  }
  questions.push(...toSourceQuestions(batch, seen));
  console.log(`${questions.length} questions`);
}

const kept = questions.slice(0, TARGET);
await writeFile(OUT, JSON.stringify(kept, null, 2) + "\n");
console.log(`Wrote ${kept.length} questions to data/questions.json`);
