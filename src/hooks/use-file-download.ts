import { useCallback } from 'react';
import type { ConversionResult } from '@/lib/ffmpeg/types';

/**
 * Returns a stable `download` function that triggers a browser file download
 * from a ConversionResult without navigating away from the page.
 */
export function useFileDownload() {
  const download = useCallback((result: ConversionResult) => {
    const blob = new Blob([result.data], { type: result.mimeType });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = result.filename;
    anchor.click();

    URL.revokeObjectURL(url);
  }, []);

  return { download };
}
