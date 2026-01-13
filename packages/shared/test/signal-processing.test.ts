import { describe, expect, it } from 'vitest';
import { detectHeartRate, calculateHRV, detectBreathingRate } from '../src/signal-processing';
import { encryptJson, decryptJson } from '../src/encryption';

describe('signal processing', () => {
  it('detects heart rate from a synthetic signal', () => {
    const sampleRate = 30;
    const bpm = 72;
    const hz = bpm / 60;
    const seconds = 30;
    const n = sampleRate * seconds;

    const signal = new Array(n).fill(0).map((_, i) => {
      const t = i / sampleRate;
      return Math.sin(2 * Math.PI * hz * t) + 0.2 * Math.random();
    });

    const hr = detectHeartRate(signal, sampleRate);
    expect(hr.bpm).toBeGreaterThanOrEqual(65);
    expect(hr.bpm).toBeLessThanOrEqual(80);
    expect(hr.confidence).toBeGreaterThan(0);
  });

  it('calculates HRV metrics from RR intervals', () => {
    const rr = [800, 810, 790, 805, 795, 820, 780];
    const hrv = calculateHRV(rr);
    expect(hrv.sdnn).toBeGreaterThan(0);
    expect(hrv.rmssd).toBeGreaterThan(0);
    expect(hrv.pnn50).toBeGreaterThanOrEqual(0);
  });

  it('detects breathing rate from a synthetic depth signal', () => {
    const sampleRate = 15;
    const breaths = 15;
    const hz = breaths / 60;
    const seconds = 60;
    const n = sampleRate * seconds;

    const signal = new Array(n).fill(0).map((_, i) => {
      const t = i / sampleRate;
      return Math.sin(2 * Math.PI * hz * t) + 0.1 * Math.random();
    });

    const br = detectBreathingRate(signal, sampleRate);
    expect(br.breathsPerMinute).toBeGreaterThanOrEqual(10);
    expect(br.breathsPerMinute).toBeLessThanOrEqual(20);
    expect(br.confidence).toBeGreaterThan(0);
  });
});

describe('encryption', () => {
  it('round-trips JSON payloads', async () => {
    const payload = { a: 1, b: 'test' };
    const password = 'correct horse battery staple';

    const encrypted = await encryptJson(payload, password);
    const decrypted = await decryptJson<typeof payload>(encrypted, password);

    expect(decrypted).toEqual(payload);
  });
});
