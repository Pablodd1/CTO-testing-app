# Multi-Platform Vital Signs Detection App Suite (Scaffold)

This repository is a **monorepo scaffold** for a multi-platform vital signs detection suite:

- **Desktop**: Electron + React + Vite (`apps/desktop`)
- **Backend**: Node.js + Express + PostgreSQL (`apps/backend`)
- **Shared packages**:
  - `packages/shared`: shared DTOs + validation schemas
  - `packages/signal-processing`: portable DSP primitives (filters + basic HR/HRV/breathing estimators)

## Development

### Prerequisites
- Node.js 20+

### Workspace commands
- `npm test`
- `npm run typecheck`

## Notes
- This scaffold does **not** yet include real Orbbec SDK bindings, LiDAR pipelines, or production HIPAA controls.
- All clinical/medical claims must be validated independently. This is a wellness/research tool scaffold.
