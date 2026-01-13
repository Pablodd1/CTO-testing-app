import React from 'react';

export function SignalQualityBar(props: { value: number }): React.ReactElement {
  const pct = Math.max(0, Math.min(100, props.value));
  const color = pct >= 80 ? '#22c55e' : pct >= 60 ? '#a3e635' : pct >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div style={styles.track} aria-label={`Signal quality ${pct}%`}>
      <div style={{ ...styles.fill, width: `${pct}%`, background: color }} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  track: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    background: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    transition: 'width 150ms ease',
  },
};
