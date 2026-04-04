/** Output size vs quality preset for compression (FFmpeg) wiring. */
export type CompressLevel = 'none' | 'light' | 'balanced' | 'high';

export const COMPRESS_OPTIONS: { value: CompressLevel; label: string; hint: string }[] = [
  { value: 'none', label: 'None (best quality)', hint: 'Keep quality; larger files' },
  { value: 'light', label: 'Light', hint: 'Slight size reduction' },
  { value: 'balanced', label: 'Balanced', hint: 'Good tradeoff for most uses' },
  { value: 'high', label: 'Smaller file', hint: 'Stronger compression' },
];

/**
 * Returns extra FFmpeg args to add before the output filename for video compression.
 * Uses H.264 CRF — lower CRF = better quality, higher CRF = smaller file.
 */
export function getVideoCompressArgs(level: CompressLevel): string[] {
  switch (level) {
    case 'light':
      return ['-crf', '23', '-preset', 'fast'];
    case 'balanced':
      return ['-crf', '28', '-preset', 'fast'];
    case 'high':
      return ['-crf', '35', '-preset', 'fast'];
    case 'none':
    default:
      return [];
  }
}

/**
 * Returns extra FFmpeg args for audio compression.
 * Uses variable bitrate (VBR) quality for codecs that support it.
 */
export function getAudioCompressArgs(level: CompressLevel): string[] {
  switch (level) {
    case 'light':
      return ['-b:a', '192k'];
    case 'balanced':
      return ['-b:a', '128k'];
    case 'high':
      return ['-b:a', '64k'];
    case 'none':
    default:
      return [];
  }
}

/**
 * Returns extra FFmpeg args for image compression (JPEG/WebP quality, PNG compression).
 * -q:v controls quality for JPEG/WebP (1=best, 31=worst); -compression_level for PNG.
 */
export function getImageCompressArgs(level: CompressLevel, outputFormat: string): string[] {
  const fmt = outputFormat.toLowerCase();

  if (fmt === 'jpg' || fmt === 'jpeg' || fmt === 'webp') {
    switch (level) {
      case 'light':
        return ['-q:v', '3'];
      case 'balanced':
        return ['-q:v', '8'];
      case 'high':
        return ['-q:v', '15'];
      case 'none':
      default:
        return ['-q:v', '2'];
    }
  }

  if (fmt === 'png') {
    switch (level) {
      case 'light':
        return ['-compression_level', '3'];
      case 'balanced':
        return ['-compression_level', '6'];
      case 'high':
        return ['-compression_level', '9'];
      case 'none':
      default:
        return ['-compression_level', '1'];
    }
  }

  return [];
}
