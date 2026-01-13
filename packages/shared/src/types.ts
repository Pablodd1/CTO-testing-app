export interface VitalSignsMeasurement {
  id: string;
  timestamp: number;
  heartRate: HeartRateResult;
  hrv: HRVResult;
  breathingRate: BreathingRateResult;
  confidence: number;
  deviceInfo: DeviceInfo;
  rawSignal?: RawSignal;
}

export interface HeartRateResult {
  bpm: number;
  errorMargin: number;
  confidence: number;
  interpretation: 'low' | 'normal' | 'elevated' | 'high';
}

export interface HRVResult {
  sdnn: number;
  rmssd: number;
  pnn50: number;
  lfHfRatio: number;
  confidence: number;
  interpretation: 'poor' | 'fair' | 'good' | 'excellent';
  stressLevel: 'low' | 'moderate' | 'high';
}

export interface BreathingRateResult {
  breathsPerMinute: number;
  errorMargin: number;
  confidence: number;
  pattern: 'regular' | 'irregular' | 'shallow' | 'deep';
}

export interface DeviceInfo {
  deviceType: 'orbbec-femto-mega' | 'usb-webcam' | 'built-in-camera' | 'iphone-lidar' | 'android-camera';
  deviceName: string;
  resolution: {
    width: number;
    height: number;
  };
  fps: number;
  hasDepth: boolean;
}

export interface RawSignal {
  ppgSignal?: number[];
  depthSignal?: number[];
  rrIntervals?: number[];
  timestamps: number[];
  sampleRate: number;
}

export interface CameraFrame {
  timestamp: number;
  rgbData?: Uint8Array;
  depthData?: Uint16Array;
  width: number;
  height: number;
}

export interface SignalQuality {
  snr: number;
  motionArtifact: number;
  lightingQuality: number;
  overall: number;
}

export interface MeasurementConfig {
  duration: number;
  confidenceThreshold: number;
  enableDepth: boolean;
  enablePPG: boolean;
  enableBreathing: boolean;
}

export interface CalibrationData {
  distance: number;
  lightingLevel: number;
  skinToneCompensation: number;
}

export type MeasurementStatus = 'idle' | 'calibrating' | 'measuring' | 'processing' | 'complete' | 'error';
