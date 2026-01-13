export function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

export function variance(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const m = mean(values);
  let sumSq = 0;
  for (const v of values) {
    const d = v - m;
    sumSq += d * d;
  }
  return sumSq / values.length;
}

export function stddev(values: readonly number[]): number {
  return Math.sqrt(variance(values));
}

export function detrend(values: readonly number[]): number[] {
  const m = mean(values);
  return values.map((v) => v - m);
}

export function normalizeUnit(values: readonly number[]): number[] {
  const s = stddev(values);
  if (s === 0) return [...values];
  return values.map((v) => v / s);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
