import { app, BrowserWindow, session, protocol, net, ipcMain } from 'electron'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const require = createRequire(import.meta.url)

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * `ffmpeg-static` resolves to a path next to its package.json. In a packaged app that
 * lives under `app.asar`, the binary is not a real file on disk — `spawn` fails with
 * ENOTDIR. `asarUnpack` mirrors those files under `app.asar.unpacked`; use that path.
 * @returns {string | null}
 */
function getFfmpegExecutablePath() {
  const exported = require('ffmpeg-static')
  if (typeof exported !== 'string' || !exported) return null
  const insideAsar =
    exported.includes('app.asar') && !exported.includes('app.asar.unpacked')
  if (!insideAsar) return exported
  const unpacked = exported.replace(/app\.asar([/\\])/, 'app.asar.unpacked$1')
  if (existsSync(unpacked)) return unpacked
  throw new Error(
    `FFmpeg binary must live outside the asar archive. Expected file at:\n${unpacked}\n` +
      'Add ffmpeg-static to electron-builder `asarUnpack` (see package.json).',
  )
}

const APP_ROOT = path.join(__dirname, '..')
const RENDERER_DIST = path.join(APP_ROOT, 'dist')

process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? path.join(APP_ROOT, 'public')
  : RENDERER_DIST

// Must be called before app is ready.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      corsEnabled: true,
      // Marks this scheme as requiring cross-origin isolation,
      // which makes SharedArrayBuffer available without COOP/COEP header gymnastics.
      allowServiceWorkers: true,
      bypassCSP: false,
    },
  },
])

let win

/** Vite’s Electron build emits `preload.mjs`; keep `.js` fallback for other setups. */
function resolvePreloadScript() {
  for (const name of ['preload.mjs', 'preload.js']) {
    const full = path.join(__dirname, name)
    if (existsSync(full)) return full
  }
  console.error(
    '[process-it] No preload script found beside main.js; window.electronAPI will be missing.',
  )
  return path.join(__dirname, 'preload.mjs')
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: resolvePreloadScript(),
      contextIsolation: true,
      nodeIntegration: false,
      // Enable SharedArrayBuffer unconditionally — safe because this is a local
      // packaged app with no remote content.
      enableBlinkFeatures: 'SharedArrayBuffer',
    },
  })

  // Register the app:// protocol handler after the session is available.
  session.defaultSession.protocol.handle('app', async (request) => {
    const url = new URL(request.url)
    let pathname = url.pathname
    if (pathname === '/' || pathname === '') pathname = '/index.html'
    const filePath = path.join(RENDERER_DIST, pathname)
    const fileResponse = await net.fetch(pathToFileURL(filePath).toString())

    const headers = new Headers(fileResponse.headers)
    headers.set('Cross-Origin-Opener-Policy', 'same-origin')
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
    return new Response(fileResponse.body, {
      status: fileResponse.status,
      headers,
    })
  })

  // Patch headers for the dev server too.
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Cross-Origin-Opener-Policy': ['same-origin'],
        'Cross-Origin-Embedder-Policy': ['require-corp'],
      },
    })
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    win.loadURL('app://dist/index.html')
  }
}

/**
 * @param {string} line
 * @returns {number | null}
 */
function parseDurationSeconds(line) {
  const m = line.match(/Duration:\s*(\d+):(\d+):(\d+\.?\d*)/)
  if (!m) return null
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + parseFloat(m[3])
}

/**
 * @param {string} line
 * @returns {number | null}
 */
function parseTimeSeconds(line) {
  const m = line.match(/time=(\d+):(\d+):(\d+\.?\d*)/)
  if (!m) return null
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + parseFloat(m[3])
}

ipcMain.handle('ffmpeg:convert', async (event, payload) => {
  const {
    requestId,
    inputPath: userInputPath,
    inputBytes,
    inputExt,
    outputFormat,
    extraArgs,
  } = payload

  const ffmpegPath = getFfmpegExecutablePath()
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static binary path is not available')
  }

  const id = randomBytes(8).toString('hex')
  const workDir = path.join(tmpdir(), `process-it-ff-${id}`)
  await mkdir(workDir, { recursive: true })

  let inFile = userInputPath
  const outFile = path.join(workDir, `out.${outputFormat}`)

  try {
    if (!inFile) {
      if (!inputBytes || !(inputBytes instanceof Uint8Array)) {
        throw new Error('Native convert requires inputPath or inputBytes')
      }
      inFile = path.join(workDir, `in.${inputExt}`)
      await writeFile(inFile, Buffer.from(inputBytes.buffer, inputBytes.byteOffset, inputBytes.byteLength))
    }

    const args = ['-nostdin', '-y', '-i', inFile, ...(extraArgs ?? []), outFile]

    await new Promise((resolve, reject) => {
      const proc = spawn(ffmpegPath, args, {
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe'],
      })

      let durationSec = /** @type {number | null} */ (null)
      let lineBuf = ''
      let stderrTail = ''

      proc.stderr?.setEncoding('utf8')
      proc.stderr?.on('data', (chunk) => {
        // FFmpeg refreshes the progress line with \r, not \n — without this, we only
        // see full lines at exit and the renderer progress bar never updates.
        const text = String(chunk).replace(/\r/g, '\n')
        stderrTail = (stderrTail + text).slice(-8000)
        lineBuf += text
        const lines = lineBuf.split('\n')
        lineBuf = lines.pop() ?? ''

        for (const line of lines) {
          if (durationSec === null) {
            const d = parseDurationSeconds(line)
            if (d !== null && !Number.isNaN(d)) durationSec = d
          }
          const t = parseTimeSeconds(line)
          if (t !== null && !Number.isNaN(t)) {
            const ratio =
              durationSec !== null && durationSec > 0 ? Math.min(1, t / durationSec) : -1
            event.sender.send('ffmpeg:progress', {
              requestId,
              ratio,
              time: t,
            })
          }
        }
      })

      proc.on('error', reject)
      proc.on('close', (code) => {
        if (code === 0) resolve(undefined)
        else reject(new Error(stderrTail.trim() || `ffmpeg exited with code ${code}`))
      })
    })

    const buf = await readFile(outFile)
    return { data: buf }
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {})
  }
})

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})
