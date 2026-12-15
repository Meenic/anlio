import { durations, renderSound, type TableSound } from "./games/blackjack/sounds";
import { saveMuted, savedMuted } from "./storage";

export type Sound = keyof typeof TONES | TableSound;

// Times in seconds; `to` glides the pitch until the tone ends.
type Tone = { hz: number; to?: number; at: number; length: number; volume?: number };

const TONES = {
  lockIn: [{ hz: 880, at: 0, length: 0.07 }],
  right: [
    { hz: 660, at: 0, length: 0.12 },
    { hz: 990, at: 0.1, length: 0.25 },
  ],
  wrong: [{ hz: 330, to: 165, at: 0, length: 0.35 }],
  timeUp: [
    { hz: 294, at: 0, length: 0.12 },
    { hz: 294, at: 0.18, length: 0.12 },
  ],
  results: [
    { hz: 523, at: 0, length: 0.14 },
    { hz: 659, at: 0.14, length: 0.14 },
    { hz: 784, at: 0.28, length: 0.4 },
  ],
} satisfies Record<string, Tone[]>;

const VOLUME = 0.15;
// A sound waiting for resume() is dropped after this many ms.
const LATE_MS = 250;

let context: AudioContext | null = null;
// The latest resume() started by a click, until it settles.
let resuming: Promise<void> | null = null;
let muted = savedMuted();

// Audio starts only from a click, and iOS pauses it in the background, so
// every click starts or resumes it.
function unlock() {
  context ??= new AudioContext();
  if (context.state === "running") return;
  const attempt = context.resume().catch(() => {});
  resuming = attempt;
  void attempt.finally(() => {
    if (resuming === attempt) resuming = null;
  });
}
document.addEventListener("click", unlock, { capture: true });

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  saveMuted(value);
}

// Plays now, or once a click in progress has started audio. Otherwise skips
// it, so nothing plays late.
export function playSound(sound: Sound) {
  const ctx = context;
  if (muted || !ctx) return;
  if (ctx.state === "running") {
    play(ctx, sound);
  } else if (resuming) {
    const asked = performance.now();
    void resuming.then(() => {
      if (
        !muted &&
        !document.hidden &&
        ctx.state === "running" &&
        performance.now() - asked < LATE_MS
      ) {
        play(ctx, sound);
      }
    });
  } else {
    void ctx.resume().catch(() => {});
  }
}

function isTableSound(sound: Sound): sound is TableSound {
  return sound in durations;
}

function play(ctx: AudioContext, sound: Sound) {
  if (isTableSound(sound)) {
    const buffer = ctx.createBuffer(
      1,
      Math.ceil((ctx.sampleRate * durations[sound]) / 1000),
      ctx.sampleRate,
    );
    renderSound(sound, buffer.getChannelData(0), ctx.sampleRate);
    const source = new AudioBufferSourceNode(ctx, { buffer });
    source.connect(ctx.destination);
    source.start();
    return;
  }
  const tones: Tone[] = TONES[sound];
  for (const { hz, to, at, length, volume = VOLUME } of tones) {
    const start = ctx.currentTime + at;
    const end = start + length;
    const osc = new OscillatorNode(ctx, { type: "triangle", frequency: hz });
    if (to) {
      osc.frequency.setValueAtTime(hz, start);
      osc.frequency.exponentialRampToValueAtTime(to, end);
    }
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(end);
  }
}
