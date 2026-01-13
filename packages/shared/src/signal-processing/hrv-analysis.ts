import type { HRVResult } from '../types';

export function calculateHRV(rrIntervalsMs: number[]): HRVResult {
  if (rrIntervalsMs.length < 3) {
    return {
      sdnn: 0,
      rmssd: 0,
      pnn50: 0,
      lfHfRatio: 0,
      confidence: 0,
      interpretation: 'poor',
      stressLevel: 'high',
    };
  }

  const mean = rrIntervalsMs.reduce((acc, v) => acc + v, 0) / rrIntervalsMs.length;
  const sdnn = Math.sqrt(
    rrIntervalsMs.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (rrIntervalsMs.length - 1)
  );

  const diffs: number[] = [];
  for (let i = 1; i < rrIntervalsMs.length; i++) {
    diffs.push(rrIntervalsMs[i]! - rrIntervalsMs[i - 1]!);
  }

  const rmssd = Math.sqrt(diffs.reduce((acc, d) => acc + d * d, 0) / diffs.length);

  const nn50 = diffs.filter((d) => Math.abs(d) > 50).length;
  const pnn50 = (nn50 / diffs.length) * 100;

  const lfHfRatio = estimateLfHfRatio(rrIntervalsMs);

  const stability = rrIntervalsStability(rrIntervalsMs);
  const confidence = Math.min(100, Math.max(0, (1 - stability) * 100));

  const interpretation = interpretHRV(sdnn, rmssd);
  const stressLevel = interpretStress(rmssd, sdnn);

  return {
    sdnn: round1(sdnn),
    rmssd: round1(rmssd),
    pnn50: round1(pnn50),
    lfHfRatio: round2(lfHfRatio),
    confidence: Math.round(confidence),
    interpretation,
    stressLevel,
  };
}

function rrIntervalsStability(rrIntervalsMs: number[]): number {
  const mean = rrIntervalsMs.reduce((acc, v) => acc + v, 0) / rrIntervalsMs.length;
  const variance = rrIntervalsMs.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / rrIntervalsMs.length;
  const std = Math.sqrt(variance);
  return mean === 0 ? 1 : Math.min(1, std / mean);
}

function interpretHRV(sdnn: number, rmssd: number): 'poor' | 'fair' | 'good' | 'excellent' {
  const score = (sdnn + rmssd) / 2;
  if (score < 20) return 'poor';
  if (score < 40) return 'fair';
  if (score < 70) return 'good';
  return 'excellent';
}

function interpretStress(rmssd: number, sdnn: number): 'low' | 'moderate' | 'high' {
  const score = (rmssd + sdnn) / 2;
  if (score > 60) return 'low';
  if (score > 30) return 'moderate';
  return 'high';
}

function estimateLfHfRatio(_rrIntervalsMs: number[]): number {
  return 1.0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
