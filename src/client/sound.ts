import { saveMuted, savedMuted } from "./storage";

export type Sound = keyof typeof TONES | "slide" | "flip";

// Times in seconds; `to` glides the pitch until the tone ends.
type Tone = { hz: number; to?: number; at: number; length: number; volume?: number };

const right = [
  { hz: 660, at: 0, length: 0.12 },
  { hz: 990, at: 0.1, length: 0.25 },
];
const TONES = {
  lockIn: [{ hz: 880, at: 0, length: 0.07 }],
  chip: [{ hz: 1850, to: 1550, at: 0, length: 0.06, volume: 0.075 }],
  place: [
    { hz: 620, to: 380, at: 0, length: 0.1, volume: 0.11 },
    { hz: 1450, at: 0.035, length: 0.09, volume: 0.07 },
  ],
  natural: [
    { hz: 1175, at: 0, length: 0.16, volume: 0.08 },
    { hz: 1760, at: 0.065, length: 0.22, volume: 0.065 },
  ],
  right,
  win: [
    ...right,
    { hz: 1320, at: 0.19, length: 0.07, volume: 0.055 },
    { hz: 1650, at: 0.24, length: 0.07, volume: 0.055 },
    { hz: 1490, at: 0.3, length: 0.09, volume: 0.055 },
  ],
  push: [
    { hz: 780, at: 0, length: 0.09, volume: 0.08 },
    { hz: 780, at: 0.085, length: 0.12, volume: 0.07 },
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

function play(ctx: AudioContext, sound: Sound) {
  if (sound === "slide" || sound === "flip") {
    // A short brush of filtered noise, lower for the turn.
    const flip = sound === "flip";
    const length = flip ? 0.15 : 0.09;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = new AudioBufferSourceNode(ctx, { buffer });
    const filter = new BiquadFilterNode(ctx, { type: "bandpass", frequency: flip ? 650 : 2400 });
    const gain = new GainNode(ctx, { gain: 0 });
    const start = ctx.currentTime;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(flip ? 0.24 : 0.1, start + length * 0.25);
    gain.gain.linearRampToValueAtTime(0, start + length);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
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
