# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-04-04

### Added - Multiple File Conversion Feature

#### New Components
- **MultipleConverterForm** - Complete UI for batch file conversion
  - Drag & drop multiple files
  - Real-time progress tracking per file
  - Status indicators (converting, done, error)
  - Overall progress bar
  - Batch download as ZIP
  - Individual file removal
  - Clear all functionality

#### New Hooks
- **useMultipleConverter** - State management for parallel conversions
  - Tracks individual file states
  - Manages overall conversion progress
  - Handles FFmpeg loading
  - Supports cancellation
  - Works with video and image conversions

#### New Utilities
- **batch-download.ts** - Download utilities
  - `downloadAsZip()` - Create and download ZIP archives
  - `downloadFile()` - Download single files
  - Uses JSZip library

#### Documentation
- **IMPLEMENTATION_SUMMARY.md** - Complete implementation guide
- **TESTING_GUIDE.md** - Comprehensive testing instructions
- **QUICK_REFERENCE.md** - Developer quick reference
- **docs/MULTIPLE-CONVERSION.md** - Feature documentation
- **README.md** - Updated project README

### Changed

#### FFmpeg Configuration
- **Upgraded to multi-threaded FFmpeg** (`@ffmpeg/core-mt@0.12.10`)
- Changed CDN from unpkg to jsdelivr
- Changed distribution from `umd` to `esm` (Vite requirement)
- Added `workerURL` parameter for Web Worker support

**Before:**
```typescript
const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
await ffmpeg.load({
  coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
  wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
});
```

**After:**
```typescript
const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.10/dist/esm'
await ffmpeg.load({
  coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
  wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
});
```

#### Conversion Functions
- **video-convert.ts** - Added unique file naming for parallel conversions
- **image-convert.ts** - Added unique file naming for parallel conversions

**Unique ID Generation:**
```typescript
const uniqueId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
const inputName = `input_${uniqueId}.${inputExt}`;
const outputName = `output_${uniqueId}.${outputFormat}`;
```

This prevents file conflicts when multiple conversions run in parallel.

#### UI Improvements
- Added mode toggle (Single file / Multiple files)
- Enhanced progress visualization
- Added per-file status icons
- Improved error handling and display
- Better busy state management

### Dependencies

#### Added
- `jszip` - For creating ZIP archives of converted files

#### Updated
- FFmpeg core package from `@ffmpeg/core` to `@ffmpeg/core-mt`

### Configuration

#### Vite Configuration
CORS headers already configured for SharedArrayBuffer support:
```javascript
server: {
  headers: {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
  },
}
```

### Technical Details

#### Multi-Threading
- Uses Web Workers for parallel processing
- Requires `SharedArrayBuffer` (enabled via CORS headers)
- Significantly improves conversion performance
- Better CPU utilization on multi-core systems

#### Parallel Processing
- Multiple files convert simultaneously
- Each file has independent progress tracking
- Uses `Promise.allSettled()` for error isolation
- Unique file names prevent conflicts

#### State Management
- File states stored in `Map<string, FileConversionState>`
- Efficient updates using React hooks
- Real-time progress updates
- Overall progress calculated as average

### Browser Support

| Browser | Version | Status | Notes |
|---------|---------|--------|-------|
| Chrome  | 92+     | ✅ Full | Recommended |
| Edge    | 92+     | ✅ Full | Recommended |
| Firefox | 95+     | ✅ Full | Good support |
| Safari  | 15.2+   | ⚠️ Limited | SharedArrayBuffer issues |
| Opera   | 78+     | ✅ Full | Chromium-based |

### Performance

#### Improvements
- Parallel file processing
- Multi-threaded FFmpeg execution
- Efficient memory management
- Real-time progress tracking

#### Recommendations
- Convert 5-10 files at a time
- Use modern browsers (Chrome/Edge)
- Ensure 8GB+ RAM for videos
- Close unnecessary tabs

### Security

#### CORS Headers
Required for multi-threading:
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

#### Privacy
- All processing happens in the browser
- No files uploaded to servers
- No data collection
- Complete privacy

### Known Limitations

1. **Memory Usage** - Large files or many simultaneous conversions can consume significant memory
2. **CPU Intensive** - May slow down other browser tabs during conversion
3. **File Size** - Very large files (>500MB) may cause issues
4. **Safari Support** - Limited due to SharedArrayBuffer restrictions

### Migration Guide

#### For Existing Users
No breaking changes - single file conversion works exactly as before.

#### For Developers
If you've customized the conversion logic:
1. Update FFmpeg instance configuration to use multi-threaded version
2. Ensure CORS headers are set in your hosting environment
3. Test `crossOriginIsolated === true` in browser console
4. Update any custom conversion functions to use unique file names

### Testing

Comprehensive testing documentation added:
- Unit test guidelines
- Integration test scenarios
- Performance testing procedures
- Browser compatibility testing
- Production deployment checklist

See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for details.

### Future Roadmap

Planned enhancements:
- [ ] Audio conversion support
- [ ] Conversion presets (quality, size)
- [ ] Queue system for large batches
- [ ] Pause/resume functionality
- [ ] Drag to reorder files
- [ ] Estimated time remaining
- [ ] Conversion history
- [ ] Unit and integration tests
- [ ] E2E tests with Playwright
- [ ] Memory usage monitoring
- [ ] Worker pool management

### Breaking Changes

None - this is a backward-compatible feature addition.

### Deprecations

None

### Bug Fixes

None - this is a new feature release.

### Contributors

- Implementation of multiple file conversion with multi-threading
- Comprehensive documentation
- Testing guidelines
- Performance optimizations

---

## Version History

### [1.0.0] - 2026-04-04
- Initial release with multiple file conversion
- Multi-threaded FFmpeg support
- Batch download functionality
- Comprehensive documentation

---

**Note:** This changelog follows [Keep a Changelog](https://keepachangelog.com/) format and uses [Semantic Versioning](https://semver.org/).
