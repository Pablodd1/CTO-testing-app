import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'

const dbPath = join(app.getPath('userData'), 'measurements.db')
const db = new Database(dbPath)

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS measurements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    hr INTEGER,
    hrv_sdnn REAL,
    hrv_rmssd REAL,
    breathing_rate REAL,
    confidence REAL,
    device_info TEXT
  )
`)

export default db

export const saveMeasurement = (data: any) => {
  const stmt = db.prepare(`
    INSERT INTO measurements (hr, hrv_sdnn, hrv_rmssd, breathing_rate, confidence, device_info)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  return stmt.run(data.hr, data.hrv_sdnn, data.hrv_rmssd, data.breathing_rate, data.confidence, data.device_info)
}

export const getHistory = () => {
  const stmt = db.prepare('SELECT * FROM measurements ORDER BY timestamp DESC LIMIT 100')
  return stmt.all()
}
