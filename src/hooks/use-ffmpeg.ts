import { useRef, useState, useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { getFFmpegInstance, loadFFmpeg } from '@/lib/ffmpeg/instance';

export interface UseFFmpegReturn {
  ffmpeg: FFmpeg;
  isLoaded: boolean;
  isLoading: boolean;
  loadError: string | null;
  /** Loads ffmpeg-core — safe to call multiple times (no-op if already loaded). */
  load: () => Promise<void>;
  logs: string[];
}

/**
 * Manages the lifecycle of the shared FFmpeg singleton.
 * This hook should be mounted once at the top of the conversion tree.
 */
export function useFFmpeg(): UseFFmpegReturn {
  const ffmpegRef = useRef<FFmpeg>(getFFmpegInstance());
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const load = useCallback(async () => {
    const ffmpeg = ffmpegRef.current;
    if (ffmpeg.loaded) {
      setIsLoaded(true);
      return;
    }
    if (isLoading) return;

    setIsLoading(true);
    setLoadError(null);

    try {
      await loadFFmpeg(ffmpeg, (message) => {
        setLogs((prev) => [...prev.slice(-200), message]);
      });
      setIsLoaded(true);
    } catch (err) {
      const message = err instanceof Error
        ? `${err.message}${err.stack ? `\n${err.stack}` : ''}`
        : String(err);
      setLoadError(message);
      // Keep logs — they are shown in the error UI to diagnose what went wrong.
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);

  return {
    ffmpeg: ffmpegRef.current,
    isLoaded,
    isLoading,
    loadError,
    load,
    logs,
  };
}
