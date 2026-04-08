import { useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { convertVideo } from '@/lib/ffmpeg/video-convert';
import { isNativeFfmpegVideoAvailable } from '@/lib/ffmpeg/native-ffmpeg';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';
import { useAppStore } from '@/store';

export interface UseVideoConverterReturn {
  convert: (file: File, outputFormat: string, compressLevel?: CompressLevel) => Promise<void>;
  result: ConversionResult | null;
  status: ConversionStatus;
  progress: ConversionProgress;
  error: string | null;
  reset: () => void;
}

/**
 * Manages the state for a single video conversion, including progress tracking.
 * Receives an already-loaded FFmpeg instance from the parent.
 */
export function useVideoConverter(
  ffmpeg: FFmpeg,
  load: () => Promise<void>,
): UseVideoConverterReturn {
  const result = useAppStore((s) => s.singleVideo.result);
  const status = useAppStore((s) => s.singleVideo.status);
  const progress = useAppStore((s) => s.singleVideo.progress);
  const error = useAppStore((s) => s.singleVideo.error);
  const patchSingle = useAppStore((s) => s.patchSingle);
  const resetSingle = useAppStore((s) => s.resetSingle);

  const convert = useCallback(
    async (file: File, outputFormat: string, compressLevel: CompressLevel = 'none') => {
      const useNative = isNativeFfmpegVideoAvailable();

      patchSingle('video', {
        result: null,
        error: null,
        progress: { ratio: 0 },
        status: useNative ? 'converting' : 'loading-ffmpeg',
      });

      if (!useNative) {
        try {
          await load();
        } catch {
          patchSingle('video', { error: 'Failed to load FFmpeg', status: 'error' });
          return;
        }

        patchSingle('video', { status: 'converting' });
      }

      try {
        const converted = await convertVideo(ffmpeg, file, outputFormat, (p) => {
          patchSingle('video', { progress: p });
        }, compressLevel);
        patchSingle('video', { result: converted, status: 'done', progress: { ratio: 1 } });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        console.error(err);
        patchSingle('video', { error: message, status: 'error', progress: { ratio: 0 } });
      }
    },
    [ffmpeg, load, patchSingle],
  );

  const reset = useCallback(() => {
    resetSingle('video');
  }, [resetSingle]);

  return { convert, result, status, progress, error, reset };
}
