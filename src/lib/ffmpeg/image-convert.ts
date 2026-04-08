import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import type { ConversionProgress, ConversionResult } from './types';
import { type CompressLevel, getImageCompressArgs } from '@/lib/conversion/compress';
import {
  canUseBrowserImagePipeline,
  convertImageInBrowser,
} from '@/lib/image/browser-image-convert';
import {
  convertImageWithNativeFfmpeg,
  isNativeFfmpegAvailable,
} from '@/lib/ffmpeg/native-ffmpeg';

const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
  avif: 'image/avif',
};

export { canUseBrowserImagePipeline, supportsBrowserImageOutput } from '@/lib/image/browser-image-convert';

/**
 * Converts an image with FFmpeg. Caller must ensure FFmpeg is loaded.
 */
async function convertImageWithFFmpeg(
  ffmpeg: FFmpeg,
  file: File,
  outputFormat: string,
  compressLevel: CompressLevel = 'none',
): Promise<ConversionResult> {
  const inputExt = file.name.split('.').pop() ?? 'bin';
  const uniqueId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const inputName = `input_${uniqueId}.${inputExt}`;
  const outputName = `output_${uniqueId}.${outputFormat}`;

  const compressArgs = getImageCompressArgs(compressLevel, outputFormat);

  await ffmpeg.writeFile(inputName, await fetchFile(file));
  await ffmpeg.exec(['-i', inputName, ...compressArgs, outputName]);

  const data = (await ffmpeg.readFile(outputName)) as Uint8Array;

  await ffmpeg.deleteFile(inputName);
  await ffmpeg.deleteFile(outputName);

  const baseName = file.name.replace(/\.[^.]+$/, '');
  const fmtKey = outputFormat.toLowerCase();

  return {
    data,
    filename: `${baseName}.${fmtKey === 'jpeg' ? 'jpg' : outputFormat}`,
    mimeType: MIME_TYPES[fmtKey] ?? 'application/octet-stream',
  };
}

/**
 * Converts an image. In Electron, uses ffmpeg-static in the main process (no WASM).
 * In the browser: browser-image-compression for JPG/PNG/WebP when canvas-friendly;
 * otherwise FFmpeg.wasm (caller must load FFmpeg first when needed).
 */
export async function convertImage(
  ffmpeg: FFmpeg,
  file: File,
  outputFormat: string,
  compressLevel: CompressLevel = 'none',
  onProgress?: (progress: ConversionProgress) => void,
): Promise<ConversionResult> {
  if (isNativeFfmpegAvailable()) {
    return convertImageWithNativeFfmpeg(file, outputFormat, onProgress, compressLevel);
  }
  if (canUseBrowserImagePipeline(file, outputFormat)) {
    return convertImageInBrowser(file, outputFormat, compressLevel, onProgress);
  }
  return convertImageWithFFmpeg(ffmpeg, file, outputFormat, compressLevel);
}
