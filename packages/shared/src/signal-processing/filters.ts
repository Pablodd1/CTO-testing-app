export class ButterworthFilter {
  // Simple implementation of a Butterworth filter
  // For a real-world application, a more robust library or implementation would be used
  private alpha: number

  constructor(cutoff: number, sampleRate: number) {
    this.alpha = (2 * Math.PI * cutoff) / sampleRate
  }

  public filter(data: number[]): number[] {
    const result: number[] = []
    let prev = data[0]
    for (const val of data) {
      const filtered = prev + this.alpha * (val - prev)
      result.push(filtered)
      prev = filtered
    }
    return result
  }
}

export function calculateSNR(signal: number[]): number {
  if (signal.length === 0) return 0
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length
  const variance = signal.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / signal.length
  const stdDev = Math.sqrt(variance)
  
  if (stdDev === 0) return 0
  return mean / stdDev
}
