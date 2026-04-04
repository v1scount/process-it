import { useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { canUseBrowserImagePipeline, convertImage } from '@/lib/ffmpeg/image-convert';
import type { ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';
import { useAppStore } from '@/store';

export interface UseImageConverterReturn {
  convert: (file: File, outputFormat: string, compressLevel?: CompressLevel) => Promise<void>;
  result: ConversionResult | null;
  status: ConversionStatus;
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
  const error = useAppStore((s) => s.singleImage.error);
  const patchSingle = useAppStore((s) => s.patchSingle);
  const resetSingle = useAppStore((s) => s.resetSingle);

  const convert = useCallback(
    async (file: File, outputFormat: string, compressLevel: CompressLevel = 'none') => {
      const skipFfmpeg = canUseBrowserImagePipeline(file, outputFormat);
      patchSingle('image', {
        result: null,
        error: null,
        status: skipFfmpeg ? 'converting' : 'loading-ffmpeg',
      });

      if (!skipFfmpeg) {
        try {
          await load();
        } catch {
          patchSingle('image', { error: 'Failed to load FFmpeg', status: 'error' });
          return;
        }
        patchSingle('image', { status: 'converting' });
      }

      try {
        const converted = await convertImage(ffmpeg, file, outputFormat, compressLevel);
        patchSingle('image', { result: converted, status: 'done' });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        patchSingle('image', { error: message, status: 'error' });
      }
    },
    [ffmpeg, load, patchSingle],
  );

  const reset = useCallback(() => {
    resetSingle('image');
  }, [resetSingle]);

  return { convert, result, status, error, reset };
}
