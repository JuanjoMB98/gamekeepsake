const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  scan: () => ipcRenderer.invoke('library:scan'),
  add: () => ipcRenderer.invoke('library:add'),
  getArtwork: id => ipcRenderer.invoke('artwork:get', id),
  setArtwork: id => ipcRenderer.invoke('artwork:set', id),
  launch: id => ipcRenderer.invoke('library:launch', id)
});
