export type Spectrum = {
  frequenciesHz: number[];
  magnitudes: number[];
};

export function dftMagnitude(
  values: readonly number[],
  sampleRateHz: number,
  options?: { maxFrequencyHz?: number },
): Spectrum {
  const n = values.length;
  if (n === 0) return { frequenciesHz: [], magnitudes: [] };

  const maxHz = options?.maxFrequencyHz ?? sampleRateHz / 2;
  const maxBin = Math.min(Math.floor((maxHz * n) / sampleRateHz), Math.floor(n / 2));

  const frequenciesHz: number[] = [];
  const magnitudes: number[] = [];

  for (let k = 0; k <= maxBin; k++) {
    let real = 0;
    let imag = 0;

    for (let t = 0; t < n; t++) {
      const x = values[t] ?? 0;
      const angle = (2 * Math.PI * k * t) / n;
      real += x * Math.cos(angle);
      imag -= x * Math.sin(angle);
    }

    const mag = Math.sqrt(real * real + imag * imag) / n;
    frequenciesHz.push((k * sampleRateHz) / n);
    magnitudes.push(mag);
  }

  return { frequenciesHz, magnitudes };
}
