import { detrend } from '../signal/utils.js';

export type BandpassOptions = {
  lowHz: number;
  highHz: number;
  sampleRateHz: number;
};

function rcHighpass(
  input: readonly number[],
  cutoffHz: number,
  sampleRateHz: number,
): number[] {
  const dt = 1 / sampleRateHz;
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const alpha = rc / (rc + dt);

  const out: number[] = [];
  let yPrev = 0;
  let xPrev = input[0] ?? 0;

  for (let i = 0; i < input.length; i++) {
    const x = input[i] ?? 0;
    const y = alpha * (yPrev + x - xPrev);
    out.push(y);
    yPrev = y;
    xPrev = x;
  }
  return out;
}

function rcLowpass(
  input: readonly number[],
  cutoffHz: number,
  sampleRateHz: number,
): number[] {
  const dt = 1 / sampleRateHz;
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const alpha = dt / (rc + dt);

  const out: number[] = [];
  let yPrev = input[0] ?? 0;

  for (let i = 0; i < input.length; i++) {
    const x = input[i] ?? 0;
    const y = yPrev + alpha * (x - yPrev);
    out.push(y);
    yPrev = y;
  }
  return out;
}

export function bandpassRc(
  values: readonly number[],
  { lowHz, highHz, sampleRateHz }: BandpassOptions,
): number[] {
  if (lowHz <= 0 || highHz <= 0 || sampleRateHz <= 0) return [...values];
  if (highHz <= lowHz) return [...values];

  const centered = detrend(values);
  const hp = rcHighpass(centered, lowHz, sampleRateHz);
  return rcLowpass(hp, highHz, sampleRateHz);
}
