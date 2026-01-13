import { describe, expect, it } from 'vitest';
import { detectBreathingRate } from './detectBreathingRate.js';

function makeSine({ hz, sampleRateHz, seconds }: { hz: number; sampleRateHz: number; seconds: number }): number[] {
  const n = Math.floor(sampleRateHz * seconds);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / sampleRateHz;
    out.push(Math.sin(2 * Math.PI * hz * t));
  }
  return out;
}

describe('detectBreathingRate', () => {
  it('estimates breaths/min close to synthetic sine frequency', () => {
    const sampleRateHz = 30;
    const targetBreaths = 15;
    const signal = makeSine({ hz: targetBreaths / 60, sampleRateHz, seconds: 40 });

    const est = detectBreathingRate(signal, sampleRateHz);
    expect(est).not.toBeNull();
    if (!est) return;

    expect(est.breathsPerMin).toBeGreaterThan(12);
    expect(est.breathsPerMin).toBeLessThan(18);
  });
});
