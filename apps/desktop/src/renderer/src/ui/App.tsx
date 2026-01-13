import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { VitalSignsMeasurement } from '@vitals/shared';
import { calculateHRV, calculateAdaptiveThreshold, detectHeartRate, detectPeaks } from '@vitals/shared';
import { CameraPreview } from './components/CameraPreview';
import { SignalQualityBar } from './components/SignalQualityBar';

const DEFAULT_DURATION_SECONDS = 30;

export function App(): React.ReactElement {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const samplesRef = useRef<{ ppg: number[]; timestamps: number[] }>({ ppg: [], timestamps: [] });

  const [durationSec, setDurationSec] = useState(DEFAULT_DURATION_SECONDS);
  const [status, setStatus] = useState<'idle' | 'measuring' | 'complete' | 'error'>('idle');
  const [countdown, setCountdown] = useState(durationSec);

  const [ppg, setPpg] = useState<number[]>([]);
  const [timestamps, setTimestamps] = useState<number[]>([]);

  const [hrBpm, setHrBpm] = useState<number>(0);
  const [hrConfidence, setHrConfidence] = useState<number>(0);
  const [hrvRmssd, setHrvRmssd] = useState<number>(0);
  const [breathing, setBreathing] = useState<number>(0);

  const [history, setHistory] = useState<VitalSignsMeasurement[]>([]);

  const sampleRate = useMemo(() => 15, []);

  useEffect(() => {
    void window.vitals.measurements.list().then(setHistory);
  }, []);

  useEffect(() => {
    setCountdown(durationSec);
  }, [durationSec]);

  const startMeasurement = async (): Promise<void> => {
    setStatus('measuring');
    setPpg([]);
    setTimestamps([]);
    setHrBpm(0);
    setHrConfidence(0);
    setHrvRmssd(0);
    setBreathing(0);

    samplesRef.current = { ppg: [], timestamps: [] };

    const startedAt = Date.now();
    const intervalMs = Math.round(1000 / sampleRate);

    const timer = window.setInterval(() => {
      const now = Date.now();
      const elapsedSec = (now - startedAt) / 1000;
      const remaining = Math.max(0, Math.ceil(durationSec - elapsedSec));
      setCountdown(remaining);

      const sample = sampleGreenChannel(videoRef.current, canvasRef.current);
      samplesRef.current.ppg.push(sample);
      samplesRef.current.timestamps.push(now);
      setPpg([...samplesRef.current.ppg]);
      setTimestamps([...samplesRef.current.timestamps]);

      if (elapsedSec >= durationSec) {
        window.clearInterval(timer);
        finalizeMeasurement(samplesRef.current.ppg, samplesRef.current.timestamps).catch(() =>
          setStatus('error')
        );
      }
    }, intervalMs);
  };

  const finalizeMeasurement = async (samples: number[], ts: number[]): Promise<void> => {
    const hr = detectHeartRate(samples, sampleRate);

    const normalized = normalizeForPeaks(samples);
    const threshold = calculateAdaptiveThreshold(normalized);
    const peaks = detectPeaks(normalized, threshold);

    const rrMs: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const dt = (peaks[i]! - peaks[i - 1]!) / sampleRate;
      rrMs.push(dt * 1000);
    }

    const hrv = calculateHRV(rrMs);

    const measurement: VitalSignsMeasurement = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      heartRate: hr,
      hrv,
      breathingRate: {
        breathsPerMinute: 0,
        errorMargin: 0,
        confidence: 0,
        pattern: 'regular',
      },
      confidence: Math.round((hr.confidence * 0.7 + hrv.confidence * 0.3) * 10) / 10,
      deviceInfo: {
        deviceType: 'usb-webcam',
        deviceName: 'Webcam',
        resolution: { width: 0, height: 0 },
        fps: sampleRate,
        hasDepth: false,
      },
      rawSignal: {
        ppgSignal: samples,
        timestamps: ts,
        sampleRate,
      },
    };

    setHrBpm(hr.bpm);
    setHrConfidence(hr.confidence);
    setHrvRmssd(hrv.rmssd);
    setBreathing(0);

    await window.vitals.measurements.save(measurement);
    const updated = await window.vitals.measurements.list();
    setHistory(updated);

    setStatus('complete');
  };

  return (
    <div style={styles.shell}>
      <header style={styles.header}>
        <div>
          <div style={styles.title}>Vitals Suite (Desktop MVP)</div>
          <div style={styles.subtitle}>
            Informational only — not FDA-approved. Do not use for medical diagnosis.
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main style={styles.main}>
        <section style={styles.previewPane}>
          <CameraPreview videoRef={videoRef} canvasRef={canvasRef} />
        </section>

        <section style={styles.controlsPane}>
          <div style={styles.card}>
            <div style={styles.cardTitle}>Measurement</div>

            <div style={styles.row}>
              <label style={styles.label}>Duration</label>
              <input
                type="range"
                min={15}
                max={60}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                disabled={status === 'measuring'}
              />
              <div style={styles.value}>{durationSec}s</div>
            </div>

            <button
              style={styles.startButton}
              onClick={() => void startMeasurement()}
              disabled={status === 'measuring'}
            >
              {status === 'measuring' ? `MEASURING (${countdown}s)` : 'START MEASUREMENT'}
            </button>

            <div style={styles.metrics}>
              <Metric label="HR" value={hrBpm ? `${hrBpm} bpm` : '—'} sub={`${hrConfidence}% conf`} />
              <Metric label="HRV (RMSSD)" value={hrvRmssd ? `${hrvRmssd} ms` : '—'} />
              <Metric label="Breathing" value={breathing ? `${breathing} bpm` : '—'} />
            </div>

            <div style={styles.row}>
              <label style={styles.label}>Signal Quality</label>
              <SignalQualityBar value={hrConfidence} />
              <div style={styles.value}>{hrConfidence}%</div>
            </div>

            <div style={styles.muted}>
              Samples: {ppg.length} · Last: {ppg.length ? Math.round(ppg[ppg.length - 1]!) : '—'} · TS: {timestamps.length}
            </div>
          </div>

          <div style={styles.card}>
            <div style={styles.cardTitle}>History</div>
            <div style={styles.history}>
              {history.slice(0, 10).map((m) => (
                <div key={m.id} style={styles.historyItem}>
                  <div style={styles.historyTop}>
                    <div style={styles.historyTime}>{new Date(m.timestamp).toLocaleString()}</div>
                    <div style={styles.historyConf}>{m.confidence}%</div>
                  </div>
                  <div style={styles.historyBottom}>
                    HR {m.heartRate.bpm} bpm · RMSSD {m.hrv.rmssd} ms
                  </div>
                </div>
              ))}
              {history.length === 0 && <div style={styles.muted}>No saved measurements yet.</div>}
            </div>
          </div>

          <div style={styles.muted}>
            Orbbec device enumeration is wired via IPC (stubbed until native SDK bindings are added).
          </div>
        </section>
      </main>

      <footer style={styles.footer}>
        Status: <strong>{status}</strong>
      </footer>
    </div>
  );
}

