# Process It - Browser & Desktop Media Converter

A privacy-focused media converter that runs in the browser or as an Electron desktop app. Conversions use **FFmpeg.wasm** (`@ffmpeg/ffmpeg`) with automatic **multi-threaded** (`@ffmpeg/core-mt`) or **single-thread** (`@ffmpeg/core`) loading depending on `SharedArrayBuffer` availability. Simple image jobs to JPG, PNG, or WebP can use a fast **in-browser** path via **browser-image-compression** (no FFmpeg load).

## Features

- **Audio conversion** — MP3, WAV, AAC, FLAC, OGG (FFmpeg; same pipeline as video in the UI)
- **Video conversion** — MP4, WebM, AVI, MOV, MKV, GIF
- **Image conversion** — JPG, PNG, WebP, GIF, BMP, TIFF, AVIF (browser pipeline when input/output allow; otherwise FFmpeg)
- **Single & multiple file modes** — Batch processing with per-file progress and ZIP download
- **Multi-threaded FFmpeg** — When `SharedArrayBuffer` is available; falls back to single-thread core automatically
- **Settings** — Download folder (File System Access API where supported), default vs “Save As…” on each download
- **Privacy first** — Processing stays on the client; no server upload
- **Desktop builds** — Electron packaging for Linux (AppImage, RPM) and Windows (NSIS, portable)
- **Modern UI** — Responsive layout, collapsible sidebar, dark mode

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) or Node.js 18+
- A modern Chromium-based browser or Firefox for the web app (see [Browser support](#browser-support))

### Installation

```bash
git clone https://github.com/rodrigovellido/process-it.git
cd process-it

bun install

# Web development (Vite only)
bun run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Verify multi-threading (web)

In the browser console:

```javascript
console.log('crossOriginIsolated:', crossOriginIsolated);
```

`true` means the dev server’s COOP/COEP headers are active and the multi-thread FFmpeg core can be used. If `SharedArrayBuffer` is unavailable, the app loads the single-thread core instead.

### Desktop (Electron) development

```bash
bun run electron:dev
```

Electron serves FFmpeg cores from the packaged app (`app://`); `SharedArrayBuffer` is enabled for the multi-thread build. Production desktop builds copy cores into the bundle via `bun run copy-ffmpeg` (included in `electron:build*` scripts).

## Usage

### Single file

1. Choose **Audio**, **Image**, or **Video** in the sidebar
2. Select **Single file**
3. Upload a file (drag-and-drop or file picker)
4. Pick the output format (and compression options where shown)
5. **Convert**, then download

### Multiple files

1. Same sidebar category
2. **Multiple files** → add files → **Convert all** → download individually or as a ZIP

### Settings

Open **Settings** in the sidebar to choose a default downloads folder and whether each save should prompt (“Save As…”). Directory picking uses the File System Access API in supporting browsers and may require re-selection after a full page reload.

## Project structure

```
process-it/
├── electron/                 # Electron main & preload (desktop)
├── public/
│   ├── ffmpeg/               # MT core artifacts (copied by copy-ffmpeg for Electron)
│   └── ffmpeg-st/            # Single-thread core (Electron fallback)
├── src/
│   ├── components/
│   │   ├── converter-form/
│   │   ├── multiple-converter-form/
│   │   ├── settings-view/
│   │   ├── converter-sidebar.tsx
│   │   └── converter-main.tsx
│   ├── hooks/
│   │   ├── use-ffmpeg.ts
│   │   ├── use-video-converter.ts
│   │   ├── use-image-converter.ts
│   │   ├── use-multiple-converter.ts
│   │   └── use-file-download.ts
│   ├── lib/
│   │   ├── ffmpeg/           # loadFFmpeg, video/image convert, types
│   │   ├── image/            # browser-image-compression pipeline
│   │   ├── conversion/       # compression helpers
│   │   └── utils/
│   ├── store/                # Zustand (conversion + settings state)
│   ├── main.jsx
│   └── App.jsx
├── docs/
│   ├── MULTIPLE-CONVERSION.md
│   ├── IMPLEMENTATION_SUMMARY.md
│   ├── TESTING_GUIDE.md
│   ├── QUICK_REFERENCE.md
│   └── AGENTS.md
└── vite.config.js            # Vite + optional Electron plugin, COOP/COEP for dev/preview
```

## Technology stack

- **React 19** — UI
- **TypeScript** — Types where used
- **Vite 8** — Dev server and build
- **@ffmpeg/ffmpeg** / **@ffmpeg/util** — WASM FFmpeg control and helpers
- **@ffmpeg/core-mt** / **@ffmpeg/core** — Multi-thread and single-thread WASM cores
- **browser-image-compression** — Fast JPG/PNG/WebP path when FFmpeg is not required
- **Tailwind CSS 4** + **shadcn/ui** — Styling and components
- **Zustand** — Client state (conversions, settings)
- **JSZip** — Batch ZIP downloads
- **Electron** + **electron-builder** — Desktop distributions (optional)

## FFmpeg loading & multi-threading

- **Browser:** Cores are fetched from jsDelivr by default. If `SharedArrayBuffer` is available, `@ffmpeg/core-mt` is used (with `workerURL`). Otherwise `@ffmpeg/core` is used without workers.
- **Electron:** Multi-thread files are loaded from `app://dist/ffmpeg`; if SAB were unavailable, the app would use `app://dist/ffmpeg-st` (files populated by `copy-ffmpeg`).

### Required headers (web only)

Vite `server` and `preview` set:

```javascript
{
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}
```

Your production host must send the same headers if you want multi-threading in the browser. Electron does not rely on these for SAB.

## Documentation

- [Multiple conversion](./docs/MULTIPLE-CONVERSION.md)
- [Implementation summary](./docs/IMPLEMENTATION_SUMMARY.md)
- [Testing guide](./docs/TESTING_GUIDE.md)
- [Quick reference](./docs/QUICK_REFERENCE.md)

## Browser support

| Browser | Version | Notes |
|--------|---------|--------|
| Chrome  | 92+     | Full; recommended for web |
| Edge    | 92+     | Full |
| Firefox | 95+     | Full |
| Safari  | 15.2+   | May use single-thread fallback or lack some APIs |
| Opera   | 78+     | Chromium-based |

## Performance

- Parallel batch conversions with progress per file
- Multi-thread FFmpeg when the environment allows
- Lighter image conversions when the browser pipeline applies (no WASM load)
- No backend required

**Tips:** Batch 5–10 files at a time for heavy video work; prefer modern Chromium for web; allow enough RAM for large videos.

## Development

### Scripts

```bash
bun run dev                 # Vite dev server (web)
bun run build               # Production Vite build (`dist/` for static hosting; Electron main/preload bundled via vite.config)
bun run preview             # Preview build (COOP/COEP enabled)
bun run lint                # ESLint

bun run copy-ffmpeg         # Copy MT + ST cores into public/ (for Electron bundles)
bun run electron:dev        # Dev with Electron window
bun run electron:build      # Full desktop build (default platform)
bun run electron:build:linux
bun run electron:build:win
bun run electron:build:win:portable
```

### Adding features

1. Extend `src/lib/ffmpeg/` or `src/lib/image/` for conversion logic
2. Wire hooks in `src/hooks/` and state in `src/store/` if needed
3. Update UI components and docs under `docs/` when behavior changes

## Deployment (web)

```bash
bun run build
```

Serve `dist/` with COOP/COEP headers (examples for Netlify and Vercel are unchanged from typical FFmpeg.wasm setups):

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

### FFmpeg not loading

- Confirm COOP/COEP on the host (web) or use the Electron app
- Check the in-app FFmpeg log area and the browser console
- Hard refresh (Ctrl+Shift+R) after config changes

### Slow conversions

- Reduce batch size or file resolution
- Prefer multi-thread path (`crossOriginIsolated === true` in web)

### Memory

- Convert fewer large files at once; restart the tab or app if needed

More detail: [Testing guide](./docs/TESTING_GUIDE.md).

## Contributing

1. Fork the repository  
2. Create a feature branch  
3. Make changes and update relevant `docs/` when behavior changes  
4. Open a pull request  

## Future enhancements

- [ ] More conversion presets (quality, size)
- [ ] Queue system for very large batches
- [ ] Pause/resume conversions
- [ ] Drag to reorder files in batch mode
- [ ] Estimated time remaining
- [ ] Conversion history
- [ ] Automated unit, integration, and E2E tests

## License

MIT — see `package.json` / repository metadata.

## Acknowledgments

- [FFmpeg.wasm](https://ffmpegwasm.netlify.app/)
- [browser-image-compression](https://github.com/Donaldcwl/browser-image-compression)
- [shadcn/ui](https://ui.shadcn.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite](https://vitejs.dev/)
- [Electron](https://www.electronjs.org/)

## Support

- GitHub issues for bugs and feature requests  
- Documentation in [`docs/`](./docs/)  

---

Built with React, FFmpeg.wasm, and modern web tooling.
