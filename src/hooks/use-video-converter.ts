import { useState, useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { convertVideo } from '@/lib/ffmpeg/video-convert';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';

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
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [status, setStatus] = useState<ConversionStatus>('idle');
  const [progress, setProgress] = useState<ConversionProgress>({ ratio: 0 });
  const [error, setError] = useState<string | null>(null);

  const convert = useCallback(
    async (file: File, outputFormat: string, compressLevel: CompressLevel = 'none') => {
      setResult(null);
      setError(null);
      setProgress({ ratio: 0 });
      setStatus('loading-ffmpeg');

      try {
        await load();
      } catch {
        setError('Failed to load FFmpeg');
        setStatus('error');
        return;
      }

      setStatus('converting');

      try {
        const converted = await convertVideo(ffmpeg, file, outputFormat, (p) => {
          setProgress(p);
        }, compressLevel);
        setResult(converted);
        setStatus('done');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        console.error(err);
        setError(message);
        setStatus('error');
      }
    },
    [ffmpeg, load],
  );

  const reset = useCallback(() => {
    setResult(null);
    setProgress({ ratio: 0 });
    setStatus('idle');
    setError(null);
  }, []);

  return { convert, result, status, progress, error, reset };
}
