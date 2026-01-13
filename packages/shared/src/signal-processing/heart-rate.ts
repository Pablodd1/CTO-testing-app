import type { HeartRateResult } from '../types';
import { detrend, normalize, bandpassFilter, dominantFrequencyHz } from './filtering';

export function detectHeartRate(
  ppgSignal: number[],
  sampleRate: number
): HeartRateResult {
  if (ppgSignal.length < 60) {
    return {
      bpm: 0,
      errorMargin: 0,
      confidence: 0,
      interpretation: 'normal',
    };
  }

  const detrended = detrend(ppgSignal);
  const filtered = bandpassFilter(detrended, 0.5, 4.0, sampleRate);
  const normalized = normalize(filtered);

  const { frequencyHz, peak, noiseFloor } = dominantFrequencyHz(
    normalized,
    sampleRate,
    0.67,
    3.33
  );

  const bpm = frequencyHz * 60;
  const snr = noiseFloor === 0 ? 0 : peak / noiseFloor;
  const confidence = Math.min(100, Math.max(0, snr * 10));

  let errorMargin = 5;
  if (confidence > 80) errorMargin = 2;
  else if (confidence > 60) errorMargin = 3;
  else if (confidence > 40) errorMargin = 4;

  const interpretation = interpretHeartRate(bpm);

  return {
    bpm: Math.round(bpm),
    errorMargin,
    confidence: Math.round(confidence),
    interpretation,
  };
}

function interpretHeartRate(bpm: number): 'low' | 'normal' | 'elevated' | 'high' {
  if (bpm < 60) return 'low';
  if (bpm <= 100) return 'normal';
  if (bpm <= 120) return 'elevated';
  return 'high';
}

export function detectPeaks(signal: number[], threshold: number): number[] {
  const peaks: number[] = [];

  for (let i = 1; i < signal.length - 1; i++) {
    const prev = signal[i - 1]!;
    const curr = signal[i]!;
    const next = signal[i + 1]!;

    if (curr > prev && curr > next && curr > threshold) {
      peaks.push(i);
    }
  }

  return peaks;
}

export function calculateAdaptiveThreshold(signal: number[]): number {
  if (signal.length === 0) return 0;

  const sorted = [...signal].sort((a, b) => a - b);
  const percentile90 = sorted[Math.floor(sorted.length * 0.9)] ?? 0;
  const mean = signal.reduce((acc, val) => acc + val, 0) / signal.length;

  return mean + (percentile90 - mean) * 0.5;
}
