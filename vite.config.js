import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron/simple'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
// Browser dev: `bun run dev` (default Vite dev server, no Electron window).
// Electron dev: `bun run electron:dev` (Vite --mode electron).
// Production `vite build` always bundles the Electron main/preload for electron-builder.
export default defineConfig(({ command, mode }) => {
  const useElectron = command === 'build' || mode === 'electron'

  return {
  plugins: [
    react(),
    tailwindcss(),
    ...(useElectron
      ? [
          electron({
            main: {
              entry: 'electron/main.js',
            },
            preload: {
              input: 'electron/preload.js',
            },
          }),
        ]
      : []),
  ],
  assetsInclude: ['**/*.wasm'],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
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
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
  },
  }
})
