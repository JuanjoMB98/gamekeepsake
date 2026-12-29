const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const { GameLibrary } = require('../core/library.cjs');
const { ManualStore } = require('../storage/manual-store.cjs');
const { ManualProvider } = require('../providers/manual.cjs');
const { ArtworkStore } = require('../storage/artwork-store.cjs');
const { SteamProvider } = require('../providers/steam.cjs');

let window;
function createWindow() {
  window = new BrowserWindow({
    width: 1100, height: 720, minWidth: 680, minHeight: 420,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, sandbox: true, nodeIntegration: false
    }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.loadFile(path.join(__dirname, '../renderer/index.html'));
}
app.whenReady().then(() => {
  const manual = new ManualProvider(new ManualStore(path.join(app.getPath('userData'), 'games.json')));
  const library = new GameLibrary([manual, new SteamProvider(url => shell.openExternal(url))]);
  const artwork = new ArtworkStore(path.join(app.getPath('userData'), 'artwork'));
  const checkId = id => {
    if (typeof id !== 'string' || !library.games.has(id)) throw new Error('Game not found.');
  };
  ipcMain.handle('artwork:get', (_, id, kind) => { checkId(id); return artwork.get(id, kind); });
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
