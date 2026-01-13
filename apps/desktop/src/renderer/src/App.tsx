import React, { useEffect, useState } from 'react';
import { MeasurementScreen } from './components/MeasurementScreen.js';

export function App() {
  const [appInfo, setAppInfo] = useState<{ version: string; platform: string } | null>(null);

  useEffect(() => {
    void window.vitals.getAppInfo().then(setAppInfo).catch(() => setAppInfo(null));
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 16 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1 style={{ margin: 0 }}>Vitals Suite</h1>
        <div style={{ opacity: 0.7, fontSize: 12 }}>
          {appInfo ? `${appInfo.platform} • v${appInfo.version}` : 'offline'}
        </div>
      </header>

      <p style={{ marginTop: 8, color: '#b45309' }}>
        Informational only. Not FDA-approved. Not a substitute for medical advice.
      </p>

      <MeasurementScreen />
    </div>
  );
}
