import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      saveMeasurement: (data: any) => Promise<any>
      getHistory: () => Promise<any[]>
    }
  }
}
