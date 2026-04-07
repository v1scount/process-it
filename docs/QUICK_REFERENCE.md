# Quick Reference - Multiple File Conversion

## Key Files

| File | Purpose |
|------|---------|
| `src/components/multiple-converter-form/multiple-converter-form.tsx` | Main UI component |
| `src/hooks/use-multiple-converter.ts` | Conversion state management |
| `src/lib/ffmpeg/instance.ts` | FFmpeg multi-thread setup |
| `src/lib/ffmpeg/video-convert.ts` | Video conversion logic |
| `src/lib/ffmpeg/image-convert.ts` | Image conversion logic |
| `src/lib/utils/batch-download.ts` | ZIP download utility |
| `vite.config.js` | CORS headers configuration |

## Quick Commands

```bash
# Install dependencies
bun install

# Start dev server (with CORS headers)
bun run dev

# Build for production
bun run build

# Preview production build
bun run preview

# Check if jszip is installed
bun list | grep jszip

# Add jszip (if needed)
bun add jszip
```

## Verify Multi-Threading

```javascript
// In browser console
console.log('crossOriginIsolated:', crossOriginIsolated); // Should be true
```

## FFmpeg Configuration

```typescript
// Multi-threaded version
const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.10/dist/esm'

await ffmpeg.load({
  coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
  wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
});
```

## CORS Headers (Required)

```javascript
{
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp'
}
```

## Hook Usage

```typescript
import { useMultipleConverter } from '@/hooks/use-multiple-converter';
import { useFFmpeg } from '@/hooks/use-ffmpeg';

const { ffmpeg, load } = useFFmpeg();
const { 
  convertAll,      // (files: File[], format: string) => Promise<void>
  fileStates,      // Map<string, FileConversionState>
  overallStatus,   // 'idle' | 'loading-ffmpeg' | 'converting' | 'done' | 'error'
  overallProgress, // number (0-1)
  reset,           // () => void
  cancelAll        // () => void
} = useMultipleConverter(ffmpeg, load, 'video');

// Start conversion
await convertAll(files, 'mp4');

// Download results
const results = Array.from(fileStates.values())
  .filter(s => s.result !== null)
  .map(s => s.result!);
  
await downloadAsZip(results, 'converted.zip');
```

## File State Structure

```typescript
interface FileConversionState {
  file: File;
  status: 'idle' | 'loading-ffmpeg' | 'converting' | 'done' | 'error';
  progress: { ratio: number; time?: number };
  result: { data: Uint8Array; filename: string; mimeType: string } | null;
  error: string | null;
}
```

## Unique File Naming

```typescript
// Prevents conflicts in parallel conversions
const uniqueId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
const inputName = `input_${uniqueId}.${ext}`;
const outputName = `output_${uniqueId}.${format}`;
```

## Supported Formats

### Video
- MP4, WebM, AVI, MOV, MKV, GIF

### Image
- JPG, PNG, WebP, GIF, BMP, TIFF, AVIF

### Audio (Future)
- MP3, WAV, AAC, FLAC, OGG

## Common Patterns

### Add Progress Tracking
```typescript
const result = await convertVideo(ffmpeg, file, format, (progress) => {
  console.log(`Progress: ${progress.ratio * 100}%`);
});
```

### Handle Errors
```typescript
try {
  await convertAll(files, format);
} catch (err) {
  console.error('Conversion failed:', err);
}
```

### Download Single File
```typescript
import { downloadFile } from '@/lib/utils/batch-download';
downloadFile(result);
```

### Download Multiple Files
```typescript
import { downloadAsZip } from '@/lib/utils/batch-download';
await downloadAsZip(results, 'converted-files.zip');
```

## Performance Tips

✅ **Do:**
- Convert 5-10 files at a time
- Use modern browsers (Chrome, Edge, Firefox)
- Close unnecessary tabs
- Monitor memory usage
- Test with small files first

❌ **Don't:**
- Convert 50+ files simultaneously
- Use files larger than 500MB
- Run in Safari without testing
- Forget to clean up file states

## Troubleshooting

| Issue | Solution |
|-------|----------|
| FFmpeg not loading | Check CORS headers, restart server |
| Slow conversions | Reduce file count, close tabs |
| Memory issues | Convert fewer files, restart browser |
| ZIP not downloading | Check pop-up blocker, try individual downloads |
| `crossOriginIsolated` is false | Verify CORS headers, hard refresh |

## Browser Support

| Browser | Min Version | Status |
|---------|-------------|--------|
| Chrome  | 92+         | ✅ Full |
| Edge    | 92+         | ✅ Full |
| Firefox | 95+         | ✅ Full |
| Safari  | 15.2+       | ⚠️ Limited |
| Opera   | 78+         | ✅ Full |

## API Reference

### useMultipleConverter

```typescript
function useMultipleConverter(
  ffmpeg: FFmpeg,
  load: () => Promise<void>,
  type: 'audio' | 'image' | 'video' = 'video'
): UseMultipleConverterReturn
```

### convertVideo

```typescript
async function convertVideo(
  ffmpeg: FFmpeg,
  file: File,
  outputFormat: string,
  onProgress?: (progress: ConversionProgress) => void
): Promise<ConversionResult>
```

### convertImage

```typescript
async function convertImage(
  ffmpeg: FFmpeg,
  file: File,
  outputFormat: string
): Promise<ConversionResult>
```

### downloadAsZip

```typescript
async function downloadAsZip(
  results: ConversionResult[],
  zipFilename?: string
): Promise<void>
```

### downloadFile

```typescript
function downloadFile(
  result: ConversionResult
): void
```

## Environment Variables

None required - all configuration is in code.

## CDN URLs

```
FFmpeg Core (Multi-thread):
https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.10/dist/esm/

Files loaded:
- ffmpeg-core.js
- ffmpeg-core.wasm
- ffmpeg-core.worker.js
```

## Testing Checklist

- [ ] `crossOriginIsolated === true`
- [ ] Single file conversion works
- [ ] Multiple file conversion works
- [ ] Progress tracking accurate
- [ ] Error handling works
- [ ] Download single file works
- [ ] Download ZIP works
- [ ] No memory leaks
- [ ] No console errors
- [ ] UI remains responsive

## Production Deployment

1. Verify CORS headers on production server
2. Test FFmpeg CDN accessibility
3. Test in target browsers
4. Monitor error rates
5. Set up analytics

## Resources

- [FFmpeg.wasm Docs](https://ffmpegwasm.netlify.app/)
- [Multi-thread Guide](https://ffmpegwasm.netlify.app/docs/getting-started/usage#transcode-webm-to-mp4-video-multi-thread)
- [SharedArrayBuffer MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer)
- [Implementation Docs](./IMPLEMENTATION_SUMMARY.md)
- [Testing Guide](./TESTING_GUIDE.md)
- [Feature Docs](./docs/MULTIPLE-CONVERSION.md)

## Quick Debug

```javascript
// Check FFmpeg status
console.log('FFmpeg loaded:', ffmpeg.loaded);

// Check file states
console.log('File states:', Array.from(fileStates.entries()));

// Check overall progress
console.log('Overall progress:', overallProgress);

// Check browser support
console.log('crossOriginIsolated:', crossOriginIsolated);
console.log('SharedArrayBuffer:', typeof SharedArrayBuffer !== 'undefined');
```

## License

Check project LICENSE file.

---

**Last Updated:** 2026-04-04
**Version:** 1.0.0
