import React, { useEffect, useMemo, useState } from 'react';

export function CameraPreview(props: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}): React.ReactElement {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const constraints = useMemo(() => {
    return {
      video: selectedId ? { deviceId: { exact: selectedId } } : true,
      audio: false,
    } satisfies MediaStreamConstraints;
  }, [selectedId]);

  useEffect(() => {
    const init = async (): Promise<void> => {
      try {
        await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        const all = await navigator.mediaDevices.enumerateDevices();
        const videos = all.filter((d) => d.kind === 'videoinput');
        setDevices(videos);
        if (videos[0]?.deviceId) setSelectedId(videos[0].deviceId);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Camera permission denied');
      }
    };

    void init();
  }, []);

  useEffect(() => {
    const attach = async (): Promise<void> => {
      if (!props.videoRef.current) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        props.videoRef.current.srcObject = stream;
        await props.videoRef.current.play();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to start camera');
      }
    };

    void attach();

    return () => {
      const video = props.videoRef.current;
      const stream = video?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      if (video) video.srcObject = null;
    };
  }, [constraints, props.videoRef]);

  return (
    <div style={styles.shell}>
      <div style={styles.topBar}>
        <div style={styles.title}>Live Preview</div>
        <select style={styles.select} value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          {devices.map((d) => (
            <option value={d.deviceId} key={d.deviceId}>
              {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
            </option>
          ))}
        </select>
      </div>

      {error ? <div style={styles.error}>{error}</div> : null}

      <div style={styles.videoWrap}>
        <video ref={props.videoRef} style={styles.video} playsInline muted />
        <canvas ref={props.canvasRef} style={{ display: 'none' }} />
        <div style={styles.overlay}>
          <div style={styles.overlayText}>Position face ~60cm away · Good lighting</div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  shell: { display: 'flex', flexDirection: 'column', flex: 1 },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  title: { fontWeight: 700 },
  select: {
    padding: '8px 10px',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.12)',
    background: 'rgba(255,255,255,0.04)',
    color: 'rgba(255,255,255,0.9)',
    maxWidth: 280,
  },
  videoWrap: { position: 'relative', flex: 1 },
  video: { width: '100%', height: '100%', objectFit: 'cover' },
  overlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    border: '2px solid rgba(255,255,255,0.1)',
  },
  overlayText: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    padding: '8px 10px',
    borderRadius: 10,
    background: 'rgba(0,0,0,0.45)',
    fontSize: 12,
  },
  error: {
    padding: 12,
    color: '#ff6b6b',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
};
