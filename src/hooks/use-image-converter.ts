import { useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { canUseBrowserImagePipeline, convertImage } from '@/lib/ffmpeg/image-convert';
import { isNativeFfmpegAvailable } from '@/lib/ffmpeg/native-ffmpeg';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';
import { useAppStore } from '@/store';

export interface UseImageConverterReturn {
  convert: (file: File, outputFormat: string, compressLevel?: CompressLevel) => Promise<void>;
  result: ConversionResult | null;
  status: ConversionStatus;
  progress: ConversionProgress;
  error: string | null;
  reset: () => void;
}

/**
 * Manages the state for a single image conversion.
 * Receives an already-loaded FFmpeg instance from the parent.
 */
export function useImageConverter(
  ffmpeg: FFmpeg,
  load: () => Promise<void>,
): UseImageConverterReturn {
  const result = useAppStore((s) => s.singleImage.result);
  const status = useAppStore((s) => s.singleImage.status);
  const progress = useAppStore((s) => s.singleImage.progress);
  const error = useAppStore((s) => s.singleImage.error);
  const patchSingle = useAppStore((s) => s.patchSingle);
  const resetSingle = useAppStore((s) => s.resetSingle);

  const convert = useCallback(
    async (file: File, outputFormat: string, compressLevel: CompressLevel = 'none') => {
      const useNative = isNativeFfmpegAvailable();
      const skipFfmpeg = !useNative && canUseBrowserImagePipeline(file, outputFormat);
      patchSingle('image', {
        result: null,
        error: null,
        progress: { ratio: 0 },
        status: skipFfmpeg || useNative ? 'converting' : 'loading-ffmpeg',
      });

      if (!skipFfmpeg && !useNative) {
        try {
          await load();
        } catch {
          patchSingle('image', { error: 'Failed to load FFmpeg', status: 'error' });
          return;
        }
        patchSingle('image', { status: 'converting' });
      }

      try {
        const converted = await convertImage(ffmpeg, file, outputFormat, compressLevel, (p) => {
          patchSingle('image', { progress: p });
        });
        patchSingle('image', { result: converted, status: 'done', progress: { ratio: 1 } });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        patchSingle('image', { error: message, status: 'error', progress: { ratio: 0 } });
      }
    },
    [ffmpeg, load, patchSingle],
  );

  const reset = useCallback(() => {
    resetSingle('image');
  }, [resetSingle]);

  return { convert, result, status, progress, error, reset };
}
