import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { mmkvStorage } from './mmkvStorage';
import {
  createSettingsSlice,
  type SettingsSlice,
} from './slices/settingsSlice';
import {
  createConversionSlice,
  type ConversionSlice,
} from './slices/conversionSlice';

export type AppStore = SettingsSlice & ConversionSlice;

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      ...createSettingsSlice(set as Parameters<typeof createSettingsSlice>[0]),
      ...createConversionSlice(set as Parameters<typeof createConversionSlice>[0]),
    }),
    {
      name: 'process-it-settings',
      storage: mmkvStorage as Parameters<typeof persist>[1]['storage'],
      // FileSystemDirectoryHandle is not JSON-serializable; keep it in memory only.
      partialize: (state) => ({
        downloadsFolder: state.downloadsFolder,
        downloadMode: state.downloadMode,
      }),
    },
  ),
);

export { useAppStore as useSettingsStore };
