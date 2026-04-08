import { contextBridge, ipcRenderer } from 'electron'

// Expose a minimal, safe API to the renderer process.
// Keep this as small as possible — never expose full Node.js or remote module.
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,

  convertVideoWithFfmpeg: (payload) => ipcRenderer.invoke('ffmpeg:convert', payload),

  onFfmpegProgress: (callback) => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on('ffmpeg:progress', listener)
    return () => {
      ipcRenderer.removeListener('ffmpeg:progress', listener)
    }
  },
})
