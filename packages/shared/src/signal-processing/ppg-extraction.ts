import type { CameraFrame } from '../types';

export interface PPGSignal {
  red: number[];
  green: number[];
  blue: number[];
  timestamps: number[];
}

export function extractPPGFromFrame(frame: CameraFrame, roi?: ROI): number[] {
  if (!frame.rgbData) {
    return [0];
  }

  const { width, height, rgbData } = frame;
  const actualROI = roi || detectFaceROI(width, height);

  let redSum = 0;
  let greenSum = 0;
  let blueSum = 0;
  let pixelCount = 0;

  for (let y = actualROI.y; y < actualROI.y + actualROI.height; y++) {
    for (let x = actualROI.x; x < actualROI.x + actualROI.width; x++) {
      const idx = (y * width + x) * 4;
      const r = rgbData[idx] ?? 0;
      const g = rgbData[idx + 1] ?? 0;
      const b = rgbData[idx + 2] ?? 0;

      if (isSkinPixel(r, g, b)) {
        redSum += r;
        greenSum += g;
        blueSum += b;
        pixelCount++;
      }
    }
  }

  if (pixelCount === 0) {
    return [0];
  }

  const greenAvg = greenSum / pixelCount;
  return [greenAvg];
}

export interface ROI {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function detectFaceROI(width: number, height: number): ROI {
  const centerX = width / 2;
  const centerY = height / 3;
  const roiWidth = Math.floor(width * 0.3);
  const roiHeight = Math.floor(height * 0.3);

  return {
    x: Math.floor(centerX - roiWidth / 2),
    y: Math.floor(centerY - roiHeight / 2),
    width: roiWidth,
    height: roiHeight,
  };
}

export function isSkinPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);

  if (max - min < 15) return false;

  if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) {
    return true;
  }

  const h = rgbToHue(r, g, b);
  const s = max === 0 ? 0 : ((max - min) / max) * 100;
  const v = max;

  if (h >= 0 && h <= 50 && s >= 0.23 && s <= 0.68 && v >= 50) {
    return true;
  }

  return false;
}

function rgbToHue(r: number, g: number, b: number): number {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const delta = max - min;

  if (delta === 0) return 0;

  let h = 0;
  if (max === rNorm) {
    h = ((gNorm - bNorm) / delta) % 6;
  } else if (max === gNorm) {
    h = (bNorm - rNorm) / delta + 2;
  } else {
    h = (rNorm - gNorm) / delta + 4;
  }

  h = Math.round(h * 60);
  if (h < 0) h += 360;

  return h;
}

export function extractPPGSignal(frames: CameraFrame[], roi?: ROI): PPGSignal {
  const red: number[] = [];
  const green: number[] = [];
  const blue: number[] = [];
  const timestamps: number[] = [];

  for (const frame of frames) {
    if (!frame.rgbData) continue;

    const actualROI = roi || detectFaceROI(frame.width, frame.height);

    let redSum = 0;
    let greenSum = 0;
    let blueSum = 0;
    let pixelCount = 0;

    for (let y = actualROI.y; y < actualROI.y + actualROI.height; y++) {
      for (let x = actualROI.x; x < actualROI.x + actualROI.width; x++) {
        const idx = (y * frame.width + x) * 4;
        const r = frame.rgbData[idx] ?? 0;
        const g = frame.rgbData[idx + 1] ?? 0;
        const b = frame.rgbData[idx + 2] ?? 0;

        if (isSkinPixel(r, g, b)) {
          redSum += r;
          greenSum += g;
          blueSum += b;
          pixelCount++;
        }
      }
    }

    if (pixelCount > 0) {
      red.push(redSum / pixelCount);
      green.push(greenSum / pixelCount);
      blue.push(blueSum / pixelCount);
      timestamps.push(frame.timestamp);
    }
  }

  return { red, green, blue, timestamps };
}
