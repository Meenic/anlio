import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../shared/protocol";
import { loadGame, loadSettings } from ".";

const SETTINGS = { game: "trivia", count: 5, timeLimit: 10_000, category: "football" };

describe("loadSettings", () => {
  it("keeps valid stored settings and drops unknown fields", () => {
    expect(loadSettings({ ...SETTINGS, difficulty: "mixed" })).toEqual(SETTINGS);
  });

  it("gives the defaults when nothing is stored", () => {
    expect(loadSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back to any category for a category that no longer exists", () => {
    expect(loadSettings({ ...SETTINGS, category: "music" })).toEqual({
      ...SETTINGS,
      category: "any",
    });
  });

  it("replaces each invalid field with its default on its own", () => {
    expect(loadSettings({ count: 7, timeLimit: 10_000, category: "games" })).toEqual({
      game: "trivia",
      count: DEFAULT_SETTINGS.count,
      timeLimit: 10_000,
      category: "games",
    });
    expect(loadSettings({ count: 20, timeLimit: "15000", category: "games" })).toEqual({
      game: "trivia",
      count: 20,
      timeLimit: DEFAULT_SETTINGS.timeLimit,
      category: "games",
    });
  });

  it("loads settings stored without a game, or for a game that went, as trivia's", () => {
    const { game: _, ...old } = SETTINGS;
    expect(loadSettings(old)).toEqual(SETTINGS);
    expect(loadSettings({ ...SETTINGS, game: "chess" })).toEqual(SETTINGS);
  });
});

describe("loadGame", () => {
  it("is null when no game is stored", () => {
    expect(loadGame(undefined)).toBeNull();
  });

  it("loads a game stored before games had a kind as trivia", () => {
    const old = { phase: "reveal", index: 3, endsAt: 1, players: [] };
    expect(loadGame(old)).toEqual({ kind: "trivia", ...old });
  });

  it("keeps a stored game's kind", () => {
    const game = { kind: "trivia", phase: "results", endsAt: 1, players: [] };
    expect(loadGame(game)).toEqual(game);
  });
});
