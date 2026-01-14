import React, { useEffect, useState } from 'react'

interface CameraPreviewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
}

const CameraPreview: React.FC<CameraPreviewProps> = ({ videoRef }) => {
  const [error, setError] = useState<string | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  useEffect(() => {
    async function getDevices() {
      try {
        const devInfo = await navigator.mediaDevices.enumerateDevices()
        const videoDevices = devInfo.filter(device => device.kind === 'videoinput')
        setDevices(videoDevices)
        
        if (videoDevices.length > 0) {
          startStream(videoDevices[0].deviceId)
        }
      } catch (err) {
        setError('Error enumerating devices')
      }
    }

    getDevices()

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  const startStream = async (deviceId: string) => {
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach(track => track.stop())
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } }
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch (err) {
      setError('Error accessing camera')
    }
  }

  return (
    <div className="camera-preview">
      {error && <div className="error">{error}</div>}
      <video ref={videoRef} autoPlay playsInline muted />
      <div className="controls">
        <select onChange={(e) => startStream(e.target.value)}>
          {devices.map((device) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Camera ${device.deviceId}`}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export default CameraPreview