function Metric(props: { label: string; value: string; sub?: string }): React.ReactElement {
  return (
    <div style={styles.metric}>
      <div style={styles.metricLabel}>{props.label}</div>
      <div style={styles.metricValue}>{props.value}</div>
      {props.sub ? <div style={styles.metricSub}>{props.sub}</div> : null}
    </div>
  );
}

function ThemeToggle(): React.ReactElement {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    void window.vitals.settings.getTheme().then((t) => {
      if (t) setTheme(t);
    });
  }, []);

  const toggle = async (): Promise<void> => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    await window.vitals.settings.setTheme(next);
    document.documentElement.dataset.theme = next;
  };

  return (
    <button style={styles.themeButton} onClick={() => void toggle()}>
      Theme: {theme}
    </button>
  );
}

function sampleGreenChannel(video: HTMLVideoElement | null, canvas: HTMLCanvasElement | null): number {
  if (!video || !canvas) return 0;
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return 0;

  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0;

  ctx.drawImage(video, 0, 0, w, h);

  const roiW = Math.floor(w * 0.2);
  const roiH = Math.floor(h * 0.2);
  const roiX = Math.floor(w * 0.4);
  const roiY = Math.floor(h * 0.2);

  const img = ctx.getImageData(roiX, roiY, roiW, roiH);

  let sumG = 0;
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    sumG += data[i + 1] ?? 0;
  }

  return sumG / (data.length / 4);
}

function normalizeForPeaks(signal: number[]): number[] {
  if (signal.length === 0) return [];
  const mean = signal.reduce((acc, v) => acc + v, 0) / signal.length;
  const variance = signal.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / signal.length;
  const std = Math.sqrt(variance);
  if (std === 0) return signal.map(() => 0);
  return signal.map((v) => (v - mean) / std);
}

const styles: Record<string, React.CSSProperties> = {
  shell: {
    fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    color: 'rgba(255,255,255,0.9)',
    background: '#0b0f14',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  title: { fontSize: 18, fontWeight: 700 },
  subtitle: { fontSize: 12, opacity: 0.7, marginTop: 4 },
  main: {
    flex: 1,
    display: 'grid',
    gridTemplateColumns: '3fr 2fr',
    gap: 16,
    padding: 16,
    overflow: 'hidden',
  },
  previewPane: {
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12,
    overflow: 'hidden',
    background: '#06090d',
    display: 'flex',
  },
  controlsPane: { display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto' },
  card: {
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
    background: 'rgba(255,255,255,0.03)',
  },
  cardTitle: { fontWeight: 700, marginBottom: 8 },
  row: { display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 },
  label: { width: 110, fontSize: 12, opacity: 0.7 },
  value: { width: 56, textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
  startButton: {
    marginTop: 12,
    width: '100%',
    padding: '14px 12px',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.12)',
    background: '#1a2bff',
    color: 'white',
    fontWeight: 800,
    cursor: 'pointer',
  },
  metrics: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 10,
    marginTop: 12,
  },
  metric: {
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 10,
    padding: 10,
    background: 'rgba(0,0,0,0.2)',
  },
  metricLabel: { fontSize: 12, opacity: 0.7 },
  metricValue: { fontSize: 20, fontWeight: 800, marginTop: 4 },
  metricSub: { fontSize: 12, opacity: 0.7, marginTop: 4 },
  history: { display: 'flex', flexDirection: 'column', gap: 8 },
  historyItem: {
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 10,
    padding: 10,
    background: 'rgba(0,0,0,0.15)',
  },
  historyTop: { display: 'flex', justifyContent: 'space-between', marginBottom: 4 },
  historyTime: { fontSize: 12, opacity: 0.8 },
  historyConf: { fontSize: 12, opacity: 0.8 },
  historyBottom: { fontSize: 12, opacity: 0.8 },
  muted: { fontSize: 12, opacity: 0.6 },
  themeButton: {
    padding: '8px 10px',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.12)',
    background: 'transparent',
    color: 'rgba(255,255,255,0.9)',
    cursor: 'pointer',
  },
  footer: {
    padding: 12,
    borderTop: '1px solid rgba(255,255,255,0.08)',
    fontSize: 12,
    opacity: 0.8,
  },
};
