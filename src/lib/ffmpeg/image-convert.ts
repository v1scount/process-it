import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import type { ConversionResult } from './types';
import { type CompressLevel, getImageCompressArgs } from '@/lib/conversion/compress';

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

/**
 * Converts an image File to the specified output format using FFmpeg.
 * The caller is responsible for ensuring FFmpeg is already loaded.
 */
export async function convertImage(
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

  return {
    data,
    filename: `${baseName}.${outputFormat}`,
    mimeType: MIME_TYPES[outputFormat] ?? 'application/octet-stream',
  };
}
