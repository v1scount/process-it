export type ConversionStatus = 'idle' | 'loading-ffmpeg' | 'converting' | 'done' | 'error';

export interface ConversionProgress {
  /** Ratio 0–1, may be -1 when indeterminate */
  ratio: number;
  /** Encoded time in seconds, useful for display */
  time?: number;
}

export interface ConversionResult {
  data: Uint8Array;
  filename: string;
  mimeType: string;
}
