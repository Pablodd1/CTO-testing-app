import { useState, useRef, useEffect } from 'react'
import { PPGExtractor, ButterworthFilter, calculateHeartRate } from 'shared'

export const useMeasurement = (videoRef: React.RefObject<HTMLVideoElement>) => {
  const [isMeasuring, setIsMeasuring] = useState(false)
  const [heartRate, setHeartRate] = useState<number | null>(null)
  const [progress, setProgress] = useState(0)
  const extractorRef = useRef(new PPGExtractor())
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationRef = useRef<number | null>(null)

  const startMeasurement = () => {
    setIsMeasuring(true)
    setHeartRate(null)
    setProgress(0)
    extractorRef.current.clear()

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas')
    }

    const duration = 30000 // 30 seconds
    const startTime = Date.now()

    const process = () => {
      const now = Date.now()
      const elapsed = now - startTime
      setProgress(Math.min((elapsed / duration) * 100, 100))

      if (elapsed >= duration) {
        stopMeasurement()
        return
      }

      if (videoRef.current && canvasRef.current) {
        const video = videoRef.current
        const canvas = canvasRef.current
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          extractorRef.current.processFrame(canvas, now)
        }
      }

      animationRef.current = requestAnimationFrame(process)
    }

    animationRef.current = requestAnimationFrame(process)
  }

  const stopMeasurement = () => {
    setIsMeasuring(false)
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }

    const signal = extractorRef.current.getSignal()
    if (signal.green.length > 0) {
      // Apply filtering
      const filter = new ButterworthFilter(1.5, 30) // Assuming 30fps
      const filteredGreen = filter.filter(signal.green)
      
      const hr = calculateHeartRate(filteredGreen, 30)
      setHeartRate(Math.round(hr))

      // Save to database
      window.api.saveMeasurement({
        hr: Math.round(hr),
        hrv_sdnn: 0, // Placeholder
        hrv_rmssd: 0, // Placeholder
        breathing_rate: 0, // Placeholder
        confidence: 0.8, // Placeholder
        device_info: 'Built-in Camera'
      })
    }
  }

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [])

  return { isMeasuring, heartRate, progress, startMeasurement }
}
