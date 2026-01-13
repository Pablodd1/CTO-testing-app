import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron';
import { join } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import ElectronStore from 'electron-store';
import type { VitalSignsMeasurement } from '@vitals/shared';
import { CameraManager } from '@vitals/orbbec';

const store = new ElectronStore<{ theme: 'light' | 'dark' }>();
const cameraManager = new CameraManager();

let mainWindow: BrowserWindow | null = null;

function getMeasurementsPath(): string {
  return join(app.getPath('userData'), 'measurements.json');
}

async function readMeasurements(): Promise<VitalSignsMeasurement[]> {
  try {
    const file = await readFile(getMeasurementsPath(), 'utf8');
    const parsed = JSON.parse(file) as VitalSignsMeasurement[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeMeasurements(measurements: VitalSignsMeasurement[]): Promise<void> {
  await writeFile(getMeasurementsPath(), JSON.stringify(measurements, null, 2), 'utf8');
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    await mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    await mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(async () => {
  const theme = store.get('theme');
  if (theme) nativeTheme.themeSource = theme;

  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('settings:get', (_event, key: 'theme') => {
  return store.get(key);
});

ipcMain.handle('settings:set', (_event, key: 'theme', value: 'light' | 'dark') => {
  store.set(key, value);
  nativeTheme.themeSource = value;
});

ipcMain.handle('measurements:list', async () => {
  return readMeasurements();
});

ipcMain.handle('measurements:save', async (_event, measurement: VitalSignsMeasurement) => {
  const existing = await readMeasurements();
  const updated = [measurement, ...existing].slice(0, 1000);
  await writeMeasurements(updated);
  return true;
});

ipcMain.handle('orbbec:list-devices', async () => {
  return cameraManager.listAvailableDevices();
});
