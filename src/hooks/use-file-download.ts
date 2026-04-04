import { useCallback } from 'react';
import type { ConversionResult } from '@/lib/ffmpeg/types';
import { useAppStore } from '@/store';

/**
 * Returns a stable `download` function that triggers a file download from a
 * ConversionResult.
 *
 * Behaviour is driven by the settings store:
 *  - 'default' + folder handle → writes the file directly into the chosen folder
 *    via the File System Access API (no browser dialog, no Downloads detour).
 *  - 'default' + no handle    → anchor-based download to the browser's default
 *    downloads folder.
 *  - 'prompt'                 → opens a native "Save As…" dialog via
 *    showSaveFilePicker, falling back to anchor on unsupported browsers.
 */
export function useFileDownload() {
  const downloadMode = useAppStore((s) => s.downloadMode);
  const downloadsFolderHandle = useAppStore((s) => s.downloadsFolderHandle);

  const download = useCallback(
    async (result: ConversionResult) => {
      const blob = new Blob([result.data], { type: result.mimeType });

      // Write directly into the chosen folder.
      if (downloadMode === 'default' && downloadsFolderHandle) {
        try {
          const fileHandle = await downloadsFolderHandle.getFileHandle(
            result.filename,
            { create: true },
          );
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
          return;
        } catch {
          // Permission may have been revoked after page reload — fall through.
        }
      }

      // Show a native "Save As…" dialog.
      if (downloadMode === 'prompt' && 'showSaveFilePicker' in window) {
        try {
          const ext = result.filename.split('.').pop() ?? '';
          const handle = await (window as Window & typeof globalThis & {
            showSaveFilePicker: (opts?: object) => Promise<FileSystemFileHandle>;
          }).showSaveFilePicker({
            suggestedName: result.filename,
            types: ext
              ? [
                  {
                    description: `${ext.toUpperCase()} file`,
                    accept: { [result.mimeType]: [`.${ext}`] },
                  },
                ]
              : undefined,
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          // Fall through to anchor download on unexpected errors.
        }
      }

      // Anchor-based fallback — browser saves to its default downloads folder.
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = result.filename;
      anchor.click();
      URL.revokeObjectURL(url);
    },
    [downloadMode, downloadsFolderHandle],
  );

  return { download };
}
