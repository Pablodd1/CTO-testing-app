import { mean, stddev } from '../signal/utils.js';

export type HrvMetrics = {
  meanRrMs: number;
  sdnnMs: number;
  rmssdMs: number;
  pnn50: number; // 0..1
};

export function calculateHrv(rrIntervalsMs: readonly number[]): HrvMetrics | null {
  const rr = rrIntervalsMs.filter((x) => Number.isFinite(x) && x > 200 && x < 2000);
  if (rr.length < 3) return null;

  const meanRrMs = mean(rr);
  const sdnnMs = stddev(rr);

  const diffs: number[] = [];
  let nn50 = 0;
  for (let i = 1; i < rr.length; i++) {
    const d = (rr[i] ?? 0) - (rr[i - 1] ?? 0);
    diffs.push(d);
    if (Math.abs(d) > 50) nn50 += 1;
  }

  const rmssdMs = Math.sqrt(mean(diffs.map((d) => d * d)));
  const pnn50 = diffs.length > 0 ? nn50 / diffs.length : 0;

  return { meanRrMs, sdnnMs, rmssdMs, pnn50 };
}
