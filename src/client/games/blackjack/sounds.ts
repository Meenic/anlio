// Durations in milliseconds. Each cue fits in one mono buffer.
export const durations = {
  chip: 85,
  place: 135,
  stand: 100,
  slide: 135,
  flip: 195,
  natural: 580,
  win: 660,
  lose: 450,
  push: 420,
};

export type TableSound = keyof typeof durations;
export const SLIDE_MS = 56;

export function renderSound(sound: TableSound, samples: Float32Array, rate: number) {
  const ms = rate / 1000;

  // A short band of noise for paper, felt and the edges of chips.
  function brush(at: number, hz: number, volume: number, decay: number, attack: number, q = 0.8) {
    const w = (2 * Math.PI * hz) / rate;
    const a = Math.sin(w) / (2 * q);
    const b = 2 * Math.cos(w);
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    const start = Math.round(at * ms);
    for (let i = 0; i < (attack + 6 * decay) * ms; i++) {
      const t = i / ms;
      const x = Math.random() * 2 - 1;
      const y = (a * (x - x2) + b * y1 - (1 - a) * y2) / (1 + a);
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      samples[start + i] += volume * y * (t < attack ? t / attack : Math.exp((attack - t) / decay));
    }
  }

  function tone(at: number, hz: number, volume: number, decay: number, attack = 0.42, drop = 0) {
    const start = Math.round(at * ms);
    const step = (2 * Math.PI * hz) / rate;
    for (let i = 0; i < 6 * decay * ms && start + i < samples.length; i++) {
      const t = i / ms;
      const phase = drop ? i + drop * ms * (1 - Math.exp(-t / 5)) : i;
      samples[start + i] +=
        volume * Math.sin(step * phase) * Math.min(1, t / attack) * Math.exp(-t / decay);
    }
  }

  function tap(hz: number, volume: number) {
    brush(0, 2.4 * hz, 0.23 * volume, 13, 1, 1.5);
    tone(0, hz, 0.19 * volume, 16, 1.5, 2.75);
    tone(0, 2.1 * hz, 0.058 * volume, 13);
  }

  function chip(at: number, volume: number, pitch = 1) {
    const f = pitch * (0.974 + Math.random() * 0.052);
    brush(at, 3050 * f, 0.195 * volume, 3.6, 0.34);
    tone(at, 795 * f, 0.115 * volume, 6.7);
    tone(at, 1760 * f, 0.109 * volume, 12.5);
    tone(at, 2970 * f, 0.068 * volume, 8);
    tone(at, 4540 * f, 0.044 * volume, 6);
    brush(at + 6, 1320 * f, 0.122 * volume, 5, 0.4);
    tone(at + 7, 1245 * f, 0.055 * volume, 6);
  }

  function note(at: number, hz: number, volume: number, decay: number) {
    tone(at, hz, volume, decay, 4);
    tone(at + 1, hz * 2.002, volume * 0.218, decay * 0.54, 2);
    tone(at, hz * 3.012, volume * 0.076, decay * 0.34, 1);
    tone(at + 10, hz / 2, volume * 0.22, decay * 0.72, 7);
  }

  switch (sound) {
    case "slide":
    case "flip": {
      const f = 0.92 + Math.random() * 0.15;
      const flip = sound === "flip";
      const start = flip ? 61 : 0;
      const down = flip ? 122 : SLIDE_MS;
      if (flip) {
        brush(0, 1350 * f, 0.11, 13, 12);
        brush(9, 3340 * f, 0.068, 10, 15);
        brush(46, 740 * f, 0.266, 6, 0.7, 1.9);
        brush(47, 2310 * f, 0.158, 4, 0.4, 1.1);
      }
      brush(start, 2250 * f, 0.082, 20, 12, 1.2);
      brush(start + 7, 4950 * f, 0.043, 13, 6);
      brush(start + 9, 1350 * f, 0.102, 16, 14, 1.15);
      for (let i = 0; i < 7; i++) {
        brush(
          start + Math.random() * SLIDE_MS,
          1400 + Math.random() * 3100,
          0.024 + Math.random() * 0.034,
          2,
          0.65,
        );
      }
      brush(down - 3, 3120 * f, 0.091, 3, 0.6);
      brush(down, 1020 * f, 0.276, 6, 0.7, 1.24);
      brush(down + 1, 475 * f, 0.21, 7, 0.9, 1.22);
      brush(down + 5, 1870 * f, 0.099, 4, 0.7, 1.44);
      if (flip) brush(down + 11, 800 * f, 0.18, 5, 0.7);
      break;
    }
    case "chip":
      chip(0, 1);
      break;
    case "place":
      tap(162, 0.87);
      chip(2, 0.94, 0.91);
      chip(19, 0.58, 1.02);
      chip(47, 0.42, 0.965);
      brush(13, 600, 0.19, 15, 2);
      break;
    case "stand":
      tap(196, 0.61);
      brush(1, 1230, 0.117, 8, 0.65);
      break;
    case "natural":
      note(0, 784, 0.065, 79);
      note(72, 1174.66, 0.053, 113);
      break;
    case "win":
      brush(0, 1130, 0.105, 42, 39);
      chip(0, 0.57);
      chip(22, 0.36);
      chip(63, 0.68);
      chip(97, 0.43);
      chip(133, 0.35);
      note(30, 523.25, 0.079, 83);
      note(156, 784, 0.07, 99);
      break;
    case "lose":
      tap(182, 0.35);
      brush(6, 945, 0.096, 32, 20);
      note(0, 392, 0.066, 50);
      note(102, 293.66, 0.066, 69);
      break;
    case "push":
      brush(0, 920, 0.114, 42, 29);
      chip(17, 0.68, 0.96);
      chip(73, 0.45, 1.01);
      note(42, 440, 0.049, 60);
      note(130, 440, 0.033, 56);
      break;
  }
}
