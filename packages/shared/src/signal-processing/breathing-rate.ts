import type { BreathingRateResult } from '../types';
import { detrend, normalize, bandpassFilter, dominantFrequencyHz } from './filtering';

export function detectBreathingRate(
  depthSignal: number[],
  sampleRate: number
): BreathingRateResult {
  if (depthSignal.length < 30) {
    return {
      breathsPerMinute: 0,
      errorMargin: 0,
      confidence: 0,
      pattern: 'regular',
    };
  }

  const detrended = detrend(depthSignal);
  const filtered = bandpassFilter(detrended, 0.1, 0.5, sampleRate);
  const normalized = normalize(filtered);

  const { frequencyHz, peak, noiseFloor } = dominantFrequencyHz(normalized, sampleRate, 0.1, 0.5);

  const breathsPerMinute = frequencyHz * 60;
  const snr = noiseFloor === 0 ? 0 : peak / noiseFloor;
  const confidence = Math.min(100, Math.max(0, snr * 15));

  const errorMargin = confidence > 80 ? 1 : confidence > 60 ? 2 : 3;

  const pattern = 'regular' as const;

  return {
    breathsPerMinute: Math.round(breathsPerMinute),
    errorMargin,
    confidence: Math.round(confidence),
    pattern,
  };
}
