import { contextBridge } from 'electron'

// Expose a minimal, safe API to the renderer process.
// Keep this as small as possible — never expose full Node.js or remote module.
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
})
