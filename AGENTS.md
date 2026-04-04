## Learned User Preferences

- Use `bun` to run all commands (e.g. `bun run dev`, `bun add`, `bun run build`).
- Do not open Electron automatically when running the dev server; `bun run dev` should serve to the browser. Electron dev mode uses `bun run electron:dev`.
- Cards and forms should size to their content — avoid large fixed `min-height` values that leave empty space; only use shared height floors to prevent layout shift when toggling modes.
- When toggling between single and multiple converter modes the card outline must not animate/resize; align intrinsic heights structurally instead of with `min-height`.
- Download functionality should respect the user-configured settings (folder handle or prompt mode) rather than always using the browser default.
- When adding a folder-picker, use `showDirectoryPicker()` (File System Access API), not `<input type="file" webkitdirectory>` — the latter shows an "Upload" button and reads file contents.
- Prefer `bun add` for installing packages; always check available package names before installing (e.g. MMKV is React Native-only and does not exist for web/Electron).
- For downloads or other async File System Access API work triggered from buttons, invoke the handler so returned promises run (e.g. `onClick={() => void download()}`), not a sync-only `() => void` path that drops the promise.

## Learned Workspace Facts

- Project: React + Vite + TypeScript app ("Process It") — a browser/Electron media converter powered by FFmpeg.wasm.
- Runtime: Electron support added via `vite-plugin-electron`; Electron plugin only runs during `vite build` or `vite --mode electron`, not during plain `bun run dev`.
- FFmpeg multi-thread (`@ffmpeg/core-mt`) requires `SharedArrayBuffer`, which needs COOP/COEP headers. In Electron this is enabled via `enableBlinkFeatures: 'SharedArrayBuffer'` in `webPreferences` because `onHeadersReceived` does not fire for `file://` requests.
- FFmpeg loads from CDN in the web build; in Electron it loads from bundled local files in `public/ffmpeg/` (copied via `copy-ffmpeg` prebuild script) using a custom `app://` protocol registered in `electron/main.js`.
- Single-thread fallback (`@ffmpeg/core`) is used automatically when `SharedArrayBuffer` is unavailable.
- State management uses Zustand with a slice pattern (`src/store/slices/`) and the `persist` middleware backed by a custom `mmkvStorage` adapter over `localStorage` (MMKV is unavailable in browser/Electron). A `conversionSlice` holds single- and batch-conversion state so switching single/multiple mode does not discard completed outputs until the user clears them.
- `FileSystemDirectoryHandle` cannot be JSON-serialized, so it is excluded from Zustand persistence via the `partialize` option (folder display name may persist; the handle is session-only until the user picks again).
- Electron build targets: Linux AppImage and RPM (RPM on Fedora 42+ may need `libxcrypt-compat`); Windows NSIS and portable (`electron:build:win`, `electron:build:win:portable`). For Windows, `electron-builder`/`app-builder` does not reliably use SVG for `win.icon` — use a committed raster such as `electron/build-resources/icon.png` and regenerate with `bun run icons:win` when `public/favicon.svg` changes.
- The `author` field in `package.json` must be an object with `name` and `email` for `electron-builder` Linux packages.
- `vite-plugin-electron-renderer` is installed but the `renderer: {}` key in `vite.config.js` should be omitted to avoid resolution errors.
- For JPG/PNG/WebP with normal raster inputs, image conversion/compression can use `browser-image-compression` (skipping FFmpeg load when that path applies); FFmpeg.wasm remains for other image formats and non-canvas-friendly inputs (e.g. SVG, HEIC).
