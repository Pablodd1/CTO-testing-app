import type { CameraFrame } from '@vitals/shared';

export interface OrbbecDeviceInfo {
  deviceId: string;
  deviceName: string;
  serialNumber: string;
  hasDepth: boolean;
  hasRgb: boolean;
  depthResolution?: { width: number; height: number };
  rgbResolution?: { width: number; height: number };
}

export interface OrbbecAdapter {
  enumerateDevices(): Promise<OrbbecDeviceInfo[]>;
  connect(deviceId: string): Promise<void>;
  disconnect(): Promise<void>;
  startStreams(config: StreamConfig): Promise<void>;
  stopStreams(): Promise<void>;
  getNextFrame(): Promise<CameraFrame | null>;
  isConnected(): boolean;
}

export interface StreamConfig {
  enableRgb: boolean;
  enableDepth: boolean;
  rgbFps?: number;
  depthFps?: number;
}

export class OrbbecAdapterStub implements OrbbecAdapter {
  private connected = false;

  async enumerateDevices(): Promise<OrbbecDeviceInfo[]> {
    console.warn('[OrbbecAdapter] Stub implementation: No native SDK loaded');
    return [];
  }

  async connect(_deviceId: string): Promise<void> {
    console.warn('[OrbbecAdapter] Stub implementation: Simulating connection');
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  async startStreams(_config: StreamConfig): Promise<void> {
    console.warn('[OrbbecAdapter] Stub implementation: No streams started');
  }

  async stopStreams(): Promise<void> {
    console.warn('[OrbbecAdapter] Stub implementation: No streams stopped');
  }

  async getNextFrame(): Promise<CameraFrame | null> {
    return null;
  }

  isConnected(): boolean {
    return this.connected;
  }
}
