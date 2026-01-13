# @vitals/orbbec

Native bindings for Orbbec Femto Mega SDK.

## Status

Currently implements a stub adapter. Full native C++ addon integration pending:

- [ ] Orbbec OpenNI SDK integration
- [ ] Native C++ Node.js addon with N-API
- [ ] Depth stream capture (1280×960 @ 30/60 Hz)
- [ ] RGB stream capture synchronized with depth
- [ ] Device enumeration and management
- [ ] Error handling and recovery

## Future Implementation

Will use `node-gyp` and `nan` (Native Abstractions for Node.js) to create C++ bindings to Orbbec SDK.

## Development

For now, the stub adapter simulates device presence for development without hardware.
