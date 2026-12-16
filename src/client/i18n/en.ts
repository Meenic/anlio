import type { HandStatus, Rank, Suit } from "../../shared/games/blackjack";
import type { CategoryId } from "../../shared/games/trivia";
import type { ChatPhraseId, ErrorCode, GameKind } from "../../shared/protocol";

// The interface's English words. tr.ts has the same keys.
export const en = {
  home: {
    nickname: "Nickname",
    namePlaceholder: "Your name",
    create: "Create room",
    orJoin: "or join with a code",
    roomCode: "Room code",
    join: "Join room",
    createFailed: "Couldn't create a room. Try again.",
  },
  roomTitle: (room: string) => `Room ${room}`,
  stillConnecting: "Still connecting…",
  cancel: "Cancel",
  full: {
    title: (room: string) => `Room ${room} is full`,
    holds: (max: number) => `It holds ${max} players.`,
    // Each is followed by `newRoom` as a link, then a full stop.
    tryAgain: "Try again when someone leaves, or",
    reloadToTryAgain: "Reload to try again when someone leaves, or",
    newRoom: "start a new room",
  },
  notFound: {
    title: (room: string) => `Room ${room} doesn't exist`,
    // Each is followed by `newRoom` as a link, then a full stop.
    checkCode: "Check the code, or",
    closed: "It closed after everyone left. You can",
    newRoom: "start a new room",
  },
  replaced: {
    title: "Playing in another tab",
    body: "This seat is open in another tab. Reload this page to play here.",
  },
  lobby: {
    shareLink: "Share this link",
    copy: "Copy link",
    copied: "Copied!",
    copyFailed: "Couldn't copy. Select the link above instead.",
    connecting: "Connecting…",
    game: "Game",
    start: "Start game",
    waitingToStart: (host: string) => `Waiting for ${host} to start`,
  },
  games: {
    trivia: "Trivia",
    blackjack: "Blackjack",
  } satisfies Record<GameKind, string>,
  settings: {
    questions: "Questions",
    seconds: "Seconds each",
    category: "Category",
    // What everyone but the host sees.
    summary: (count: number, seconds: number, category: string) =>
      `${count} questions · ${seconds} s each · ${category}`,
  },
  categories: {
    any: "Any category",
    general: "General knowledge",
    games: "Video games",
    screen: "Film & TV",
    football: "Football",
    geography: "Geography",
    history: "History",
    tech: "Tech & internet",
  } satisfies Record<CategoryId, string>,
  question: {
    title: (n: number, total: number) => `Question ${n} of ${total}`,
    double: "Double points",
    lockedIn: "Locked in. Waiting for the others…",
    watching: "You joined mid-game, so you're watching. You'll play from the next one.",
  },
  reveal: {
    timeUp: "Time's up. +0",
    correct: (points: number) => `Correct! +${points}`,
    wrong: (pick: string) => `You picked ${pick}. +0`,
    scores: "Scores",
    rightAnswer: " (right answer)",
    yourPick: " (your pick)",
    pickedBy: (names: string) => ` (picked by ${names})`,
  },
  blackjack: {
    rounds: "Rounds",
    seconds: "Play time (s)",
    rules:
      "Start with 1,000 chips. Choose and confirm your bet within 12 seconds each round. Blackjack pays 3:2. The dealer stands on 17.",
    // What everyone but the host sees.
    summary: (rounds: number, seconds: number) => `${rounds} rounds · ${seconds} s to play`,
    title: (n: number, total: number) => `Round ${n} of ${total}`,
    dealer: "Dealer",
    you: "You",
    chips: (n: number) => `${n.toLocaleString("en")} chips`,
    bet: (n: number) => `Bet ${n.toLocaleString("en")}`,
    betting: "Place bets",
    secondsUnit: "s",
    secondsSpoken: "seconds",
    yourTotal: (n: number) => `Your total is ${n}. `,
    ready: (n: number, total: number) => `${n}/${total} ready`,
    addChips: (n: number) => `Add ${n} chips`,
    clear: "Clear",
    repeat: "Repeat",
    max: "Max",
    confirm: (n: number) => `Bet ${n}`,
    confirmed: (n: number) => `Bet confirmed · ${n}`,
    pending: "Waiting for bet",
    skipped: "You missed the bet. You're sitting out this round.",
    move: "Your move",
    dealerTurn: "Dealer’s turn",
    dealing: "Dealing…",
    nextRound: "Next round",
    final: "Final scores",
    friends: "Friends",
    playing: (n: number) => `${n} still playing`,
    doubled: "Doubled",
    card: (rank: Rank, suit: Suit) => {
      const name = { A: "Ace", J: "Jack", Q: "Queen", K: "King" };
      return `${rank in name ? name[rank as keyof typeof name] : rank} of ${{ S: "spades", H: "hearts", D: "diamonds", C: "clubs" }[suit]}`;
    },
    // Read by screen readers in place of the dealer's face-down card.
    hidden: "face-down card",
    hit: "Hit",
    stand: "Stand",
    double: "Double",
    doubleAfterHit: "Only on the first two cards",
    doubleShort: "Not enough chips",
    status: {
      playing: "playing",
      stood: "Stood",
      bust: "Bust",
      blackjack: "Blackjack!",
      out: "out of chips",
      skipped: "sitting out",
    } satisfies Record<HandStatus, string>,
    win: (n: number) => `You win! +${n.toLocaleString("en")}`,
    push: "Push · 0",
    lose: (n: number) => `You lose. −${n.toLocaleString("en")}`,
    done: "Waiting for others…",
    out: "You're out of chips, so you sit out the rest of this game.",
    watching: "You joined mid-game, so you're watching. You'll play from the next one.",
  },
  results: {
    title: "Results",
    playAgain: "Play again",
    waitingToPlayAgain: (host: string) => `Waiting for ${host} to play again`,
  },
  players: {
    heading: (n: number) => `Players (${n})`,
    label: "Players",
    host: "host",
    you: "you",
    away: "away",
    watching: "watching",
    answered: "answered",
  },
  chat: {
    label: "Chat",
    // Read after the row's text by screen readers.
    opens: ", chat",
    phrases: {
      hi: "Hi!",
      ready: "Ready!",
      luck: "Good luck!",
      nice: "Nice one!",
      close: "So close!",
      gg: "GG",
      easy: "Too easy",
      guess: "Lucky guess",
      rigged: "Rigged!",
      brain: "Big brain",
      skill: "Skill issue",
      hurry: "Hurry up!",
    } satisfies Record<ChatPhraseId, string>,
  },
  mute: "Mute sounds",
  errors: {
    invalidMessage: "Invalid message",
    nicknameRequired: "Pick a nickname",
    hostOnlySettings: "Only the host can change the settings",
    hostOnlyStart: "Only the host can start the game",
    hostOnlyPlayAgain: "Only the host can start a new game",
  } satisfies Record<ErrorCode, string>,
};

export type Messages = typeof en;
