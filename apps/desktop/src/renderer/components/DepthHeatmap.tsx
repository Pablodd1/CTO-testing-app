import React, { useEffect, useRef } from 'react'

interface DepthHeatmapProps {
  depthData: Uint16Array
  width: number
  height: number
}

const DepthHeatmap: React.FC<DepthHeatmapProps> = ({ depthData, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')
    if (!ctx) return

    const imageData = ctx.createImageData(width, height)
    const data = imageData.data

    for (let i = 0; i < depthData.length; i++) {
      const depth = depthData[i]
      // Map depth (e.g. 0-10000mm) to heatmap color
      // Simplified: map to grayscale
      const v = (depth / 5000) * 255
      data[i * 4] = v // R
      data[i * 4 + 1] = 255 - v // G
      data[i * 4 + 2] = 128 // B
      data[i * 4 + 3] = 255 // A
    }

    ctx.putImageData(imageData, 0, 0)
  }, [depthData, width, height])

  return <canvas ref={canvasRef} width={width} height={height} style={{ width: '100%' }} />
}

export default DepthHeatmap
