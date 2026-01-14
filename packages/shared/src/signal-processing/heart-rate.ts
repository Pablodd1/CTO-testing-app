// @ts-ignore
import { FFT } from 'dsp.js'

export function calculateHeartRate(signal: number[], sampleRate: number): number {
  if (signal.length < 2) return 0

  const fftSize = Math.pow(2, Math.ceil(Math.log2(signal.length)))
  const fft = new FFT(fftSize, sampleRate)
  
  // Zero-padding
  const paddedSignal = new Float64Array(fftSize)
  paddedSignal.set(signal)

  fft.forward(paddedSignal)
  const spectrum = fft.spectrum

  // Search in 40-200 BPM range
  const minFreq = 40 / 60
  const maxFreq = 200 / 60
  
  let maxVal = -1
  let maxIdx = -1

  for (let i = 0; i < spectrum.length; i++) {
    const freq = (i * sampleRate) / fftSize
    if (freq >= minFreq && freq <= maxFreq) {
      if (spectrum[i] > maxVal) {
        maxVal = spectrum[i]
        maxIdx = i
      }
    }
  }

  if (maxIdx === -1) return 0
  return (maxIdx * sampleRate * 60) / fftSize
}
