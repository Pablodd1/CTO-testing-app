import { describe, expect, it } from 'vitest';
import { detectHeartRateBpm } from './detectHeartRate.js';

function makeSine({ hz, sampleRateHz, seconds }: { hz: number; sampleRateHz: number; seconds: number }): number[] {
  const n = Math.floor(sampleRateHz * seconds);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / sampleRateHz;
    out.push(Math.sin(2 * Math.PI * hz * t));
  }
  return out;
}

describe('detectHeartRateBpm', () => {
  it('estimates BPM close to synthetic sine frequency', () => {
    const sampleRateHz = 30;
    const targetBpm = 72;
    const signal = makeSine({ hz: targetBpm / 60, sampleRateHz, seconds: 12 });

    const est = detectHeartRateBpm(signal, sampleRateHz);
    expect(est).not.toBeNull();
    if (!est) return;

    expect(est.bpm).toBeGreaterThan(68);
    expect(est.bpm).toBeLessThan(76);
    expect(est.confidence).toBeGreaterThan(0);
  });
});
