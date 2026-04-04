import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import type { ConversionProgress, ConversionResult } from './types';
import { type CompressLevel, getVideoCompressArgs, getAudioCompressArgs } from '@/lib/conversion/compress';

const MIME_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  avi: 'video/x-msvideo',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  gif: 'image/gif',
};

const AUDIO_ONLY_FORMATS = new Set(['mp3', 'aac', 'ogg', 'flac', 'wav', 'opus', 'm4a']);

/**
 * Converts a video (or audio) File to the specified output format using FFmpeg.
 * The caller is responsible for ensuring FFmpeg is already loaded.
 *
 * @param onProgress - called with ratio (0–1) and encoded time as FFmpeg reports progress.
 */
export async function convertVideo(
  ffmpeg: FFmpeg,
  file: File,
  outputFormat: string,
  onProgress?: (progress: ConversionProgress) => void,
  compressLevel: CompressLevel = 'none',
): Promise<ConversionResult> {
  const inputExt = file.name.split('.').pop() ?? 'bin';
  const uniqueId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const inputName = `input_${uniqueId}.${inputExt}`;
  const outputName = `output_${uniqueId}.${outputFormat}`;

  const isAudioOnly = AUDIO_ONLY_FORMATS.has(outputFormat.toLowerCase());
  const compressArgs = isAudioOnly
    ? getAudioCompressArgs(compressLevel)
    : getVideoCompressArgs(compressLevel);

  const progressHandler = onProgress
    ? ({ progress, time }: { progress: number; time: number }) => {
        onProgress({ ratio: progress, time: time / 1_000_000 });
      }
    : null;

  if (progressHandler) {
    ffmpeg.on('progress', progressHandler);
  }

  await ffmpeg.writeFile(inputName, await fetchFile(file));
  await ffmpeg.exec(['-i', inputName, ...compressArgs, outputName]);

  const data = (await ffmpeg.readFile(outputName)) as Uint8Array;

  await ffmpeg.deleteFile(inputName);
  await ffmpeg.deleteFile(outputName);

  if (progressHandler) {
    ffmpeg.off('progress', progressHandler);
  }

  const baseName = file.name.replace(/\.[^.]+$/, '');

  return {
    data,
    filename: `${baseName}.${outputFormat}`,
    mimeType: MIME_TYPES[outputFormat] ?? 'application/octet-stream',
  };
}
