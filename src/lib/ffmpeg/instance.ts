import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';

let instance: FFmpeg | null = null;

export function getFFmpegInstance(): FFmpeg {
  if (!instance) {
    instance = new FFmpeg();
  }
  return instance;
}

export async function loadFFmpeg(
  ffmpeg: FFmpeg,
  onLog?: (message: string) => void,
): Promise<void> {
  if (ffmpeg.loaded) return;

  const log = (msg: string) => {
    console.log('[FFmpeg]', msg);
    onLog?.(msg);
  };

  ffmpeg.on('log', ({ message }) => onLog?.(message));

  const isElectron = typeof window !== 'undefined' && (window as any).electronAPI?.isElectron;
  const hasSAB = typeof SharedArrayBuffer !== 'undefined';

  log(`Environment: ${isElectron ? 'Electron' : 'Web'}`);
  log(`SharedArrayBuffer available: ${hasSAB}`);
  log(`Using: ${hasSAB ? 'multi-thread core' : 'single-thread core (SAB unavailable)'}`);

  if (isElectron) {
    // Multi-thread core is bundled locally and served via the app:// protocol.
    // Single-thread core falls back to CDN (it's not bundled since it's only a fallback).
    if (hasSAB) {
      const baseURL = 'app://dist/ffmpeg';
      log(`Loading multi-thread core from: ${baseURL}`);

      log('Fetching ffmpeg-core.js…');
      const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
      log('ffmpeg-core.js OK');

      log('Fetching ffmpeg-core.wasm…');
      const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
      log('ffmpeg-core.wasm OK');

      log('Fetching ffmpeg-core.worker.js…');
      const workerURL = await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript');
      log('ffmpeg-core.worker.js OK');

      log('Calling ffmpeg.load()…');
      try {
        await ffmpeg.load({ coreURL, wasmURL, workerURL });
      } catch (err) {
        const msg = err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err);
        log(`ffmpeg.load() FAILED: ${msg}`);
        throw err;
      }
    } else {
      // SAB not available — fall back to single-thread core served from local bundle.
      // The single-thread files must also be copied to public/ffmpeg-st/ at build time.
      const baseURL = 'app://dist/ffmpeg-st';
      log(`Loading single-thread core from: ${baseURL}`);

      log('Fetching ffmpeg-core.js…');
      const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
      log('ffmpeg-core.js OK');

      log('Fetching ffmpeg-core.wasm…');
      const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
      log('ffmpeg-core.wasm OK');

      log('Calling ffmpeg.load() (single-thread)…');
      try {
        await ffmpeg.load({ coreURL, wasmURL });
      } catch (err) {
        const msg = err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err);
        log(`ffmpeg.load() FAILED: ${msg}`);
        throw err;
      }
    }
  } else {
    const mtBaseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.10/dist/esm';
    const stBaseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
    const baseURL = hasSAB ? mtBaseURL : stBaseURL;
    log(`Loading from CDN: ${baseURL}`);

    log('Fetching ffmpeg-core.js…');
    const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
    log('ffmpeg-core.js OK');

    log('Fetching ffmpeg-core.wasm…');
    const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
    log('ffmpeg-core.wasm OK');

    const loadOpts: Parameters<FFmpeg['load']>[0] = { coreURL, wasmURL };

    if (hasSAB) {
      log('Fetching ffmpeg-core.worker.js…');
      loadOpts.workerURL = await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript');
      log('ffmpeg-core.worker.js OK');
    }

    log('Calling ffmpeg.load()…');
    try {
      await ffmpeg.load(loadOpts);
    } catch (err) {
      const msg = err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err);
      log(`ffmpeg.load() FAILED: ${msg}`);
      throw err;
    }
  }

  log('ffmpeg.load() complete');
}
