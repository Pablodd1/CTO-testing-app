type Complex = { re: number; im: number };

function dftReal(signal: number[]): Complex[] {
  const n = signal.length;
  const out: Complex[] = new Array(n);

  for (let k = 0; k < n; k++) {
    let re = 0;
    let im = 0;
    for (let t = 0; t < n; t++) {
      const angle = (-2 * Math.PI * k * t) / n;
      const x = signal[t]!;
      re += x * Math.cos(angle);
      im += x * Math.sin(angle);
    }
    out[k] = { re, im };
  }

  return out;
}

function idftReal(freq: Complex[]): number[] {
  const n = freq.length;
  const out: number[] = new Array(n);

  for (let t = 0; t < n; t++) {
    let re = 0;
    for (let k = 0; k < n; k++) {
      const angle = (2 * Math.PI * k * t) / n;
      const X = freq[k]!;
      re += X.re * Math.cos(angle) - X.im * Math.sin(angle);
    }
    out[t] = re / n;
  }

  return out;
}

export function magnitudeSpectrum(signal: number[]): number[] {
  const freq = dftReal(signal);
  return freq.map((c) => Math.sqrt(c.re * c.re + c.im * c.im));
}

export function bandpassFilter(signal: number[], lowHz: number, highHz: number, sampleRate: number): number[] {
  if (signal.length === 0) return [];

  const n = signal.length;
  const freq = dftReal(signal);

  const binHz = sampleRate / n;

  for (let k = 0; k < n; k++) {
    const hz = k * binHz;
    const mirroredHz = (n - k) * binHz;
    const within = (hz >= lowHz && hz <= highHz) || (mirroredHz >= lowHz && mirroredHz <= highHz);
    if (!within) {
      freq[k] = { re: 0, im: 0 };
    }
  }

  return idftReal(freq);
}

export function detrend(signal: number[]): number[] {
  const n = signal.length;
  if (n === 0) return [];

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += signal[i]!;
    sumXY += i * signal[i]!;
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  return signal.map((value, i) => value - (slope * i + intercept));
}

export function movingAverage(signal: number[], windowSize: number): number[] {
  if (windowSize <= 1) return [...signal];

  const result: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = 0; i < signal.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(signal.length, i + halfWindow + 1);
    let sum = 0;
    for (let j = start; j < end; j++) sum += signal[j]!;
    result.push(sum / (end - start));
  }

  return result;
}

export function normalize(signal: number[]): number[] {
  if (signal.length === 0) return [];

  const mean = signal.reduce((acc, val) => acc + val, 0) / signal.length;
  const variance = signal.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / signal.length;
  const std = Math.sqrt(variance);

  if (std === 0) return signal.map(() => 0);
  return signal.map((val) => (val - mean) / std);
}

export function dominantFrequencyHz(
  signal: number[],
  sampleRate: number,
  minHz: number,
  maxHz: number
): { frequencyHz: number; peak: number; noiseFloor: number } {
  if (signal.length < 8) {
    return { frequencyHz: 0, peak: 0, noiseFloor: 0 };
  }

  const mags = magnitudeSpectrum(signal);
  const n = mags.length;
  const binHz = sampleRate / n;

  const startBin = Math.max(1, Math.floor(minHz / binHz));
  const endBin = Math.min(Math.floor(maxHz / binHz), Math.floor(n / 2));

  let bestBin = startBin;
  let bestMag = mags[startBin] ?? 0;

  let noiseSum = 0;
  let noiseCount = 0;

  for (let k = startBin; k <= endBin; k++) {
    const mag = mags[k] ?? 0;
    if (mag > bestMag) {
      bestMag = mag;
      bestBin = k;
    }
    noiseSum += mag;
    noiseCount++;
  }

  const noiseFloor = noiseCount === 0 ? 0 : noiseSum / noiseCount;

  return {
    frequencyHz: bestBin * binHz,
    peak: bestMag,
    noiseFloor,
  };
}
