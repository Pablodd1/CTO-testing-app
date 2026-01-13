# Vitals Suite - Multi-Platform Vital Signs Detection

Comprehensive medical-grade telemedicine suite with vital signs detection (HR, HRV, Breathing Rate) across desktop and mobile platforms.

## Features

- **Desktop App**: Orbbec Femto Mega 3D ToF camera + external USB/webcam support
- **iOS App**: LiDAR sensor + camera-based detection
- **Android App**: Camera-based vital signs detection
- **HIPAA-Compliant Backend**: Patient data aggregation and doctor dashboard
- **Cross-Device Sync**: Unified cloud sync across all platforms

## Architecture

This is a monorepo containing:

- `apps/desktop` - Electron + React 19 + Vite desktop application
- `apps/ios` - React Native iOS application (coming soon)
- `apps/android` - React Native Android application (coming soon)
- `apps/backend` - Node.js + Express HIPAA-compliant API (coming soon)
- `packages/shared` - Shared TypeScript utilities and signal processing algorithms
- `packages/orbbec` - Orbbec Femto Mega SDK native bindings

## Tech Stack

### Desktop
- **Electron 28+** with preload scripts
- **React 19** + Vite
- **TypeScript** (strict mode)
- **Orbbec OpenNI SDK** (C++ native bindings)
- **TensorFlow.js** for on-device inference
- **SQLite** with AES-256 encryption

### Signal Processing
- Custom PPG (Photoplethysmography) extraction
- FFT-based heart rate detection
- HRV analysis (SDNN, RMSSD, pNN50, LF/HF)
- Depth-based breathing rate detection

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+
- (For Orbbec support) Orbbec OpenNI SDK installed

### Installation

```bash
# Install dependencies
npm install

# Start desktop app in development mode
npm run dev:desktop

# Build desktop app
npm run build:desktop

# Package desktop app for distribution
npm run package:desktop
```

## Development

```bash
# Run tests
npm test

# Type checking
npm run typecheck

# Linting
npm run lint

# Format code
npm run format
```

## Accuracy Targets

**With Orbbec Femto Mega:**
- **HR**: 9-10/10 (±2-3 BPM)
- **HRV**: 8-9/10 (SDNN ±10-15%)
- **Breathing Rate**: 9-10/10 (±0.5-1 breath/min)

## Regulatory Notice

This is a wellness/research tool, **NOT FDA-approved**. Results are informational only and should not be used for medical diagnosis or treatment decisions.

## License

UNLICENSED - Proprietary
