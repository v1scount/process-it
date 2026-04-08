export interface FfmpegProgressEvent {
  requestId: string;
  /** 0–1 when duration is known; -1 when indeterminate */
  ratio: number;
  time?: number;
}

export interface NativeFfmpegConvertPayload {
  requestId: string;
  /** Local path from Electron’s File.path when available */
  inputPath?: string;
  inputBytes?: Uint8Array;
  inputExt: string;
  outputFormat: string;
  extraArgs: string[];
}

export interface NativeFfmpegConvertResult {
  data: Uint8Array;
}

export interface ElectronAPI {
  platform: string;
  isElectron: boolean;
  convertVideoWithFfmpeg: (payload: NativeFfmpegConvertPayload) => Promise<NativeFfmpegConvertResult>;
  onFfmpegProgress: (callback: (data: FfmpegProgressEvent) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
