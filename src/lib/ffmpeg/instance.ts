import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';

/**
 * Module-level singleton — one FFmpeg worker process per page lifetime.
 * Callers must call loadFFmpeg() before invoking exec/readFile/writeFile.
 */
let instance: FFmpeg | null = null;

export function getFFmpegInstance(): FFmpeg {
  if (!instance) {
    instance = new FFmpeg();
  }
  return instance;
}

/**
 * Loads the ffmpeg-core WASM from the unpkg CDN using blob URLs
 * so the browser satisfies CORP requirements introduced by COEP.
 * Safe to call multiple times — returns immediately if already loaded.
 */
export async function loadFFmpeg(
  ffmpeg: FFmpeg,
  onLog?: (message: string) => void,
): Promise<void> {
  if (ffmpeg.loaded) return;

  if (onLog) {
    ffmpeg.on('log', ({ message }) => onLog(message));
  }

  // const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

  // Multi-thread
const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.10/dist/esm'



await ffmpeg.load({
  coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
  wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'), // NEW
});
}
