import { useCallback, useMemo } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { convertVideo } from '@/lib/ffmpeg/video-convert';
import { isNativeFfmpegAvailable } from '@/lib/ffmpeg/native-ffmpeg';
import { canUseBrowserImagePipeline, convertImage } from '@/lib/ffmpeg/image-convert';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import { useAppStore } from '@/store';
import { batchFileKey, type BatchMediaKind } from '@/store/slices/conversionSlice';

export interface FileConversionState {
  file: File;
  status: ConversionStatus;
  progress: ConversionProgress;
  result: ConversionResult | null;
  error: string | null;
}

export interface UseMultipleConverterReturn {
  convertAll: () => Promise<void>;
  fileStates: Map<string, FileConversionState>;
  overallStatus: ConversionStatus;
  overallProgress: number;
  reset: () => void;
  cancelAll: () => void;
}

function batchStoreKey(type: BatchMediaKind): 'batchAudio' | 'batchImage' | 'batchVideo' {
  if (type === 'image') return 'batchImage';
  if (type === 'audio') return 'batchAudio';
  return 'batchVideo';
}

/**
 * Manages parallel conversion of multiple files using multi-threaded FFmpeg.
 * Each file is converted independently with its own progress tracking.
 */
export function useMultipleConverter(
  ffmpeg: FFmpeg,
  load: () => Promise<void>,
  type: BatchMediaKind = 'video',
): UseMultipleConverterReturn {
  const bKey = batchStoreKey(type);
  const entries = useAppStore((s) => s[bKey].entries);
  const overallStatus = useAppStore((s) => s[bKey].overallStatus);

  const setBatchCancelRequested = useAppStore((s) => s.setBatchCancelRequested);
  const setBatchOverallStatus = useAppStore((s) => s.setBatchOverallStatus);
  const setBatchEntries = useAppStore((s) => s.setBatchEntries);
  const updateBatchEntry = useAppStore((s) => s.updateBatchEntry);
  const resetBatchConverter = useAppStore((s) => s.resetBatchConverter);

  const fileStates = useMemo(
    () => new Map<string, FileConversionState>(Object.entries(entries)),
    [entries],
  );

  const overallProgress =
    Array.from(fileStates.values()).reduce(
      (sum, state) => sum + (state.progress.ratio >= 0 ? state.progress.ratio : 0),
      0,
    ) / Math.max(fileStates.size, 1);

  const convertAll = useCallback(async () => {
    const snap = useAppStore.getState();
    const { files, outputFormat, compressLevel } = snap[bKey];

    if (files.length === 0 || !outputFormat) return;

    setBatchCancelRequested(type, false);

    const useNative = isNativeFfmpegAvailable();
    const skipFfmpegLoad =
      (useNative && (type === 'image' || type === 'video' || type === 'audio')) ||
      (type === 'image' && files.every((f) => canUseBrowserImagePipeline(f, outputFormat)));

    setBatchOverallStatus(type, skipFfmpegLoad ? 'converting' : 'loading-ffmpeg');

    const initialEntries: Record<string, FileConversionState> = {};
    for (const file of files) {
      const key = batchFileKey(file);
      initialEntries[key] = {
        file,
        status: 'idle',
        progress: { ratio: 0 },
        result: null,
        error: null,
      };
    }
    setBatchEntries(type, initialEntries);

    if (!skipFfmpegLoad) {
      try {
        await load();
      } catch {
        setBatchOverallStatus(type, 'error');
        for (const file of files) {
          const key = batchFileKey(file);
          updateBatchEntry(type, key, {
            status: 'error',
            error: 'Failed to load FFmpeg',
          });
        }
        return;
      }
    }

    setBatchOverallStatus(type, 'converting');

    const conversions = files.map(async (file) => {
      const key = batchFileKey(file);

      if (useAppStore.getState()[bKey].cancelRequested) {
        updateBatchEntry(type, key, { status: 'error', error: 'Cancelled' });
        return;
      }

      updateBatchEntry(type, key, { status: 'converting' });

      try {
        let result: ConversionResult;

        if (type === 'image') {
          result = await convertImage(ffmpeg, file, outputFormat, compressLevel, (progress) => {
            if (!useAppStore.getState()[bKey].cancelRequested) {
              updateBatchEntry(type, key, { progress });
            }
          });
          updateBatchEntry(type, key, { progress: { ratio: 1 } });
        } else {
          result = await convertVideo(ffmpeg, file, outputFormat, (progress) => {
            if (!useAppStore.getState()[bKey].cancelRequested) {
              updateBatchEntry(type, key, { progress });
            }
          }, compressLevel);
        }

        if (!useAppStore.getState()[bKey].cancelRequested) {
          updateBatchEntry(type, key, {
            status: 'done',
            result,
            progress: { ratio: 1 },
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        updateBatchEntry(type, key, {
          status: 'error',
          error: message,
          progress: { ratio: 0 },
        });
      }
    });

    await Promise.allSettled(conversions);

    if (!useAppStore.getState()[bKey].cancelRequested) {
      const current = useAppStore.getState()[bKey].entries;
      const allStates = Object.values(current);
      const hasErrors = allStates.some((s) => s.status === 'error');
      const allDone = allStates.every((s) => s.status === 'done' || s.status === 'error');

      if (allDone) {
        setBatchOverallStatus(type, hasErrors ? 'error' : 'done');
      }
    }
  }, [
    ffmpeg,
    load,
    type,
    bKey,
    setBatchCancelRequested,
    setBatchOverallStatus,
    setBatchEntries,
    updateBatchEntry,
  ]);

  const reset = useCallback(() => {
    resetBatchConverter(type);
  }, [resetBatchConverter, type]);

  const cancelAll = useCallback(() => {
    setBatchCancelRequested(type, true);
    setBatchOverallStatus(type, 'idle');
  }, [setBatchCancelRequested, setBatchOverallStatus, type]);

  return {
    convertAll,
    fileStates,
    overallStatus,
    overallProgress,
    reset,
    cancelAll,
  };
}
