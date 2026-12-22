import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Card, HandTable } from "../shared/games/blackjack";
import type { QuestionMessage, RevealMessage } from "../shared/games/trivia";
import {
  type ClientMessage,
  MAX_PLAYERS,
  NEW_ROOM_PATH,
  REPLACED_CLOSE_CODE,
  ROOM_FULL_CLOSE_CODE,
  ROOM_NOT_FOUND_CLOSE_CODE,
  type ServerMessage,
} from "../shared/protocol";
import type { Room } from "./room";

// Cards in the order the next deal draws them: two passes, dealer last.
const deck = vi.hoisted(() => ({ next: [] as string[] }));
vi.mock("./games/blackjack/deck", async (importOriginal) => {
  const original = await importOriginal<typeof import("./games/blackjack/deck")>();
  // draw() pops from the end.
  return { ...original, newShoe: () => [...deck.next].reverse() };
});

const ORIGIN = "http://anlio.test";
const WAIT_MS = 2_000;

type Message<T extends ServerMessage["type"]> = Extract<ServerMessage, { type: T }>;

// A player's socket and everything it has received but not yet taken.
class Client {
  inbox: ServerMessage[] = [];
  closeCode: number | null = null;
  private wake = () => {};
  private readonly ws: WebSocket;

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener("message", (e) => {
      this.inbox.push(JSON.parse(e.data as string) as ServerMessage);
      this.wake();
    });
    ws.addEventListener("close", (e) => {
      this.closeCode = e.code;
      this.wake();
    });
    ws.accept();
  }

  send(msg: ClientMessage | Record<string, unknown>) {
    this.ws.send(JSON.stringify(msg));
  }

  // Removes and returns the first message of this type, waiting for it if needed.
  async take<T extends ServerMessage["type"]>(type: T): Promise<Message<T>> {
    const found = await this.until(
      () => this.inbox.findIndex((m) => m.type === type),
      (i) => i >= 0,
    );
    return this.inbox.splice(found, 1)[0] as Message<T>;
  }

  async closed(): Promise<number> {
    return this.until(
      () => this.closeCode,
      (c) => c !== null,
    ) as Promise<number>;
  }

  // Everything the room sent before it handled this point. Then the inbox is empty.
  async flush(): Promise<ServerMessage[]> {
    this.send({ type: "nonsense" });
    await this.until(
      () => this.inbox.at(-1),
      (m) => m?.type === "error" && m.code === "invalidMessage",
    );
    return this.inbox.splice(0).slice(0, -1);
  }

  close() {
    this.ws.close(1000, "bye");
  }

  private async until<V>(read: () => V, ok: (v: V) => boolean): Promise<V> {
    const deadline = performance.now() + WAIT_MS;
    for (;;) {
      const value = read();
      if (ok(value)) return value;
      if (performance.now() > deadline)
        throw new Error(`Timed out; inbox: ${JSON.stringify(this.inbox)}`);
      await new Promise<void>((resolve) => {
        this.wake = resolve;
        setTimeout(resolve, 20);
      });
    }
  }
}

async function newRoom() {
  const res = await exports.default.fetch(`${ORIGIN}${NEW_ROOM_PATH}`, { method: "POST" });
  const { code } = await res.json<{ code: string }>();
  return { code, stub: env.Room.getByName(code) };
}

async function connect(code: string): Promise<Client> {
  const res = await exports.default.fetch(`${ORIGIN}/parties/room/${code}`, {
    headers: { Upgrade: "websocket" },
  });
  expect(res.status).toBe(101);
  return new Client(res.webSocket!);
}

function token(n: number): string {
  return n.toString(16).padStart(32, "0");
}

// Connects, joins and takes the welcome and the first state.
async function join(code: string, name: string, n: number, resume?: number) {
  const client = await connect(code);
  client.send({ type: "join", name, token: token(n), ...(resume && { resume: token(resume) }) });
  const { id } = await client.take("welcome");
  const state = await client.take("state");
  return { client, id, state };
}

// Real time for the room to handle something nothing replies to, such as a close.
function pause(ms = 200) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function storedAlarm(stub: DurableObjectStub) {
  return runInDurableObject(stub, (_, state) => state.storage.getAlarm());
}

