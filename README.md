# Process It - Browser-Based Media Converter

A powerful, privacy-focused media conversion tool that runs entirely in your browser using FFmpeg.wasm with multi-threading support.

## Features

- 🎬 **Video Conversion** - Convert between MP4, WebM, AVI, MOV, MKV, GIF
- 🖼️ **Image Conversion** - Convert between JPG, PNG, WebP, GIF, BMP, TIFF, AVIF
- 🔄 **Single & Multiple File Modes** - Convert one file or batch process multiple files
- ⚡ **Multi-Threaded Processing** - Utilizes Web Workers for faster conversions
- 📊 **Real-Time Progress** - Track conversion progress for each file
- 🔒 **Privacy First** - All processing happens in your browser, no uploads
- 📦 **Batch Download** - Download multiple converted files as a ZIP archive
- 🎨 **Modern UI** - Clean, responsive interface with dark mode support

## Quick Start

### Prerequisites

- Node.js 18+ or Bun
- Modern browser (Chrome 92+, Firefox 95+, Edge 92+)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd process-it

# Install dependencies
bun install
# or
npm install

# Start development server
bun run dev
# or
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Verify Multi-Threading

Open the browser console and run:
```javascript
console.log('crossOriginIsolated:', crossOriginIsolated);
```
Should return `true` for multi-threading to work.

## Usage

### Single File Conversion

1. Select media type (Image/Video) from the sidebar
2. Choose "Single file" mode
3. Upload a file (drag & drop or click)
4. Select output format
5. Click "Convert"
6. Download the converted file

### Multiple File Conversion

1. Select media type (Image/Video) from the sidebar
2. Choose "Multiple files" mode
3. Upload multiple files (drag & drop or click)
4. Select output format (applies to all files)
5. Click "Convert all X files"
6. Watch real-time progress for each file
7. Download all files as a ZIP archive

## Project Structure

```
process-it/
├── src/
│   ├── components/
│   │   ├── converter-form/           # Single file converter UI
│   │   ├── multiple-converter-form/  # Multiple file converter UI
│   │   ├── converter-sidebar.tsx     # Navigation sidebar
│   │   └── converter-main.tsx        # Main layout component
│   ├── hooks/
│   │   ├── use-ffmpeg.ts            # FFmpeg instance management
│   │   ├── use-video-converter.ts   # Single video conversion
│   │   ├── use-image-converter.ts   # Single image conversion
│   │   └── use-multiple-converter.ts # Multiple file conversion
│   ├── lib/
│   │   ├── ffmpeg/
│   │   │   ├── instance.ts          # FFmpeg multi-thread setup
│   │   │   ├── video-convert.ts     # Video conversion logic
│   │   │   ├── image-convert.ts     # Image conversion logic
│   │   │   └── types.ts             # TypeScript types
│   │   └── utils/
│   │       └── batch-download.ts    # ZIP download utility
│   └── main.tsx                     # Application entry point
├── docs/
│   └── MULTIPLE-CONVERSION.md       # Detailed feature documentation
├── IMPLEMENTATION_SUMMARY.md        # Implementation details
├── TESTING_GUIDE.md                 # Testing instructions
├── QUICK_REFERENCE.md               # Developer quick reference
└── vite.config.js                   # Vite configuration (CORS headers)
```

## Technology Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **FFmpeg.wasm** - Media processing engine
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **JSZip** - ZIP file generation
- **Bun** - Package manager and runtime

## Multi-Threading

This project uses the multi-threaded version of FFmpeg.wasm for better performance:

- **Package:** `@ffmpeg/core-mt@0.12.10`
- **Distribution:** ESM (required for Vite)
- **Worker Support:** Enabled via `workerURL`
- **CORS Headers:** Required for `SharedArrayBuffer`

### CORS Configuration

The following headers are configured in `vite.config.js`:

```javascript
{
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp'
}
```

These headers are **required** for multi-threading to work.

## Documentation

- **[Implementation Summary](./IMPLEMENTATION_SUMMARY.md)** - Detailed implementation guide
- **[Multiple Conversion Guide](./docs/MULTIPLE-CONVERSION.md)** - Feature documentation
- **[Testing Guide](./TESTING_GUIDE.md)** - How to test the application
- **[Quick Reference](./QUICK_REFERENCE.md)** - Developer quick reference

## Browser Support

| Browser | Version | Support | Notes |
|---------|---------|---------|-------|
| Chrome  | 92+     | ✅ Full | Recommended |
| Edge    | 92+     | ✅ Full | Recommended |
| Firefox | 95+     | ✅ Full | Good support |
| Safari  | 15.2+   | ⚠️ Limited | SharedArrayBuffer issues |
| Opera   | 78+     | ✅ Full | Based on Chromium |

## Performance

- **Parallel Processing:** Multiple files convert simultaneously
- **Multi-Threading:** Better CPU utilization via Web Workers
- **Memory Efficient:** Files cleaned up after conversion
- **No Server Required:** All processing in the browser

### Recommendations

- Convert 5-10 files at a time for optimal performance
- Use modern browsers (Chrome/Edge) for best results
- Ensure 8GB+ RAM for video conversions
- Close unnecessary tabs during conversion

## Development

### Available Scripts

```bash
# Development server
bun run dev

# Build for production
bun run build

# Preview production build
bun run preview

# Lint code
bun run lint
```

### Adding New Features

1. Create new conversion functions in `src/lib/ffmpeg/`
2. Add corresponding hooks in `src/hooks/`
3. Update UI components as needed
4. Add tests (when test suite is implemented)
5. Update documentation

## Deployment

### Production Build

```bash
bun run build
```

### Hosting Requirements

Your hosting platform must support the required CORS headers:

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

## Troubleshooting

### FFmpeg Not Loading

- Verify CORS headers are set
- Check `crossOriginIsolated === true` in console
- Restart dev server
- Hard refresh browser (Ctrl+Shift+R)

### Slow Conversions

- Reduce number of files
- Close other browser tabs
- Use smaller test files
- Check CPU usage

### Memory Issues

- Convert fewer files at once
- Close and reopen browser
- Clear browser cache

See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for more troubleshooting tips.

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests (when available)
5. Update documentation
6. Submit a pull request

## Future Enhancements

- [ ] Audio conversion support
- [ ] Conversion presets (quality, size)
- [ ] Queue system for large batches
- [ ] Pause/resume conversions
- [ ] Drag to reorder files
- [ ] Estimated time remaining
- [ ] Conversion history
- [ ] Unit and integration tests
- [ ] E2E tests with Playwright

## License

[Add your license here]

## Acknowledgments

- [FFmpeg.wasm](https://ffmpegwasm.netlify.app/) - Browser-based FFmpeg
- [shadcn/ui](https://ui.shadcn.com/) - UI components
- [Tailwind CSS](https://tailwindcss.com/) - Styling framework
- [Vite](https://vitejs.dev/) - Build tool

## Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check the documentation in `/docs`
- Review the [Testing Guide](./TESTING_GUIDE.md)

---

**Built with ❤️ using React, FFmpeg.wasm, and modern web technologies**
