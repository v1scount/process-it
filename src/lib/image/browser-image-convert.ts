import type { ConversionProgress, ConversionResult } from '@/lib/ffmpeg/types';
import type { CompressLevel } from '@/lib/conversion/compress';

const MIME_BY_FORMAT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Output formats we can produce with canvas + browser-image-compression (no FFmpeg). */
export function supportsBrowserImageOutput(outputFormat: string): boolean {
  const f = outputFormat.toLowerCase();
  return f === 'jpg' || f === 'jpeg' || f === 'png' || f === 'webp';
}

function isLikelyNonCanvasImageInput(file: File): boolean {
  const t = file.type.toLowerCase();
  if (t.includes('svg')) return true;
  if (t.includes('heic') || t.includes('heif')) return true;
  if (!t) {
    const m = file.name.toLowerCase().match(/\.([^.]+)$/);
    const ext = m?.[1] ?? '';
    return ['svg', 'heic', 'heif'].includes(ext);
  }
  return false;
}

/** Use the browser pipeline only when output and input work in canvas. */
export function canUseBrowserImagePipeline(file: File, outputFormat: string): boolean {
  return supportsBrowserImageOutput(outputFormat) && !isLikelyNonCanvasImageInput(file);
}

function fileExtensionForOutput(outputFormat: string): string {
  const f = outputFormat.toLowerCase();
  return f === 'jpeg' ? 'jpg' : f;
}

function browserCompressionOptions(
  level: CompressLevel,
  fileType: string,
  onProgress?: (p: number) => void,
): import('browser-image-compression').Options {
  const isLossy = fileType === 'image/jpeg' || fileType === 'image/webp';
  const base: import('browser-image-compression').Options = {
    useWebWorker: true,
    maxSizeMB: Number.POSITIVE_INFINITY,
    alwaysKeepResolution: true,
    fileType,
    maxIteration: 12,
  };
  if (onProgress) {
    base.onProgress = (pct: number) => onProgress(pct);
  }

  if (!isLossy) {
    switch (level) {
      case 'high':
        return { ...base, alwaysKeepResolution: false, maxWidthOrHeight: 1920 };
      case 'balanced':
        return { ...base, alwaysKeepResolution: false, maxWidthOrHeight: 4096 };
      case 'light':
        return { ...base, alwaysKeepResolution: false, maxWidthOrHeight: 8192 };
      case 'none':
      default:
        return { ...base, alwaysKeepResolution: true };
    }
  }

  switch (level) {
    case 'light':
      return { ...base, initialQuality: 0.9 };
    case 'balanced':
      return { ...base, initialQuality: 0.76 };
    case 'high':
      return { ...base, initialQuality: 0.58 };
    case 'none':
    default:
      return { ...base, initialQuality: 1 };
  }
}

/**
 * Converts/compresses an image using browser-image-compression (lazy-loaded).
 * Caller must ensure {@link canUseBrowserImagePipeline} is true.
 */
export async function convertImageInBrowser(
  file: File,
  outputFormat: string,
  compressLevel: CompressLevel = 'none',
  onProgress?: (progress: ConversionProgress) => void,
): Promise<ConversionResult> {
  const fmt = outputFormat.toLowerCase();
  const fileType = MIME_BY_FORMAT[fmt];
  if (!fileType) {
    throw new Error(`Unsupported output format for browser conversion: ${outputFormat}`);
  }

  const { default: imageCompression } = await import('browser-image-compression');

  const opts = browserCompressionOptions(compressLevel, fileType, (pct) => {
    onProgress?.({ ratio: Math.min(1, Math.max(0, pct / 100)) });
  });

  const outFile = await imageCompression(file, opts);
  const buf = await outFile.arrayBuffer();
  const data = new Uint8Array(buf);
  const baseName = file.name.replace(/\.[^.]+$/, '');
  const ext = fileExtensionForOutput(fmt);

  return {
    data,
    filename: `${baseName}.${ext}`,
    mimeType: fileType,
  };
}
