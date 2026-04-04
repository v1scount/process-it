import { useState, useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { convertImage } from '@/lib/ffmpeg/image-convert';
import type { ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';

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
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [status, setStatus] = useState<ConversionStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const convert = useCallback(
    async (file: File, outputFormat: string, compressLevel: CompressLevel = 'none') => {
      setResult(null);
      setError(null);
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
        const converted = await convertImage(ffmpeg, file, outputFormat, compressLevel);
        setResult(converted);
        setStatus('done');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        setError(message);
        setStatus('error');
      }
    },
    [ffmpeg, load], // compressLevel is a primitive captured per call, not a dep
  );

  const reset = useCallback(() => {
    setResult(null);
    setStatus('idle');
    setError(null);
  }, []);

  return { convert, result, status, error, reset };
}
