const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  getGameInfo:(id,force=false)=>ipcRenderer.invoke('game-info:get',id,force),
  scan: () => ipcRenderer.invoke('library:scan'),
  add: () => ipcRenderer.invoke('library:add'),
  edit:(id,title,changePath)=>ipcRenderer.invoke('library:edit',id,title,changePath),
  remove:id=>ipcRenderer.invoke('library:remove',id),
  settings:()=>ipcRenderer.invoke('settings:get'),
  setAutoDownload:enabled=>ipcRenderer.invoke('settings:auto',enabled),
  saveCredentials:(provider,values)=>ipcRenderer.invoke('settings:credentials',provider,values),
  addSteamRoot:()=>ipcRenderer.invoke('settings:steam-add'),
  removeSteamRoot:root=>ipcRenderer.invoke('settings:steam-remove',root),
  inspectAssets:id=>ipcRenderer.invoke('artwork:inspect',id),
  refreshArtwork:(id,source)=>ipcRenderer.invoke('artwork:refresh',id,source),
  resetArtwork:(id,kind)=>ipcRenderer.invoke('artwork:reset',id,kind),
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
