import type { ConversionStatus } from '@/lib/ffmpeg/types';

/** Shared width for converter cards in the main column. */
export const CONVERTER_CARD_SHELL = 'w-full max-w-2xl';

/** Keeps single vs multiple empty-state cards the same height when toggling modes. */
export const CONVERTER_MODE_ALIGN_TITLE = 'flex min-h-10 items-center gap-2';
export const CONVERTER_MODE_ALIGN_DESC = 'min-h-[2.75rem] text-pretty';

const FORMAT_OPTIONS = {
    audio: [
      { value: 'mp3', label: 'MP3' },
      { value: 'wav', label: 'WAV' },
      { value: 'aac', label: 'AAC' },
      { value: 'flac', label: 'FLAC' },
      { value: 'ogg', label: 'OGG' },
    ],
    image: [
      { value: 'jpg', label: 'JPG' },
      { value: 'png', label: 'PNG' },
      { value: 'webp', label: 'WebP' },
      { value: 'gif', label: 'GIF' },
      { value: 'bmp', label: 'BMP' },
      { value: 'tiff', label: 'TIFF' },
      { value: 'avif', label: 'AVIF' },
    ],
    video: [
      { value: 'mp4', label: 'MP4' },
      { value: 'webm', label: 'WebM' },
      { value: 'avi', label: 'AVI' },
      { value: 'mov', label: 'MOV' },
      { value: 'mkv', label: 'MKV' },
      { value: 'gif', label: 'GIF' },
    ],
  };
  
  const STATUS_LABELS: Partial<Record<ConversionStatus, string>> = {
    'loading-ffmpeg': 'Loading FFmpeg engine…',
    converting: 'Converting…',
  };
  
  function getAcceptAttribute(type: string): string {
    switch (type) {
      case 'audio':
        return 'audio/*';
      case 'image':
        return 'image/*';
      case 'video':
        return 'video/*';
      default:
        return '*/*';
    }
  }
  
  /** MIME + extension fallback (drops do not use the file input’s accept filter). */
  const MEDIA_EXTENSIONS: Record<'audio' | 'image' | 'video', readonly string[]> = {
    audio: ['mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'wma', 'opus', 'aiff', 'aif', 'weba'],
    image: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif', 'avif', 'heic', 'heif', 'svg'],
    video: ['mp4', 'webm', 'avi', 'mov', 'mkv', 'm4v', 'wmv', 'flv', 'mpeg', 'mpg', 'ogv', '3gp'],
  };
  
  function fileMatchesMediaType(file: File, mediaType: 'audio' | 'image' | 'video'): boolean {
    const prefix = `${mediaType}/`;
    if (file.type.startsWith(prefix)) return true;
    const dot = file.name.lastIndexOf('.');
    if (dot < 0) return false;
    const ext = file.name.slice(dot + 1).toLowerCase();
    return MEDIA_EXTENSIONS[mediaType].includes(ext);
  }
  
  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  export { FORMAT_OPTIONS, STATUS_LABELS, getAcceptAttribute, fileMatchesMediaType, formatBytes };