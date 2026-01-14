import { contextBridge, ipcRenderer } from 'electron'
import { exposeElectronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  saveMeasurement: (data: any) => ipcRenderer.invoke('save-measurement', data),
  getHistory: () => ipcRenderer.invoke('get-history')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if mainland isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    exposeElectronAPI()
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
