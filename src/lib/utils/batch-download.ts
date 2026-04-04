import JSZip from 'jszip';
import type { ConversionResult } from '@/lib/ffmpeg/types';

/**
 * Downloads multiple converted files as a single ZIP archive.
 */
export async function downloadAsZip(
  results: ConversionResult[],
  zipFilename: string = 'converted-files.zip',
): Promise<void> {
  if (results.length === 0) return;

  const zip = new JSZip();

  results.forEach((result) => {
    zip.file(result.filename, result.data);
  });

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = zipFilename;
  a.click();

  URL.revokeObjectURL(url);
}

/**
 * Downloads a single file.
 */
export function downloadFile(result: ConversionResult): void {
  const blob = new Blob([result.data], { type: result.mimeType });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = result.filename;
  a.click();

  URL.revokeObjectURL(url);
}
