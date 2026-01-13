# Development Guide

## Architecture

```
vitals-suite/
├── apps/
│   ├── desktop/         # Electron + React 19 app
│   ├── ios/             # React Native (coming soon)
│   ├── android/         # React Native (coming soon)
│   └── backend/         # Node.js + Express API (coming soon)
└── packages/
    ├── shared/          # Signal processing & types
    └── orbbec/          # Orbbec SDK bindings (stub)
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+

### Installation

```bash
npm install
```

### Development

```bash
# Start desktop app in development mode
npm run dev:desktop

# Build all packages
npm run build:desktop

# Run tests
npm test

# Type checking
npm run typecheck

# Lint code
npm run lint

# Format code
npm run format
```

## Desktop App (Phase 1 MVP)

### Features Implemented

✅ Electron 28 + React 19 + Vite setup  
✅ Main/renderer/preload process architecture  
✅ Camera preview with device selection  
✅ PPG signal extraction from RGB frames  
✅ Heart rate detection (FFT-based)  
✅ HRV analysis (SDNN, RMSSD, pNN50)  
✅ Signal quality assessment  
✅ Measurement persistence (JSON file storage)  
✅ Dark theme UI  
✅ Settings persistence (Electron Store)  

### Features In Progress

🔨 Orbbec Femto Mega SDK integration (native C++ addon)  
🔨 Depth-based breathing rate detection  
🔨 SQLite encrypted database  
🔨 Advanced filtering (Butterworth)  
🔨 Calibration assistant  

### Signal Processing Pipeline

1. **Camera Capture**: RGB frames @ 15-30 fps
2. **PPG Extraction**: Green channel averaged over facial ROI
3. **Preprocessing**: Detrending, bandpass filter (0.5-4 Hz)
4. **HR Detection**: DFT → frequency domain → peak detection (40-200 BPM)
5. **HRV Analysis**: Peak-to-peak intervals → SDNN, RMSSD, pNN50
6. **Quality Scoring**: SNR-based confidence metric

## Packages

### @vitals/shared

Shared TypeScript utilities:

- **Signal Processing**: PPG extraction, filtering, FFT, peak detection
- **Vital Signs**: Heart rate, HRV, breathing rate detection
- **Encryption**: AES-256-GCM with PBKDF2 key derivation
- **Types**: Common interfaces for all platforms

### @vitals/orbbec

Orbbec Femto Mega SDK bindings:

- Currently: Stub adapter for development without hardware
- Future: Native C++ addon using node-gyp and N-API

## Testing

```bash
# Run all tests
npm test

# Run tests for shared package
npm run test --workspace=@vitals/shared
```

## Packaging

```bash
# Build for current platform
npm run package:desktop

# Build installers for distribution
npm run dist --workspace=@vitals/desktop
```

Outputs:
- **macOS**: DMG installer
- **Windows**: NSIS installer
- **Linux**: AppImage

## Next Steps

1. **Native Orbbec Integration**: C++ addon with OpenNI SDK
2. **SQLite Database**: Replace JSON with encrypted SQLite
3. **Improved Signal Processing**: Butterworth filters, ICA
4. **Calibration Guide**: Interactive distance/lighting setup
5. **Export Features**: CSV, PDF reports
6. **Auto-updater**: Electron updater integration

## Troubleshooting

### Camera permission denied

Ensure the app has camera permissions. On macOS, check System Preferences → Security & Privacy → Camera.

### Electron dev mode not starting

Try removing `node_modules` and `dist` directories, then reinstall:

```bash
rm -rf node_modules dist apps/*/node_modules apps/*/dist packages/*/node_modules packages/*/dist
npm install
```

## Code Style

- **TypeScript strict mode** enabled
- **ESLint** with recommended rules
- **Prettier** for formatting
- **No explicit type annotations** where inference works
- **Functional style** preferred over classes (where appropriate)

## Contributing

1. Create a feature branch from `main`
2. Make changes following code style
3. Run `npm run typecheck` and `npm test`
4. Commit with descriptive messages
5. Create pull request

## License

UNLICENSED - Proprietary
