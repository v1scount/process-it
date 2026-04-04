import { useState, useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { convertVideo } from '@/lib/ffmpeg/video-convert';
import { convertImage } from '@/lib/ffmpeg/image-convert';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';

export interface FileConversionState {
  file: File;
  status: ConversionStatus;
  progress: ConversionProgress;
  result: ConversionResult | null;
  error: string | null;
}

export interface UseMultipleConverterReturn {
  convertAll: (files: File[], outputFormat: string, compressLevel?: CompressLevel) => Promise<void>;
  fileStates: Map<string, FileConversionState>;
  overallStatus: ConversionStatus;
  overallProgress: number;
  reset: () => void;
  cancelAll: () => void;
}

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

/**
 * Manages parallel conversion of multiple files using multi-threaded FFmpeg.
 * Each file is converted independently with its own progress tracking.
 */
export function useMultipleConverter(
  ffmpeg: FFmpeg,
  load: () => Promise<void>,
  type: 'audio' | 'image' | 'video' = 'video',
): UseMultipleConverterReturn {
  const [fileStates, setFileStates] = useState<Map<string, FileConversionState>>(new Map());
  const [overallStatus, setOverallStatus] = useState<ConversionStatus>('idle');
  const [isCancelled, setIsCancelled] = useState(false);

  const overallProgress = Array.from(fileStates.values()).reduce(
    (sum, state) => sum + (state.progress.ratio >= 0 ? state.progress.ratio : 0),
    0,
  ) / Math.max(fileStates.size, 1);

  const updateFileState = useCallback(
    (key: string, updates: Partial<FileConversionState>) => {
      setFileStates((prev) => {
        const next = new Map(prev);
        const current = next.get(key);
        if (current) {
          next.set(key, { ...current, ...updates });
        }
        return next;
      });
    },
    [],
  );

  const convertAll = useCallback(
    async (files: File[], outputFormat: string, compressLevel: CompressLevel = 'none') => {
      setIsCancelled(false);
      setOverallStatus('loading-ffmpeg');

      const initialStates = new Map<string, FileConversionState>();
      files.forEach((file) => {
        initialStates.set(fileKey(file), {
          file,
          status: 'idle',
          progress: { ratio: 0 },
          result: null,
          error: null,
        });
      });
      setFileStates(initialStates);

      try {
        await load();
      } catch (err) {
        setOverallStatus('error');
        files.forEach((file) => {
          const key = fileKey(file);
          updateFileState(key, {
            status: 'error',
            error: 'Failed to load FFmpeg',
          });
        });
        return;
      }

      setOverallStatus('converting');

      // Convert files in parallel using multi-threaded FFmpeg
      const conversions = files.map(async (file) => {
        const key = fileKey(file);
        
        if (isCancelled) {
          updateFileState(key, { status: 'error', error: 'Cancelled' });
          return;
        }

        updateFileState(key, { status: 'converting' });

        try {
          let result: ConversionResult;
          
          if (type === 'image') {
            result = await convertImage(ffmpeg, file, outputFormat, compressLevel);
            updateFileState(key, { progress: { ratio: 1 } });
          } else {
            result = await convertVideo(ffmpeg, file, outputFormat, (progress) => {
              if (!isCancelled) {
                updateFileState(key, { progress });
              }
            }, compressLevel);
          }

          if (!isCancelled) {
            updateFileState(key, {
              status: 'done',
              result,
              progress: { ratio: 1 },
            });
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Conversion failed';
          updateFileState(key, {
            status: 'error',
            error: message,
            progress: { ratio: 0 },
          });
        }
      });

      const results = await Promise.allSettled(conversions);

      if (!isCancelled) {
        setFileStates((currentStates) => {
          const allStates = Array.from(currentStates.values());
          const hasErrors = allStates.some((s) => s.status === 'error');
          const allDone = allStates.every((s) => s.status === 'done' || s.status === 'error');
          
          if (allDone) {
            setOverallStatus(hasErrors ? 'error' : 'done');
          }
          
          return currentStates;
        });
      }
    },
    [ffmpeg, load, updateFileState, isCancelled],
  );

  const reset = useCallback(() => {
    setFileStates(new Map());
    setOverallStatus('idle');
    setIsCancelled(false);
  }, []);

  const cancelAll = useCallback(() => {
    setIsCancelled(true);
    setOverallStatus('idle');
  }, []);

  return {
    convertAll,
    fileStates,
    overallStatus,
    overallProgress,
    reset,
    cancelAll,
  };
}
