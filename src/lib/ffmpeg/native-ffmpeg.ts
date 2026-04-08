import type { ConversionProgress, ConversionResult } from './types';
import type { CompressLevel } from '@/lib/conversion/compress';
import {
  getVideoCompressArgs,
  getAudioCompressArgs,
  getImageCompressArgs,
} from '@/lib/conversion/compress';

const VIDEO_MIME_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  avi: 'video/x-msvideo',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  gif: 'image/gif',
};

const IMAGE_MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
  avif: 'image/avif',
};

const AUDIO_ONLY_FORMATS = new Set(['mp3', 'aac', 'ogg', 'flac', 'wav', 'opus', 'm4a']);

function getElectronFilePath(file: File): string | undefined {
  const p = (file as File & { path?: string }).path;
  return typeof p === 'string' && p.length > 0 ? p : undefined;
}

/** True in Electron when the main process can run ffmpeg-static (video, audio, or image). */
export function isNativeFfmpegAvailable(): boolean {
  return typeof window !== 'undefined' && !!window.electronAPI?.convertVideoWithFfmpeg;
}

export function isNativeFfmpegVideoAvailable(): boolean {
  return isNativeFfmpegAvailable();
}

function toUint8Array(data: unknown): Uint8Array {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (
    data &&
    typeof data === 'object' &&
    'buffer' in data &&
    (data as { buffer: ArrayBufferLike }).buffer instanceof ArrayBuffer
  ) {
    return new Uint8Array((data as { buffer: ArrayBuffer }).buffer);
  }
  throw new Error('Unexpected binary payload from native FFmpeg');
}

/**
 * Converts video/audio using the packaged ffmpeg-static binary (Electron main process).
 * Faster than FFmpeg.wasm; no WASM load.
 */
export async function convertVideoWithNativeFfmpeg(
  file: File,
  outputFormat: string,
  onProgress?: (progress: ConversionProgress) => void,
  compressLevel: CompressLevel = 'none',
): Promise<ConversionResult> {
  const api = window.electronAPI;
  if (!api?.convertVideoWithFfmpeg || !api.onFfmpegProgress) {
    throw new Error('Native FFmpeg is not available');
  }

  const inputExt = file.name.split('.').pop() ?? 'bin';
  const isAudioOnly = AUDIO_ONLY_FORMATS.has(outputFormat.toLowerCase());
  const extraArgs = isAudioOnly
    ? getAudioCompressArgs(compressLevel)
    : getVideoCompressArgs(compressLevel);

  const requestId = crypto.randomUUID();
  const inputPath = getElectronFilePath(file);

  const unsubscribe = api.onFfmpegProgress((data) => {
    if (data.requestId !== requestId) return;
    onProgress?.({
      ratio: data.ratio,
      time: data.time,
    });
  });

  try {
    const raw = await api.convertVideoWithFfmpeg({
      requestId,
      inputPath,
      inputBytes: inputPath ? undefined : new Uint8Array(await file.arrayBuffer()),
      inputExt,
      outputFormat,
      extraArgs,
    });
    const data = toUint8Array(raw.data);
    const baseName = file.name.replace(/\.[^.]+$/, '');

    return {
      data,
      filename: `${baseName}.${outputFormat}`,
      mimeType: VIDEO_MIME_TYPES[outputFormat] ?? 'application/octet-stream',
    };
  } finally {
    unsubscribe();
  }
}

/**
 * Converts/compresses an image using ffmpeg-static in the Electron main process.
 */
export async function convertImageWithNativeFfmpeg(
  file: File,
  outputFormat: string,
  onProgress?: (progress: ConversionProgress) => void,
  compressLevel: CompressLevel = 'none',
): Promise<ConversionResult> {
  const api = window.electronAPI;
  if (!api?.convertVideoWithFfmpeg || !api.onFfmpegProgress) {
    throw new Error('Native FFmpeg is not available');
  }

  const inputExt = file.name.split('.').pop() ?? 'bin';
  const fmtKey = outputFormat.toLowerCase();
  const outExt = fmtKey === 'jpeg' ? 'jpg' : fmtKey;
  const extraArgs = getImageCompressArgs(compressLevel, outputFormat);

  const requestId = crypto.randomUUID();
  const inputPath = getElectronFilePath(file);

  const unsubscribe = api.onFfmpegProgress((data) => {
    if (data.requestId !== requestId) return;
    onProgress?.({
      ratio: data.ratio,
      time: data.time,
    });
  });

  try {
    const raw = await api.convertVideoWithFfmpeg({
      requestId,
      inputPath,
      inputBytes: inputPath ? undefined : new Uint8Array(await file.arrayBuffer()),
      inputExt,
      outputFormat: outExt,
      extraArgs,
    });
    const data = toUint8Array(raw.data);
    const baseName = file.name.replace(/\.[^.]+$/, '');

    return {
      data,
      filename: `${baseName}.${outExt}`,
      mimeType: IMAGE_MIME_TYPES[fmtKey] ?? 'application/octet-stream',
    };
  } finally {
    unsubscribe();
  }
}