function storedKeys(stub: DurableObjectStub) {
  return runInDurableObject(stub, (_, state) => [...state.storage.kv.list()].map(([k]) => k));
}

// Moves the clock on by `ms` and runs the alarm.
async function expire(stub: DurableObjectStub, ms: number) {
  vi.setSystemTime(Date.now() + ms);
  expect(await runDurableObjectAlarm(stub)).toBe(true);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the Worker", () => {
  it("hands out room codes only on POST", async () => {
    const get = await exports.default.fetch(`${ORIGIN}${NEW_ROOM_PATH}`);
    expect(get.status).toBe(405);
    const { code } = await newRoom();
    expect(code).toMatch(/^[A-Z]{4,6}$/);
  });

  it("refuses an invalid room code", async () => {
    const res = await exports.default.fetch(`${ORIGIN}/parties/room/abcd`, {
      headers: { Upgrade: "websocket" },
    });
    expect(res.status).toBe(400);
  });
});

describe("joining", () => {
  it("closes a room nobody created with 4003 and stores nothing", async () => {
    const stub = env.Room.getByName("QQQQ");
    const client = await connect("QQQQ");
    client.send({ type: "join", name: "Ana", token: token(1) });
    expect(await client.closed()).toBe(ROOM_NOT_FOUND_CLOSE_CODE);
    await expect.poll(() => storedKeys(stub)).toEqual([]);
  });

  it("welcomes the joiner and sends everyone the state", async () => {
    const { code } = await newRoom();
    const ana = await join(code, "Ana", 1);
    expect(ana.state).toMatchObject({ roomCode: code, phase: "lobby", game: "trivia" });
    expect(ana.state.players).toEqual([expect.objectContaining({ id: ana.id, isHost: true })]);

    const bo = await join(code, "Bo", 2);
    const seen = await ana.client.take("state");
    expect(seen.players.map((p) => p.name)).toEqual(["Ana", "Bo"]);
    expect(bo.state.players[1]).toMatchObject({ id: bo.id, isHost: false, away: false });
  });

  it("answers broken messages with an error", async () => {
    const { code } = await newRoom();
    const client = await connect(code);
    client.send({ type: "join", name: "Ana", token: "not-a-token" });
    expect(await client.take("error")).toEqual({ type: "error", code: "invalidMessage" });
    client.send({ type: "join", name: "<b></b>", token: token(1) });
    expect(await client.take("error")).toEqual({ type: "error", code: "nicknameRequired" });
  });

  it("gives a reload the same seat and replaces an older socket with 4001", async () => {
    const { code } = await newRoom();
    const first = await join(code, "Ana", 1);
    const again = await join(code, "Ana", 1);
    expect(again.id).toBe(first.id);
    expect(again.state.players).toHaveLength(1);
    expect(await first.client.closed()).toBe(REPLACED_CLOSE_CODE);
  });

  it("takes back an away seat with resume", async () => {
    const { code } = await newRoom();
    const ana = await join(code, "Ana", 1);
    const bo = await join(code, "Bo", 2);
    await ana.client.flush();
    ana.client.close();
    expect(isAway(ana.id)(await bo.client.take("state"))).toBe(true);

    const back = await join(code, "Ana", 3, 1);
    expect(back.id).toBe(ana.id);
  });

  it("closes a 13th seat with 4002 but lets a seated player back", async () => {
    const { code } = await newRoom();
    const seated = [];
    for (let n = 1; n <= MAX_PLAYERS; n++) seated.push(await join(code, `P${n}`, n));
    const extra = await connect(code);
    extra.send({ type: "join", name: "Late", token: token(99) });
    expect(await extra.closed()).toBe(ROOM_FULL_CLOSE_CODE);
    expect(extra.inbox).toEqual([]);

    const reload = await join(code, "P5", 5);
    expect(reload.id).toBe(seated[4].id);
  });

  it("sends room messages only to sockets that have joined", async () => {
    const { code } = await newRoom();
    const ana = await join(code, "Ana", 1);
    const lurker = await connect(code);
    await lurker.flush();
    ana.client.send({ type: "settings", game: "blackjack", rounds: 5, timeLimit: 10_000 });
    ana.client.send({ type: "chat", id: "gg" });
    await ana.client.flush();
    expect(await lurker.flush()).toEqual([]);
  });

  it("ignores a second join on a socket that has joined", async () => {
    const { code } = await newRoom();
    const ana = await join(code, "Ana", 1);
    ana.client.send({ type: "join", name: "Bo", token: token(2) });
    expect(await ana.client.flush()).toEqual([]);
  });

  it("lets only the host change settings and start", async () => {
    const { code } = await newRoom();
    await join(code, "Ana", 1);
    const bo = await join(code, "Bo", 2);
    bo.client.send({ type: "start" });
    expect(await bo.client.take("error")).toEqual({ type: "error", code: "hostOnlyStart" });
    bo.client.send({ type: "settings", game: "blackjack", rounds: 5, timeLimit: 10_000 });
    expect(await bo.client.take("error")).toEqual({ type: "error", code: "hostOnlySettings" });
  });
});

