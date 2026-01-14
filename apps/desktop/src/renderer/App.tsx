import React, { useRef } from 'react'
import CameraPreview from './components/CameraPreview'
import HistoryList from './components/HistoryList'
import { useMeasurement } from './hooks/useMeasurement'

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const { isMeasuring, heartRate, progress, startMeasurement } = useMeasurement(videoRef)

  return (
    <div className="container">
      <header>
        <h1>Vital Signs Detection Suite</h1>
      </header>
      <main>
        <div className="measurement-layout">
          <div className="preview-section">
            <CameraPreview videoRef={videoRef} />
            {isMeasuring && (
              <div className="measurement-overlay">
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="progress-text">Measuring... {Math.round(progress)}%</div>
              </div>
            )}
          </div>
          <div className="controls-section">
            <button 
              className={`start-btn ${isMeasuring ? 'disabled' : ''}`} 
              onClick={startMeasurement}
              disabled={isMeasuring}
            >
              {isMeasuring ? 'MEASURING...' : 'START MEASUREMENT'}
            </button>
            <div className="metrics">
              <div className="metric">
                <span className="label">Heart Rate</span>
                <span className="value">{heartRate ? `${heartRate} BPM` : '-- BPM'}</span>
              </div>
              <div className="metric">
                <span className="label">Breathing Rate</span>
                <span className="value">-- BR</span>
              </div>
            </div>
            <HistoryList />
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
