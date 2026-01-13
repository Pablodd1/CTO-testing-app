import { contextBridge, ipcRenderer } from 'electron';

export type AppInfo = {
  version: string;
  platform: string;
};

contextBridge.exposeInMainWorld('vitals', {
  getAppInfo: async (): Promise<AppInfo> => ipcRenderer.invoke('app:getInfo'),
});
