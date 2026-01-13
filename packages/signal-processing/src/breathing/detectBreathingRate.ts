import { bandpassRc } from '../filters/bandpass.js';
import { dftMagnitude } from '../fft/dft.js';

export type BreathingRateEstimate = {
  breathsPerMin: number;
  confidence: number; // 0..1
  peakHz: number;
};

export function detectBreathingRate(
  rawSignal: readonly number[],
  sampleRateHz: number,
  options?: { minBpm?: number; maxBpm?: number },
): BreathingRateEstimate | null {
  if (rawSignal.length < 32 || sampleRateHz <= 0) return null;

  const minBpm = options?.minBpm ?? 6;
  const maxBpm = options?.maxBpm ?? 30;
  const minHz = minBpm / 60;
  const maxHz = maxBpm / 60;

  const filtered = bandpassRc(rawSignal, {
    lowHz: 0.1,
    highHz: 0.5,
    sampleRateHz,
  });

  const spectrum = dftMagnitude(filtered, sampleRateHz, { maxFrequencyHz: maxHz });

  let bestIdx = -1;
  let bestMag = -Infinity;
  let totalMag = 0;

  for (let i = 0; i < spectrum.frequenciesHz.length; i++) {
    const hz = spectrum.frequenciesHz[i] ?? 0;
    const mag = spectrum.magnitudes[i] ?? 0;

    if (hz >= minHz && hz <= maxHz) {
      if (mag > bestMag) {
        bestMag = mag;
        bestIdx = i;
      }
      totalMag += mag;
    }
  }

  if (bestIdx === -1 || !Number.isFinite(bestMag) || bestMag <= 0) return null;

  const peakHz = spectrum.frequenciesHz[bestIdx] ?? 0;
  const breathsPerMin = peakHz * 60;
  const confidence = totalMag > 0 ? Math.min(1, bestMag / totalMag) : 0;

  return { breathsPerMin, confidence, peakHz };
}
