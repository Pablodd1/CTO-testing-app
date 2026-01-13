import type { CameraFrame, DeviceInfo } from '@vitals/shared';
import type { OrbbecAdapter, StreamConfig } from './orbbec-adapter';
import { OrbbecAdapterStub } from './orbbec-adapter';

export class CameraManager {
  private adapter: OrbbecAdapter;
  private currentDeviceId: string | null = null;

  constructor(adapter?: OrbbecAdapter) {
    this.adapter = adapter ?? new OrbbecAdapterStub();
  }

  async listAvailableDevices(): Promise<DeviceInfo[]> {
    const orbbecDevices = await this.adapter.enumerateDevices();

    return orbbecDevices.map((d) => ({
      deviceType: 'orbbec-femto-mega' as const,
      deviceName: d.deviceName,
      resolution: {
        width: d.rgbResolution?.width ?? 1920,
        height: d.rgbResolution?.height ?? 1080,
      },
      fps: 30,
      hasDepth: d.hasDepth,
    }));
  }

  async connectToDevice(deviceId: string, streamConfig: StreamConfig): Promise<void> {
    await this.adapter.connect(deviceId);
    await this.adapter.startStreams(streamConfig);
    this.currentDeviceId = deviceId;
  }

  async disconnectDevice(): Promise<void> {
    await this.adapter.stopStreams();
    await this.adapter.disconnect();
    this.currentDeviceId = null;
  }

  async captureFrame(): Promise<CameraFrame | null> {
    if (!this.adapter.isConnected()) {
      return null;
    }

    return this.adapter.getNextFrame();
  }

  isConnected(): boolean {
    return this.adapter.isConnected();
  }

  getCurrentDeviceId(): string | null {
    return this.currentDeviceId;
  }
}
