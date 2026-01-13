import { contextBridge, ipcRenderer } from 'electron';
import type { VitalSignsMeasurement, DeviceInfo } from '@vitals/shared';

export type Theme = 'light' | 'dark';

const api = {
  settings: {
    getTheme: (): Promise<Theme | undefined> => ipcRenderer.invoke('settings:get', 'theme'),
    setTheme: (theme: Theme): Promise<void> => ipcRenderer.invoke('settings:set', 'theme', theme),
  },
  measurements: {
    list: (): Promise<VitalSignsMeasurement[]> => ipcRenderer.invoke('measurements:list'),
    save: (m: VitalSignsMeasurement): Promise<boolean> => ipcRenderer.invoke('measurements:save', m),
  },
  orbbec: {
    listDevices: (): Promise<DeviceInfo[]> => ipcRenderer.invoke('orbbec:list-devices'),
  },
};

contextBridge.exposeInMainWorld('vitals', api);

export type VitalsApi = typeof api;
