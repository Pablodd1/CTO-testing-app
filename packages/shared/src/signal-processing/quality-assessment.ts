import type { SignalQuality } from '../types';

export function calculateSNR(peak: number, noiseFloor: number): number {
  if (noiseFloor <= 0) return 0;
  return peak / noiseFloor;
}

export function assessSignalQuality(
  snr: number,
  motionArtifact: number,
  lightingQuality: number
): SignalQuality {
  const snrScore = Math.min(1, snr / 10);
  const motionScore = 1 - Math.min(1, motionArtifact);
  const lightScore = Math.min(1, lightingQuality);

  const overall = (snrScore * 0.6 + motionScore * 0.25 + lightScore * 0.15) * 100;

  return {
    snr,
    motionArtifact,
    lightingQuality,
    overall,
  };
}
