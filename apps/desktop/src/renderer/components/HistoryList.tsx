import React, { useEffect, useState } from 'react'

interface Measurement {
  id: number
  timestamp: string
  hr: number
  breathing_rate: number
  confidence: number
}

const HistoryList: React.FC = () => {
  const [history, setHistory] = useState<Measurement[]>([])

  const loadHistory = async () => {
    const data = await window.api.getHistory()
    setHistory(data)
  }

  useEffect(() => {
    loadHistory()
    // Refresh every 10 seconds
    const interval = setInterval(loadHistory, 10000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="history-list">
      <h3>Recent Measurements</h3>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>HR</th>
            <th>Confidence</th>
          </tr>
        </thead>
        <tbody>
          {history.map((m) => (
            <tr key={m.id}>
              <td>{new Date(m.timestamp).toLocaleString()}</td>
              <td>{m.hr} BPM</td>
              <td>{Math.round(m.confidence * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default HistoryList
