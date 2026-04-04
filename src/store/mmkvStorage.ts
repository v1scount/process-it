import type { StateStorage } from 'zustand/middleware';

/**
 * A zustand-compatible storage adapter that mimics the MMKV API surface
 * using localStorage as the backing store. Works in both browser and Electron
 * renderer contexts, where MMKV (a React Native library) is unavailable.
 */
export const mmkvStorage: StateStorage = {
  getItem(name: string): string | null {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },

  setItem(name: string, value: string): void {
    try {
      localStorage.setItem(name, value);
    } catch {
      // Storage may be unavailable (private mode, quota exceeded, etc.)
    }
  },

  removeItem(name: string): void {
    try {
      localStorage.removeItem(name);
    } catch {
      // no-op
    }
  },
};
