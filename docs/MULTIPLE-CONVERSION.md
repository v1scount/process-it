# Multiple File Conversion with Multi-Threading

This document explains the implementation of the multiple file conversion feature using multi-threaded FFmpeg.wasm.

## Overview

The multiple file converter allows users to convert multiple audio, image, or video files simultaneously using FFmpeg.wasm's multi-threaded capabilities. Files are processed in parallel for optimal performance.

## Architecture

### Components

#### 1. **MultipleConverterForm** (`src/components/multiple-converter-form/multiple-converter-form.tsx`)
The main UI component that handles:
- File selection (drag & drop or click to upload)
- Output format selection
- Conversion progress display per file
- Overall progress tracking
- Batch download as ZIP

#### 2. **useMultipleConverter Hook** (`src/hooks/use-multiple-converter.ts`)
Custom React hook that manages:
- Parallel file conversions
- Individual file state tracking (idle, converting, done, error)
- Progress monitoring for each file
- Overall conversion status and progress
- Cancellation support

#### 3. **Conversion Functions**
- `convertVideo()` - Handles video conversions with progress tracking
- `convertImage()` - Handles image conversions (fast, no progress tracking needed)

Both functions use unique file names to prevent conflicts during parallel conversions.

#### 4. **Batch Download Utility** (`src/lib/utils/batch-download.ts`)
Provides functions to:
- Download multiple files as a single ZIP archive
- Download individual files

## Multi-Threading Setup

### FFmpeg Configuration

The application uses the multi-threaded version of FFmpeg.wasm (`@ffmpeg/core-mt`) configured in `src/lib/ffmpeg/instance.ts`:

```typescript
const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.10/dist/esm'

await ffmpeg.load({
  coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
  wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
});
```

### Security Requirements

Multi-threaded FFmpeg requires `SharedArrayBuffer`, which needs specific HTTP headers:

**Vite Configuration** (`vite.config.js`):
```javascript
export default defineConfig({
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
});
```

### Verification

To verify multi-threading is working, open the browser console and run:
```javascript
console.log('crossOriginIsolated:', crossOriginIsolated);
```
It should return `true`.

## How It Works

### 1. File Selection
Users can add multiple files by:
- Clicking the upload area
- Dragging and dropping files
- Adding more files after initial selection

Files are deduplicated based on name, size, and last modified timestamp.

### 2. Parallel Conversion
When "Convert all" is clicked:

1. **FFmpeg Loading**: The FFmpeg engine is loaded once (singleton pattern)
2. **Parallel Processing**: All files are converted simultaneously using `Promise.allSettled()`
3. **Unique File Names**: Each conversion uses unique temporary file names to prevent conflicts:
   ```typescript
   const uniqueId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
   const inputName = `input_${uniqueId}.${inputExt}`;
   const outputName = `output_${uniqueId}.${outputFormat}`;
   ```
4. **Progress Tracking**: Each file's progress is tracked independently
5. **State Management**: File states are stored in a Map for efficient updates

### 3. Progress Display
The UI shows:
- Overall progress bar (average of all file progress)
- Individual file status icons:
  - 🔄 Loader (converting)
  - ✅ Check (done)
  - ⚠️ Alert (error)
- Progress percentage for each converting file
- Summary: "X done · Y failed"

### 4. Download
After conversion:
- **Single file**: Direct download
- **Multiple files**: ZIP archive download using JSZip

## File State Management

Each file has its own state:

```typescript
interface FileConversionState {
  file: File;
  status: ConversionStatus; // 'idle' | 'loading-ffmpeg' | 'converting' | 'done' | 'error'
  progress: ConversionProgress; // { ratio: number, time?: number }
  result: ConversionResult | null; // { data, filename, mimeType }
  error: string | null;
}
```

States are stored in a `Map<string, FileConversionState>` keyed by:
```typescript
`${file.name}-${file.size}-${file.lastModified}`
```

## Performance Considerations

### Advantages
- **Parallel Processing**: Multiple files convert simultaneously
- **Multi-Threading**: FFmpeg uses Web Workers for better CPU utilization
- **No Server Required**: All processing happens in the browser
- **Memory Efficient**: Files are cleaned up after conversion

### Limitations
- **Browser Memory**: Large files or many simultaneous conversions can consume significant memory
- **CPU Intensive**: May slow down other browser tabs
- **File Size**: Very large files (>500MB) may cause issues

### Best Practices
1. Convert files in batches of 5-10 for optimal performance
2. Close unnecessary browser tabs during conversion
3. Use modern browsers (Chrome, Edge, Firefox) for best performance
4. Ensure sufficient RAM (8GB+ recommended for video conversions)

## Error Handling

Errors are handled at multiple levels:

1. **FFmpeg Loading**: If FFmpeg fails to load, all files are marked as error
2. **Individual Conversions**: Each file conversion is wrapped in try-catch
3. **Progress Tracking**: Errors don't stop other conversions
4. **User Feedback**: Clear error messages displayed per file

## Dependencies

- `@ffmpeg/ffmpeg` - FFmpeg.wasm core library
- `@ffmpeg/util` - Utility functions (fetchFile, toBlobURL)
- `@ffmpeg/core-mt` - Multi-threaded FFmpeg core
- `jszip` - ZIP file generation for batch downloads

## Future Enhancements

Potential improvements:
- [ ] Queue system for very large batches
- [ ] Pause/resume individual conversions
- [ ] Conversion presets (quality, size optimization)
- [ ] Audio conversion support (currently video/image only)
- [ ] Drag to reorder files
- [ ] Estimated time remaining
- [ ] Memory usage monitoring
- [ ] Worker pool management for better resource control

## Troubleshooting

### "FFmpeg is not loaded" Error
- Ensure CORS headers are set correctly
- Check that `crossOriginIsolated` is `true`
- Verify network connection (FFmpeg loads from CDN)

### Slow Conversions
- Reduce number of simultaneous conversions
- Close other browser tabs
- Check CPU usage in Task Manager
- Try smaller files first

### Memory Issues
- Convert fewer files at once
- Close and reopen the browser
- Clear browser cache
- Increase available RAM

### ZIP Download Not Working
- Check browser's download settings
- Ensure pop-ups are not blocked
- Try downloading files individually

## References

- [FFmpeg.wasm Documentation](https://ffmpegwasm.netlify.app/)
- [Multi-threaded Usage Guide](https://ffmpegwasm.netlify.app/docs/getting-started/usage#transcode-webm-to-mp4-video-multi-thread)
- [SharedArrayBuffer Requirements](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer#security_requirements)
