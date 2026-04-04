# Testing Guide - Multiple File Conversion

## Quick Start

### 1. Start the Development Server

```bash
bun run dev
```

The server should start with the required CORS headers for multi-threading.

### 2. Verify Multi-Threading Support

1. Open the application in your browser (usually `http://localhost:5173`)
2. Open the browser's Developer Console (F12)
3. Run this command:
   ```javascript
   console.log('crossOriginIsolated:', crossOriginIsolated);
   ```
4. **Expected Result:** Should print `true`
   - ✅ If `true`: Multi-threading is enabled
   - ❌ If `false`: Check CORS headers in `vite.config.js`

### 3. Test Single File Conversion

1. Click on "Image" or "Video" in the sidebar
2. Ensure "Single file" mode is selected
3. Upload a file (drag & drop or click)
4. Select an output format
5. Click "Convert"
6. Wait for conversion to complete
7. Click "Download" to save the file

**Expected Behavior:**
- Progress bar shows conversion progress (videos only)
- "Loading FFmpeg engine…" appears first time
- Subsequent conversions skip FFmpeg loading
- Download button appears when done

### 4. Test Multiple File Conversion

1. Click "Multiple files" toggle at the top
2. Upload multiple files:
   - Drag & drop several files at once, OR
   - Click to upload, then add more files
3. Select an output format (applies to all files)
4. Click "Convert all X files"
5. Watch the progress:
   - Overall progress bar at the bottom
   - Individual file progress in the list
   - Status icons change (🔄 → ✅ or ⚠️)
6. Click "Download all files as ZIP" when done

**Expected Behavior:**
- All files convert in parallel
- Each file shows its own progress
- Summary shows "X done · Y failed"
- Single file: direct download
- Multiple files: ZIP download

## Test Scenarios

### Scenario 1: Small Images (Fast Conversion)
**Files:** 5-10 small images (< 1MB each)
**Format:** PNG to WebP
**Expected:** Very fast, almost instant conversion

### Scenario 2: Medium Videos (Parallel Processing)
**Files:** 3-5 short videos (10-50MB each)
**Format:** MP4 to WebM
**Expected:** 
- Parallel conversion visible
- Progress bars update smoothly
- Completes in reasonable time

### Scenario 3: Mixed File Sizes
**Files:** Mix of small and large files
**Expected:**
- Small files complete first
- Large files continue converting
- Overall progress reflects average

### Scenario 4: Error Handling
**Test:** Upload an invalid/corrupted file
**Expected:**
- File shows error icon (⚠️)
- Error message displayed
- Other files continue converting
- Can still download successful conversions

### Scenario 5: Cancel/Clear
**Test:** Start conversion, then click "Clear all"
**Expected:**
- Conversions stop
- Files list clears
- Can start fresh

## Performance Testing

### Memory Usage
1. Open Task Manager / Activity Monitor
2. Note browser memory usage
3. Convert 10 large video files
4. Monitor memory during conversion
5. Check memory after completion

**Expected:**
- Memory increases during conversion
- Memory releases after completion
- No memory leaks on repeated conversions

### CPU Usage
1. Monitor CPU usage during conversion
2. Multiple files should use more CPU (parallel processing)
3. CPU should drop after completion

**Expected:**
- Higher CPU usage during conversion
- Multi-core utilization visible
- Returns to normal after completion

## Browser Compatibility

Test in multiple browsers:

### Chrome/Edge (Recommended)
- ✅ Full support expected
- Best performance

### Firefox
- ✅ Full support expected
- Good performance

### Safari
- ⚠️ May have issues with SharedArrayBuffer
- Test carefully

## Common Issues & Solutions

### Issue: "FFmpeg is not loaded" Error

**Cause:** CORS headers not set correctly

**Solution:**
1. Check `vite.config.js` has CORS headers
2. Restart dev server
3. Hard refresh browser (Ctrl+Shift+R)
4. Verify `crossOriginIsolated === true`

### Issue: Slow Conversions

**Cause:** Too many files or large files

**Solution:**
1. Reduce number of files (try 5 at a time)
2. Close other browser tabs
3. Use smaller test files
4. Check CPU usage

### Issue: ZIP Download Not Working

**Cause:** Browser blocking downloads or jszip not installed

**Solution:**
1. Check browser's download settings
2. Allow pop-ups for the site
3. Verify jszip is installed: `bun list | grep jszip`
4. Try downloading files individually

### Issue: Memory Issues

**Cause:** Too many large files

**Solution:**
1. Convert fewer files at once
2. Close and reopen browser
3. Clear browser cache
4. Use smaller files for testing

## Debug Mode

To see detailed FFmpeg logs:

1. Open Developer Console
2. FFmpeg logs appear automatically during conversion
3. Look for errors or warnings
4. Check network tab for CDN loading issues

## Test Files

### Recommended Test Files

**Images:**
- Small: 100-500KB PNG/JPG
- Medium: 1-5MB PNG/JPG
- Large: 10-20MB TIFF/BMP

**Videos:**
- Small: 5-10MB, 10-30 seconds
- Medium: 50-100MB, 1-2 minutes
- Large: 200-500MB, 5-10 minutes

### Where to Get Test Files

- **Images:** Use your own photos or download from [Unsplash](https://unsplash.com)
- **Videos:** Use your own videos or download from [Pexels](https://www.pexels.com/videos/)
- **Sample Videos:** [Big Buck Bunny](http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4)

## Automated Testing (Future)

Consider adding:
- Unit tests for hooks
- Integration tests for conversion flow
- E2E tests with Playwright/Cypress
- Performance benchmarks

## Reporting Issues

When reporting issues, include:
1. Browser name and version
2. File types and sizes being converted
3. Console errors (if any)
4. `crossOriginIsolated` value
5. Steps to reproduce
6. Expected vs actual behavior

## Success Criteria

✅ All test scenarios pass
✅ No console errors
✅ `crossOriginIsolated === true`
✅ Parallel conversions work
✅ Progress tracking accurate
✅ Downloads work (single and ZIP)
✅ Error handling works
✅ UI remains responsive
✅ Memory usage acceptable
✅ No memory leaks

## Next Steps After Testing

1. Fix any issues found
2. Optimize performance if needed
3. Add more file format support
4. Consider adding conversion presets
5. Implement queue system for large batches
6. Add unit/integration tests
7. Deploy to production

## Production Deployment

Before deploying:

1. **Verify CORS Headers:** Ensure production server has same headers
2. **Test CDN Access:** Verify FFmpeg CDN is accessible
3. **Browser Testing:** Test in all target browsers
4. **Performance:** Test with production build (`bun run build && bun run preview`)
5. **Error Tracking:** Set up error monitoring (Sentry, etc.)
6. **Analytics:** Track conversion success rates

### Production CORS Headers

Ensure your production hosting platform has these headers:

**Netlify** (`netlify.toml`):
```toml
[[headers]]
  for = "/*"
  [headers.values]
    Cross-Origin-Opener-Policy = "same-origin"
    Cross-Origin-Embedder-Policy = "require-corp"
```

**Vercel** (`vercel.json`):
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Cross-Origin-Embedder-Policy", "value": "require-corp" }
      ]
    }
  ]
}
```

## Conclusion

Follow this guide to thoroughly test the multiple file conversion feature. Report any issues found and iterate until all success criteria are met.

Happy testing! 🚀
