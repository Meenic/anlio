import { expect, it } from "vitest";
import { durations, renderSound, type TableSound } from "./sounds";

it.each([44100, 48000])("renders each table sound without silence or clipping at %i Hz", (rate) => {
  for (const sound of Object.keys(durations) as TableSound[]) {
    const samples = new Float32Array(Math.ceil((durations[sound] * rate) / 1000));
    renderSound(sound, samples, rate);
    const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
    expect(peak, sound).toBeGreaterThan(0);
    expect(peak, sound).toBeLessThan(1);
  }
});
