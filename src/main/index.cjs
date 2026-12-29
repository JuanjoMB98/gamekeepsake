const { app, BrowserWindow, ipcMain, dialog, shell, nativeImage } = require('electron');
const path = require('node:path');
const { GameLibrary } = require('../core/library.cjs');
const { ManualStore } = require('../storage/manual-store.cjs');
const { ManualProvider } = require('../providers/manual.cjs');
const { ArtworkStore } = require('../storage/artwork-store.cjs');
const { AutomaticArtwork }=require('../artwork/automatic.cjs');
const { SteamProvider } = require('../providers/steam.cjs');

let window;
const launchInTV=process.argv.includes('--tv');
function createWindow() {
  window = new BrowserWindow({
    width: 1100, height: 720, minWidth: 680, minHeight: 420,
    fullscreen: launchInTV, autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, sandbox: true, nodeIntegration: false
    }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  const sendFullscreen=()=>window?.webContents.send('window:fullscreen-changed',window.isFullScreen());
  window.on('enter-full-screen',sendFullscreen);
  window.on('leave-full-screen',sendFullscreen);
  window.loadFile(path.join(__dirname, '../renderer/index.html'));
}
app.whenReady().then(() => {
  const manual = new ManualProvider(new ManualStore(path.join(app.getPath('userData'), 'games.json')));
  const steam=new SteamProvider(url=>shell.openExternal(url));
  const library=new GameLibrary([manual,steam]);
  const artwork = new ArtworkStore(path.join(app.getPath('userData'), 'artwork'));
  const automatic=new AutomaticArtwork({
    directory:path.join(app.getPath('userData'),'automatic-artwork'),
    steamRoots:steam.roots,apiKey:process.env.STEAMGRIDDB_API_KEY,
    decode:data=>{
      const image=nativeImage.createFromBuffer(data);
      if(image.isEmpty())return null;
      const {width,height}=image.getSize();
      if(width>8192||height>8192)return null;
      return {width,height,png:image.toPNG()};
    }
  });
  const checkId = id => {
    if (typeof id !== 'string' || !library.games.has(id)) throw new Error('Game not found.');
  };
  ipcMain.handle('artwork:get', async (_,id,kind)=>{
    checkId(id);
    const custom=await artwork.get(id,kind);
    if(custom||kind!=='case')return custom;
    // Custom full wraps always win; downloaded full wraps and fronts are cached separately.
    const downloaded=await automatic.find(library.games.get(id));
    return await artwork.get(id,kind)||downloaded;
  });
  ipcMain.handle('artwork:set', async (_, id, kind) => {
    checkId(id);
    if (kind !== 'case' && kind !== 'disc') throw new Error('Invalid artwork type.');
    const result = await dialog.showOpenDialog(window, {
      title: kind==='case' ? 'Carátula desplegada PNG (273:183)' : 'Imagen de disco PNG',
      properties: ['openFile'], filters: [{ name: 'PNG image', extensions: ['png'] }]
    });
    if (!result.canceled && result.filePaths[0]) await artwork.set(id, result.filePaths[0], kind);
    return artwork.get(id, kind);
  });
  ipcMain.handle('window:is-fullscreen',()=>window.isFullScreen());
  ipcMain.handle('window:set-fullscreen',(_,value)=>{
    if(typeof value!=='boolean')throw new Error('Invalid fullscreen state.');
    window.setFullScreen(value);return window.isFullScreen();
  });
  ipcMain.handle('window:quit',()=>app.quit());
  ipcMain.handle('library:scan', () => library.scan());
  ipcMain.handle('library:launch', (_, id) => library.launch(id));
  ipcMain.handle('library:add', async () => {
    const result = await dialog.showOpenDialog(window, {
      properties: ['openFile'], filters: [{ name: 'Games', extensions: ['exe'] }]
    });
    if (!result.canceled && result.filePaths[0]) await manual.add(result.filePaths[0]);
    return library.scan();
  });
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
