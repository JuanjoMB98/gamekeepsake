const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  scan: () => ipcRenderer.invoke('library:scan'),
  add: () => ipcRenderer.invoke('library:add'),
  getArtwork: (id, kind) => ipcRenderer.invoke('artwork:get', id, kind),
  setArtwork: (id, kind) => ipcRenderer.invoke('artwork:set', id, kind),
  isFullscreen:()=>ipcRenderer.invoke('window:is-fullscreen'),
  setFullscreen:value=>ipcRenderer.invoke('window:set-fullscreen',value),
  onFullscreenChanged:callback=>{
    const handler=(_event,value)=>callback(value);
    ipcRenderer.on('window:fullscreen-changed',handler);
    return ()=>ipcRenderer.removeListener('window:fullscreen-changed',handler);
  },
  quit:()=>ipcRenderer.invoke('window:quit'),
  launch: id => ipcRenderer.invoke('library:launch', id)
});
