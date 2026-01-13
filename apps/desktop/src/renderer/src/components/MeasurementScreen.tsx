import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectBreathingRate, detectHeartRateBpm } from '@vitals/signal-processing';

const DEFAULT_DURATION_SEC = 30;
const TARGET_SAMPLE_RATE_HZ = 30;

type Metrics = {
  hrBpm?: number;
  breathingRate?: number;
  confidencePct?: number;
};

export function MeasurementScreen() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const samplesRef = useRef<number[]>([]);
  const startedAtRef = useRef<number | null>(null);

  const [isMeasuring, setIsMeasuring] = useState(false);
  const [remainingSec, setRemainingSec] = useState(DEFAULT_DURATION_SEC);
  const [metrics, setMetrics] = useState<Metrics>({});
  const [error, setError] = useState<string | null>(null);

  const progress = useMemo(() => {
    return 1 - remainingSec / DEFAULT_DURATION_SEC;
  }, [remainingSec]);

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;

    const video = videoRef.current;
    const stream = video?.srcObject;
    if (stream && stream instanceof MediaStream) {
      for (const track of stream.getTracks()) track.stop();
    }
    if (video) video.srcObject = null;

    setIsMeasuring(false);
  }, []);

  const computeMetrics = useCallback(() => {
    const raw = samplesRef.current;
    if (raw.length < TARGET_SAMPLE_RATE_HZ * 6) return;

    const hr = detectHeartRateBpm(raw, TARGET_SAMPLE_RATE_HZ);
    const br = detectBreathingRate(raw, TARGET_SAMPLE_RATE_HZ);

    const confidencePct = Math.round(
      100 * Math.max(hr?.confidence ?? 0, br?.confidence ?? 0),
    );

    setMetrics({
      hrBpm: hr ? Math.round(hr.bpm) : undefined,
      breathingRate: br ? Math.round(br.breathsPerMin) : undefined,
      confidencePct,
    });
  }, []);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const startedAt = startedAtRef.current;
    if (!startedAt) return;

    const now = performance.now();
    const elapsedSec = (now - startedAt) / 1000;
    const remaining = Math.max(0, DEFAULT_DURATION_SEC - elapsedSec);
    setRemainingSec(Math.ceil(remaining));

    const w = 160;
    const h = 120;

    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);

    const img = ctx.getImageData(0, 0, w, h);
    let greenSum = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      greenSum += img.data[i + 1] ?? 0;
    }

    samplesRef.current.push(greenSum / (w * h));

    const maxSamples = DEFAULT_DURATION_SEC * TARGET_SAMPLE_RATE_HZ;
    if (samplesRef.current.length > maxSamples) {
      samplesRef.current = samplesRef.current.slice(-maxSamples);
    }

    if (Math.floor(elapsedSec) % 2 === 0) computeMetrics();

    if (remaining <= 0) {
      stop();
      return;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [computeMetrics, stop]);

  const start = useCallback(async () => {
    setError(null);
    setMetrics({});
    samplesRef.current = [];
    startedAtRef.current = performance.now();
    setRemainingSec(DEFAULT_DURATION_SEC);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });

      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setIsMeasuring(true);
      rafRef.current = requestAnimationFrame(tick);
    } catch (e: any) {
      setError(e?.message ?? 'Unable to access camera');
      stop();
    }
  }, [stop, tick]);

  useEffect(() => () => stop(), [stop]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginTop: 12 }}>
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ margin: 0 }}>Preview</h2>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Target: face ~60cm away</div>
        </div>
        <video
          ref={videoRef}
          style={{ width: '100%', marginTop: 8, borderRadius: 8, background: '#111827' }}
          playsInline
          muted
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
        <h2 style={{ marginTop: 0 }}>Measurement</h2>

        {error ? <div style={{ color: '#b91c1c', marginBottom: 8 }}>{error}</div> : null}

        <button
          onClick={isMeasuring ? stop : start}
          style={{
            width: '100%',
            padding: '12px 16px',
            fontSize: 16,
            borderRadius: 8,
            border: '1px solid #111827',
            background: isMeasuring ? '#f3f4f6' : '#111827',
            color: isMeasuring ? '#111827' : '#f9fafb',
            cursor: 'pointer',
          }}
        >
          {isMeasuring ? 'Stop' : 'Start Measurement'}
        </button>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Countdown</div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{remainingSec}s</div>
          <div style={{ height: 8, background: '#e5e7eb', borderRadius: 999, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${Math.round(progress * 100)}%`,
                background: '#2563eb',
              }}
            />
          </div>
        </div>

        <div style={{ marginTop: 16, display: 'grid', gap: 8 }}>
          <MetricRow label="HR" value={metrics.hrBpm ? `${metrics.hrBpm} BPM` : '—'} />
          <MetricRow
            label="Breathing"
            value={metrics.breathingRate ? `${metrics.breathingRate} / min` : '—'}
          />
          <MetricRow
            label="Signal quality"
            value={metrics.confidencePct !== undefined ? `${metrics.confidencePct}%` : '—'}
          />
        </div>
      </div>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <div style={{ fontSize: 14, opacity: 0.8 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 600 }}>{value}</div>
    </div>
  );
}
