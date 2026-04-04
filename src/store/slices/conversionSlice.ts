import type { CompressLevel } from '@/lib/conversion/compress';
import type { ConversionProgress, ConversionResult, ConversionStatus } from '@/lib/ffmpeg/types';

/** Single-file converters only distinguish image vs video (audio reuses the video hook in the UI). */
export type ConversionMediaKind = 'image' | 'video';

/** Batch state is kept per sidebar tab; audio shares the video conversion implementation. */
export type BatchMediaKind = 'audio' | 'image' | 'video';

export interface SingleConversionState {
  result: ConversionResult | null;
  status: ConversionStatus;
  error: string | null;
  progress: ConversionProgress;
}

export interface BatchFileEntry {
  file: File;
  status: ConversionStatus;
  progress: ConversionProgress;
  result: ConversionResult | null;
  error: string | null;
}

export interface BatchConversionState {
  files: File[];
  outputFormat: string;
  compressLevel: CompressLevel;
  entries: Record<string, BatchFileEntry>;
  overallStatus: ConversionStatus;
  cancelRequested: boolean;
}

function emptySingle(): SingleConversionState {
  return {
    result: null,
    status: 'idle',
    error: null,
    progress: { ratio: 0 },
  };
}

function emptyBatch(): BatchConversionState {
  return {
    files: [],
    outputFormat: '',
    compressLevel: 'none',
    entries: {},
    overallStatus: 'idle',
    cancelRequested: false,
  };
}

export interface ConversionState {
  singleImage: SingleConversionState;
  singleVideo: SingleConversionState;
  batchAudio: BatchConversionState;
  batchImage: BatchConversionState;
  batchVideo: BatchConversionState;
}

export const initialConversionState: ConversionState = {
  singleImage: emptySingle(),
  singleVideo: emptySingle(),
  batchAudio: emptyBatch(),
  batchImage: emptyBatch(),
  batchVideo: emptyBatch(),
};

export interface ConversionActions {
  patchSingle: (kind: ConversionMediaKind, patch: Partial<SingleConversionState>) => void;
  resetSingle: (kind: ConversionMediaKind) => void;

  setBatchFiles: (kind: BatchMediaKind, files: File[]) => void;
  addBatchFiles: (kind: BatchMediaKind, files: File[]) => void;
  removeBatchFileAt: (kind: BatchMediaKind, index: number) => void;
  clearBatch: (kind: BatchMediaKind) => void;
  setBatchOutputFormat: (kind: BatchMediaKind, value: string) => void;
  setBatchCompressLevel: (kind: BatchMediaKind, value: CompressLevel) => void;
  setBatchEntries: (kind: BatchMediaKind, entries: Record<string, BatchFileEntry>) => void;
  updateBatchEntry: (
    kind: BatchMediaKind,
    key: string,
    patch: Partial<BatchFileEntry>,
  ) => void;
  setBatchOverallStatus: (kind: BatchMediaKind, status: ConversionStatus) => void;
  setBatchCancelRequested: (kind: BatchMediaKind, value: boolean) => void;
  resetBatchConverter: (kind: BatchMediaKind) => void;
}

export type ConversionSlice = ConversionState & ConversionActions;

function batchKey(kind: BatchMediaKind): 'batchAudio' | 'batchImage' | 'batchVideo' {
  if (kind === 'image') return 'batchImage';
  if (kind === 'audio') return 'batchAudio';
  return 'batchVideo';
}

function singleKey(kind: ConversionMediaKind): 'singleImage' | 'singleVideo' {
  return kind === 'image' ? 'singleImage' : 'singleVideo';
}

export function createConversionSlice(
  set: (fn: (state: ConversionSlice) => Partial<ConversionSlice>) => void,
): ConversionSlice {
  return {
    ...initialConversionState,

    patchSingle(kind, patch) {
      const k = singleKey(kind);
      set((s) => ({ [k]: { ...s[k], ...patch } } as Partial<ConversionSlice>));
    },

    resetSingle(kind) {
      const k = singleKey(kind);
      set(() => ({ [k]: emptySingle() } as Partial<ConversionSlice>));
    },

    setBatchFiles(kind, files) {
      const k = batchKey(kind);
      set((s) => ({ [k]: { ...s[k], files } } as Partial<ConversionSlice>));
    },

    addBatchFiles(kind, incoming) {
      const k = batchKey(kind);
      set((s) => {
        const prev = s[k];
        const seen = new Set(prev.files.map(batchFileKey));
        const next = [...prev.files];
        for (const f of incoming) {
          const key = batchFileKey(f);
          if (!seen.has(key)) {
            seen.add(key);
            next.push(f);
          }
        }
        return { [k]: { ...prev, files: next } } as Partial<ConversionSlice>;
      });
    },

    removeBatchFileAt(kind, index) {
      const k = batchKey(kind);
      set((s) => {
        const prev = s[k];
        const file = prev.files[index];
        if (!file) return {};
        const key = batchFileKey(file);
        const files = prev.files.filter((_, i) => i !== index);
        const { [key]: _removed, ...restEntries } = prev.entries;
        return {
          [k]: { ...prev, files, entries: restEntries },
        } as Partial<ConversionSlice>;
      });
    },

    clearBatch(kind) {
      const k = batchKey(kind);
      set((s) => ({
        [k]: {
          ...s[k],
          files: [],
          entries: {},
          overallStatus: 'idle',
          cancelRequested: false,
        },
      } as Partial<ConversionSlice>));
    },

    setBatchOutputFormat(kind, value) {
      const k = batchKey(kind);
      set((s) => ({ [k]: { ...s[k], outputFormat: value } } as Partial<ConversionSlice>));
    },

    setBatchCompressLevel(kind, value) {
      const k = batchKey(kind);
      set((s) => ({ [k]: { ...s[k], compressLevel: value } } as Partial<ConversionSlice>));
    },

    setBatchEntries(kind, entries) {
      const k = batchKey(kind);
      set((s) => ({ [k]: { ...s[k], entries } } as Partial<ConversionSlice>));
    },

    updateBatchEntry(kind, entryKey, patch) {
      const k = batchKey(kind);
      set((s) => {
        const prev = s[k];
        const current = prev.entries[entryKey];
        if (!current) return {};
        return {
          [k]: {
            ...prev,
            entries: {
              ...prev.entries,
              [entryKey]: { ...current, ...patch },
            },
          },
        } as Partial<ConversionSlice>;
      });
    },

    setBatchOverallStatus(kind, status) {
      const k = batchKey(kind);
      set((s) => ({ [k]: { ...s[k], overallStatus: status } } as Partial<ConversionSlice>));
    },

    setBatchCancelRequested(kind, value) {
      const k = batchKey(kind);
      set((s) => ({ [k]: { ...s[k], cancelRequested: value } } as Partial<ConversionSlice>));
    },

    resetBatchConverter(kind) {
      const k = batchKey(kind);
      set((s) => ({
        [k]: {
          ...s[k],
          entries: {},
          overallStatus: 'idle',
          cancelRequested: false,
        },
      } as Partial<ConversionSlice>));
    },
  };
}

export function batchFileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}
