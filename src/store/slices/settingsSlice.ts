export type DownloadMode = 'default' | 'prompt';

export interface SettingsState {
  /** Display name of the chosen downloads folder. Empty string means the browser default. */
  downloadsFolder: string;
  /**
   * In-memory handle to the chosen directory (File System Access API).
   * Not persisted — the user must re-select the folder after restarting the app
   * because browsers require an explicit user gesture to grant directory access.
   */
  downloadsFolderHandle: FileSystemDirectoryHandle | null;
  /**
   * 'default' – save files automatically to downloadsFolder (or browser default).
   * 'prompt'  – show a "Save As…" dialog on every download.
   */
  downloadMode: DownloadMode;
}

export interface SettingsActions {
  setDownloadsFolder: (name: string, handle: FileSystemDirectoryHandle | null) => void;
  setDownloadMode: (mode: DownloadMode) => void;
  resetSettings: () => void;
}

export type SettingsSlice = SettingsState & SettingsActions;

export const initialSettingsState: SettingsState = {
  downloadsFolder: '',
  downloadsFolderHandle: null,
  downloadMode: 'default',
};

export function createSettingsSlice(
  set: (fn: (state: SettingsSlice) => Partial<SettingsSlice>) => void,
): SettingsSlice {
  return {
    ...initialSettingsState,

    setDownloadsFolder(name, handle) {
      set(() => ({ downloadsFolder: name, downloadsFolderHandle: handle }));
    },

    setDownloadMode(mode) {
      set(() => ({ downloadMode: mode }));
    },

    resetSettings() {
      set(() => ({ ...initialSettingsState }));
    },
  };
}