function isAway(id: string) {
  return (m: ServerMessage) => m.type === "state" && !!m.players.find((p) => p.id === id)?.away;
}

describe("an empty room", () => {
  it("waits 2 minutes, then clears and turns joiners away", async () => {
    const { code, stub } = await newRoom();
    const ana = await join(code, "Ana", 1);
    const leftAt = Date.now();
    ana.client.close();
    await expect.poll(() => storedAlarm(stub)).toBeGreaterThanOrEqual(leftAt + 120_000);

    await expire(stub, 120_000);
    expect(await storedKeys(stub)).toEqual([]);
    const late = await connect(code);
    late.send({ type: "join", name: "Ana", token: token(1) });
    expect(await late.closed()).toBe(ROOM_NOT_FOUND_CLOSE_CODE);
  });

  it("keeps its clearing time when a socket that never joined closes", async () => {
    const { code, stub } = await newRoom();
    const ana = await join(code, "Ana", 1);
    const clearAt = Date.now() + 120_000;
    ana.client.close();
    await expect.poll(() => storedAlarm(stub)).toBe(clearAt);

    vi.setSystemTime(Date.now() + 60_000);
    const lurker = await connect(code);
    await lurker.flush();
    lurker.close();
    await lurker.closed();
    await pause();
    expect(await storedAlarm(stub)).toBe(clearAt);
  });

  it("starts the 2-minute wait in the same step that removes the last socket", async () => {
    const { code, stub } = await newRoom();
    const ana = await join(code, "Ana", 1);
    ana.client.send({
      type: "settings",
      game: "trivia",
      count: 5,
      timeLimit: 10_000,
      category: "any",
    });
    ana.client.send({ type: "start" });
    await ana.client.take("question");
    await ana.client.flush();

    // Polls inside the room while the close arrives.
    const watch = runInDurableObject(stub, async (room: Room, state) => {
      const seen = new Set<string>();
      const start = performance.now();
      for (let open = 1; open > 0 && performance.now() - start < WAIT_MS;) {
        open = [...room.getConnections()].length;
        const alarm = await state.storage.getAlarm();
        const endsAt = state.storage.kv.get<{ endsAt: number }>("game")?.endsAt;
        const which = alarm === endsAt ? "game" : alarm === Date.now() + 120_000 ? "clear" : alarm;
        seen.add(`open=${open} alarm=${which}`);
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
      return [...seen];
    });
    await pause();
    ana.client.close();
    expect(await watch).toEqual(["open=1 alarm=game", "open=0 alarm=clear"]);
  });

  it("starts the 2-minute wait when the last socket ends in an error", async () => {
    const { code, stub } = await newRoom();
    const ana = await join(code, "Ana", 1);
    vi.setSystemTime(Date.now() + 60_000);
    const clearAt = Date.now() + 120_000;

    // The test client can't send an invalid frame, so this calls the error handler itself.
    const alarm = await runInDurableObject(stub, async (room: Room, state) => {
      const [socket] = room.getConnections();
      socket.close(1002, "Protocol error");
      await room.webSocketError(socket, new Error("WebSocket protocol error"));
      return state.storage.getAlarm();
    });
    expect(alarm).toBe(clearAt);

    // Here onClose runs too, once the client answers the close.
    expect(await ana.client.closed()).toBe(1002);
    await pause();
    expect(await storedAlarm(stub)).toBe(clearAt);
  });
});

describe("chat", () => {
  it("reaches everyone, at most once every 2 seconds per player", async () => {
    const { code } = await newRoom();
    const ana = await join(code, "Ana", 1);
    const bo = await join(code, "Bo", 2);
    ana.client.send({ type: "chat", id: "gg" });
    expect(await bo.client.take("chat")).toEqual({ type: "chat", from: ana.id, id: "gg" });
    ana.client.send({ type: "chat", id: "gg" });
    await ana.client.flush();
    expect((await bo.client.flush()).filter((m) => m.type === "chat")).toEqual([]);
  });
});

describe("trivia", () => {
  async function startTrivia() {
    const room = await newRoom();
    const ana = await join(room.code, "Ana", 1);
    const bo = await join(room.code, "Bo", 2);
    ana.client.send({
      type: "settings",
      game: "trivia",
      count: 5,
      timeLimit: 10_000,
      category: "any",
    });
    ana.client.send({ type: "start" });
    const question = await bo.client.take("question");
    await ana.client.flush();
    await bo.client.flush();
    return { ...room, ana, bo, question };
  }

  it("asks, reveals once everyone answered, and only then sends the right option", async () => {
    const { ana, bo, question } = await startTrivia();
    expect(question).toMatchObject({ index: 0, total: 5, timeLimit: 10_000 });
    expect(question).not.toHaveProperty("correct");

    ana.client.send({ type: "answer", questionIndex: 0, choice: 1 });
    const answered = await bo.client.take("state");
    expect(answered.phase).toBe("question");
    expect(answered.players.find((p) => p.id === ana.id)?.answered).toBe(true);
    await ana.client.flush();

    bo.client.send({ type: "answer", questionIndex: 0, choice: 2 });
    await bo.client.flush();
    const sent = await ana.client.flush();
    expect(sent.map((m) => m.type)).toEqual(["reveal", "state"]);
    const reveal = sent[0] as RevealMessage;
    expect(reveal.correct).toBeTypeOf("number");
    expect(reveal.answersByPlayer).toEqual({ [ana.id]: 1, [bo.id]: 2 });
  });

  it("keeps the first answer only", async () => {
    const { stub, ana, bo } = await startTrivia();
    ana.client.send({ type: "answer", questionIndex: 0, choice: 1 });
    ana.client.send({ type: "answer", questionIndex: 0, choice: 3 });
    await ana.client.flush();
    await expire(stub, 10_000);
    const reveal = await bo.client.take("reveal");
    expect(reveal.answersByPlayer).toEqual({ [ana.id]: 1 });
  });

  it("runs a game through results and Play again on its alarms", async () => {
    const { stub, ana, bo } = await startTrivia();
    for (let i = 0; i < 5; i++) {
      await expire(stub, 10_000);
      expect((await bo.client.take("reveal")).answersByPlayer).toEqual({});
      await expire(stub, 4_000);
      if (i < 4) expect((await bo.client.take("question")).index).toBe(i + 1);
    }
    const results = await bo.client.take("results");
    expect(results.finalScores.map((s) => s.score)).toEqual([0, 0]);
    expect(await runDurableObjectAlarm(stub)).toBe(false);
    await bo.client.flush();

    ana.client.send({ type: "playAgain" });
    expect((await bo.client.take("state")).phase).toBe("lobby");
    expect(await storedKeys(stub)).not.toContain("game");
  });

  it("catches up a reload mid-question with the question and its seat", async () => {
    const { code, ana } = await startTrivia();
    ana.client.close();
    const back = await connect(code);
    back.send({ type: "join", name: "Ana", token: token(1) });
    await back.take("welcome");
    const caught = (await back.take("question")) as QuestionMessage;
    expect(caught.index).toBe(0);
    expect(caught.timeLeft).toBeLessThanOrEqual(10_000);
    const state = await back.take("state");
    expect(state.players.find((p) => p.id === ana.id)).toMatchObject({
      watching: false,
      away: false,
    });
  });

  it("tells a reload that its player has answered", async () => {
    const { code, ana } = await startTrivia();
    ana.client.send({ type: "answer", questionIndex: 0, choice: 1 });
    await ana.client.flush();
    ana.client.close();
    const back = await join(code, "Ana", 1);
    expect(back.state).toMatchObject({ phase: "question" });
    expect(back.state.players.find((p) => p.id === ana.id)?.answered).toBe(true);
  });

  it("drops an answer from a socket that a reload replaced", async () => {
    const { code, ana, bo } = await startTrivia();
    const back = await connect(code);
    back.send({ type: "join", name: "Ana", token: token(1) });
    await back.take("welcome");
    ana.client.send({ type: "answer", questionIndex: 0, choice: 1 });
    await pause();
    back.send({ type: "answer", questionIndex: 0, choice: 2 });
    await back.flush();
    bo.client.send({ type: "answer", questionIndex: 0, choice: 3 });
    expect((await bo.client.take("reveal")).answersByPlayer).toEqual({ [ana.id]: 2, [bo.id]: 3 });
  });

  it("lets a late joiner watch, and ignores their answer", async () => {
    const { code, ana } = await startTrivia();
    const cy = await connect(code);
    cy.send({ type: "join", name: "Cy", token: token(3) });
    const { id } = await cy.take("welcome");
    await cy.take("question");
    const state = await cy.take("state");
    expect(state.players.find((p) => p.id === id)?.watching).toBe(true);
    await ana.client.flush();

    cy.send({ type: "answer", questionIndex: 0, choice: 0 });
    await cy.flush();
    expect((await ana.client.flush()).filter((m) => m.type === "state")).toEqual([]);
  });

  it("ends the question when the only other player leaves after answering", async () => {
    const { ana, bo } = await startTrivia();
    ana.client.send({ type: "answer", questionIndex: 0, choice: 0 });
    await ana.client.flush();
    bo.client.close();
    expect((await ana.client.take("reveal")).answersByPlayer).toEqual({ [ana.id]: 0 });
  });

  it("picks the game up again after hibernating", async () => {
    const { stub, ana, bo } = await startTrivia();
    await evictDurableObject(stub);
    ana.client.send({ type: "answer", questionIndex: 0, choice: 0 });
    bo.client.send({ type: "answer", questionIndex: 0, choice: 0 });
    expect((await ana.client.take("reveal")).answersByPlayer).toEqual({ [ana.id]: 0, [bo.id]: 0 });
  });
});

describe("blackjack", () => {
  // Dealer 10 and 7; Ana 5 and 6; Bo 9 and 8; then the cards anyone draws.
  const DEAL: Card[] = ["5C", "9C", "10S", "6D", "8D", "7H", "4S", "2H", "3C", "2D"];

  async function openBets() {
    deck.next = DEAL;
    const room = await newRoom();
    const ana = await join(room.code, "Ana", 1);
    const bo = await join(room.code, "Bo", 2);
    ana.client.send({ type: "settings", game: "blackjack", rounds: 5, timeLimit: 10_000 });
    ana.client.send({ type: "start" });
    const table = await bo.client.take("table");
    expect(table).toEqual({
      type: "table",
      phase: "betting",
      round: 0,
      total: 5,
      bets: {},
      previousBets: {},
      timeLimit: 12_000,
      timeLeft: 12_000,
    });
    await ana.client.flush();
    await bo.client.flush();
    return { ...room, ana, bo };
  }

  const bet = { type: "bet", round: 0, amount: 100 } as const;

  async function finishDeal(stub: DurableObjectStub, client: Client) {
    const table = await client.take("table");
    expect(table.phase).toBe("dealing");
    expect(table).not.toHaveProperty("results");
    expect(table).not.toHaveProperty("shoe");
    await expire(stub, table.timeLeft);
    return client.take("table");
  }

  async function startBlackjack() {
    const room = await openBets();
    const { ana, bo } = room;
    ana.client.send(bet);
    await bo.client.take("table");
    bo.client.send(bet);
    const table = await finishDeal(room.stub, bo.client);
    if (table.phase !== "play") throw new Error("expected play");
    await ana.client.flush();
    await bo.client.flush();
    return { ...room, table };
  }

  it("accepts one bet per player, rejects malformed bets and skips a missed bet", async () => {
    const { stub, code, ana, bo } = await openBets();
    const watcher = await join(code, "Cy", 3);
    await watcher.client.flush();
    watcher.client.send(bet);
    expect(await watcher.client.flush()).toEqual([]);
    ana.client.send({ ...bet, amount: "50" });
    expect((await ana.client.take("error")).code).toBe("invalidMessage");
    ana.client.send({ ...bet, amount: 510 });
    ana.client.send({ ...bet, amount: 150 });
    ana.client.send(bet);
    expect(await bo.client.take("table")).toMatchObject({ bets: { [ana.id]: 150 } });
    await evictDurableObject(stub);
    deck.next = ["5C", "10S", "6D", "7H"];
    await expire(stub, 12_000);
    expect(await finishDeal(stub, bo.client)).toMatchObject({
      phase: "play",
      timeLeft: 10_000,
      hands: { [ana.id]: { bet: 150 }, [bo.id]: { cards: [], bet: 0, status: "skipped" } },
    });
    await expire(stub, 10_000);
    const dealer = await bo.client.take("table");
    if (dealer.phase !== "dealer") throw new Error("expected dealer");
    expect(dealer.results).toEqual({ [ana.id]: { outcome: "lose", change: -150 } });
  });

  it("deals when the last unconfirmed player leaves, then remembers the opening stake after Double", async () => {
    const { stub, ana, bo } = await openBets();
    ana.client.send({ ...bet, amount: 500 });
    await ana.client.take("table");
    // Bo sits out, so Ana draws the fifth card on Double.
    deck.next = ["5C", "10S", "6D", "7H", "4S"];
    bo.client.close();
    expect(await finishDeal(stub, ana.client)).toMatchObject({
      phase: "play",
      hands: { [bo.id]: { status: "skipped" } },
    });
    ana.client.send({ type: "move", round: 0, cardCount: 2, move: "double" });
    expect(await ana.client.take("table")).toMatchObject({
      phase: "dealer",
      bets: { [ana.id]: 500 },
      hands: { [ana.id]: { bet: 1000 } },
      results: { [ana.id]: { change: -1000 } },
    });
    await expire(stub, 4_850);
    expect(await ana.client.take("table")).toMatchObject({
      phase: "betting",
      previousBets: { [ana.id]: 500 },
    });
    ana.client.send({ ...bet, round: 1 });
    expect((await ana.client.flush()).filter((m) => m.type === "table")).toEqual([]);
  });

  it("keeps a confirmed bet across a reload and deals the away player in", async () => {
    const { stub, code, ana, bo } = await openBets();
    ana.client.send(bet);
    await bo.client.take("table");
    ana.client.close();
    const back = await join(code, "Ana", 1);
    expect(await back.client.take("table")).toMatchObject({
      phase: "betting",
      bets: { [ana.id]: 100 },
    });
    back.client.close();
    bo.client.send(bet);
    expect(await finishDeal(stub, bo.client)).toMatchObject({
      phase: "play",
      hands: { [ana.id]: { bet: 100, status: "playing" } },
    });
    bo.client.send({ type: "move", round: 0, cardCount: 2, move: "stand" });
    expect(await bo.client.take("table")).toMatchObject({
      phase: "dealer",
      hands: { [ana.id]: { status: "stood" } },
    });
  });

  it("keeps a dealer natural private through catch-up and a stale alarm, then settles once", async () => {
    const { code, stub, ana, bo } = await openBets();
    deck.next = ["AS", "7D", "AH", "QD", "5S", "KC"];
    ana.client.send(bet);
    await bo.client.take("table");
    bo.client.send(bet);
    const deal = await bo.client.take("table");
    expect(deal).toMatchObject({ phase: "dealing", dealer: ["AH"], timeLeft: 1800 });
    const deadline = await storedAlarm(stub);
    bo.client.send({ type: "move", round: 0, cardCount: 2, move: "double" });
    await expire(stub, 500);
    expect(await storedAlarm(stub)).toBe(deadline);
    await evictDurableObject(stub);
    const watcher = await join(code, "Cy", 3);
    expect(await watcher.client.take("table")).toEqual({ ...deal, timeLeft: 1300 });
    expect(JSON.stringify(deal)).not.toContain("KC");
    expect(deal).not.toHaveProperty("results");
    expect(watcher.state.players.map((p) => p.score)).toEqual([1000, 1000, 0]);
    await expire(stub, 1300);
    const dealer = await bo.client.take("table");
    expect(dealer).toMatchObject({
      phase: "dealer",
      dealer: ["AH", "KC"],
      results: { [ana.id]: { change: 0 }, [bo.id]: { change: -100 } },
    });
    await expire(stub, 500);
    const back = await join(code, "Bo", 2);
    expect(await back.client.take("table")).toEqual({
      ...dealer,
      timeLeft: dealer.timeLimit - 500,
    });
    expect(back.state.players[1].score).toBe(900);
    await expire(stub, dealer.timeLimit - 500);
    expect((await back.client.take("state")).players[1].score).toBe(900);
  });

  it("hides the dealer's second card until the dealer's turn", async () => {
    const { ana, bo, table } = await startBlackjack();
    expect(table.dealer).toEqual(["10S"]);
    expect(JSON.stringify(table)).not.toContain("7H");
    expect(table.hands[ana.id]).toEqual({ cards: ["5C", "6D"], bet: 100, status: "playing" });
    expect(table.hands[bo.id].cards).toEqual(["9C", "8D"]);
  });

  it("counts a Hit once for the hand size it was sent for", async () => {
    const { ana, bo } = await startBlackjack();
    const hit = { type: "move", round: 0, cardCount: 2, move: "hit" } as const;
    ana.client.send(hit);
    ana.client.send(hit);
    const tables = (await ana.client.flush()).filter(
      (m): m is HandTable => m.type === "table" && m.phase === "play",
    );
    expect(tables).toHaveLength(1);
    expect(tables[0].hands[ana.id].cards).toEqual(["5C", "6D", "4S"]);
    expect((await bo.client.flush()).some((m) => m.type === "table")).toBe(true);
  });

  it("refuses a malformed move and ignores one for another hand size", async () => {
    const { ana } = await startBlackjack();
    ana.client.send({ type: "move", round: 0, cardCount: 1, move: "hit" });
    expect(await ana.client.take("error")).toEqual({ type: "error", code: "invalidMessage" });
    ana.client.send({ type: "move", round: 0, cardCount: 3, move: "hit" });
    expect(await ana.client.flush()).toEqual([]);
  });

  it("plays the dealer once everyone is done, then opens bets on the alarm", async () => {
    const { stub, ana, bo } = await startBlackjack();
    ana.client.send({ type: "move", round: 0, cardCount: 2, move: "stand" });
    await ana.client.flush();
    bo.client.send({ type: "move", round: 0, cardCount: 2, move: "stand" });
    const dealer = await ana.client.take("table");
    if (dealer.phase !== "dealer") throw new Error("expected dealer");
    expect(dealer.dealer).toEqual(["10S", "7H"]);
    expect(dealer.results).toEqual({
      [ana.id]: { outcome: "lose", change: -100 },
      [bo.id]: { outcome: "push", change: 0 },
    });
    expect((await ana.client.take("state")).phase).toBe("dealer");
    await bo.client.flush();

    deck.next = DEAL;
    await expire(stub, dealer.timeLeft);
    expect(await bo.client.take("table")).toMatchObject({ phase: "betting", round: 1 });
  });

  it("catches up a reload with the current table", async () => {
    const { code, ana } = await startBlackjack();
    ana.client.close();
    const back = await connect(code);
    back.send({ type: "join", name: "Ana", token: token(1) });
    await back.take("welcome");
    const table = await back.take("table");
    if (table.phase !== "play") throw new Error("expected play");
    expect(table.dealer).toEqual(["10S"]);
    expect(table.hands[ana.id].cards).toEqual(["5C", "6D"]);
  });
});
