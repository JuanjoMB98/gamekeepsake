const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  scan: () => ipcRenderer.invoke('library:scan'),
  add: () => ipcRenderer.invoke('library:add'),
  getArtwork: (id, kind) => ipcRenderer.invoke('artwork:get', id, kind),
  setArtwork: (id, kind) => ipcRenderer.invoke('artwork:set', id, kind),
  launch: id => ipcRenderer.invoke('library:launch', id)
});
