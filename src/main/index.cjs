const { app, BrowserWindow, ipcMain, dialog, shell, nativeImage, safeStorage } = require('electron');
const path = require('node:path');
const {resolveUserData}=require('../storage/user-data.cjs');
const {SettingsStore,SOURCES}=require('../storage/settings-store.cjs');
const { GameLibrary } = require('../core/library.cjs');
const { ManualStore } = require('../storage/manual-store.cjs');
const { ManualProvider } = require('../providers/manual.cjs');
const { ArtworkStore } = require('../storage/artwork-store.cjs');
const {discFromCover}=require('../artwork/disc-from-cover.cjs');
const { AutomaticArtwork }=require('../artwork/automatic.cjs');
const { GameInfo }=require('../metadata/game-info.cjs');
const { SteamProvider } = require('../providers/steam.cjs');

const userData=resolveUserData(app.getPath('userData'),app.getPath('appData'));
require('node:fs').mkdirSync(userData,{recursive:true});
app.setPath('userData',userData);
app.setName('GameKeepsake');
let window;
const launchInTV=process.argv.includes('--tv');
function createWindow() {
  window = new BrowserWindow({
    title:'GameKeepsake', icon:path.join(__dirname,'../../assets/icon.png'), width: 1100, height: 720, minWidth: 680, minHeight: 420,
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
app.whenReady().then(async () => {
  const settings=new SettingsStore(path.join(app.getPath('userData'),'settings.json'));
  await settings.load();
  const manual = new ManualProvider(new ManualStore(path.join(app.getPath('userData'), 'games.json')));
  const steam=new SteamProvider(url=>shell.openExternal(url));
  const baseRoots=[...steam.roots];
  steam.roots.push(...settings.data.steamRoots.filter(root=>!steam.roots.includes(root)));
  const library=new GameLibrary([manual,steam]);
  const artwork = new ArtworkStore(path.join(app.getPath('userData'), 'artwork'));
  const sessionCredentials={};
  const credentials=name=>{
    if(Object.hasOwn(sessionCredentials,name))return sessionCredentials[name];
    const environment={sgdb:process.env.STEAMGRIDDB_API_KEY,igdbId:process.env.IGDB_CLIENT_ID,igdbSecret:process.env.IGDB_CLIENT_SECRET}[name];
    try{if(settings.data.credentials[name]&&safeStorage.isEncryptionAvailable())return safeStorage.decryptString(Buffer.from(settings.data.credentials[name],'base64'));}catch{}
    return environment||'';
  };
  const automatic=new AutomaticArtwork({
    directory:path.join(app.getPath('userData'),'automatic-artwork'),
    steamRoots:steam.roots,apiKey:credentials('sgdb'),igdbCredentials:()=>({clientId:credentials('igdbId'),secret:credentials('igdbSecret')}),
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
  const gameInfo=new GameInfo({
    directory:path.join(app.getPath('userData'),'game-info'),
    credentials:()=>({clientId:credentials('igdbId'),secret:credentials('igdbSecret')}),
    decode:data=>{
      const image=nativeImage.createFromBuffer(data);
      if(image.isEmpty())return null;
      const {width,height}=image.getSize();
      if(width>8192||height>8192||width<1||height<1)return null;
      return (width>1280?image.resize({width:1280,quality:'good'}):image).toJPEG(82);
    }
  });
  ipcMain.handle('game-info:get',(_,id,force=false)=>{
    checkId(id);
    if(typeof force!=='boolean')throw Error('Valor no válido.');
    return gameInfo.get(library.games.get(id),force);
  });
  const sourceFor=id=>settings.data.sources[id]||'auto';
  const createDisc=cover=>discFromCover(cover,dataUrl=>nativeImage.createFromDataURL(dataUrl));
  const inspectAssets=async id=>{
    checkId(id);
    const [customCase,disc,downloaded]=await Promise.all([artwork.get(id,'case'),artwork.get(id,'disc'),automatic.read(id)]);
    return {case:customCase,disc,automatic:downloaded,derivedDisc:disc?null:createDisc(customCase||downloaded),source:sourceFor(id)};
  };
  const refreshRoots=()=>{
    steam.roots.splice(0,steam.roots.length,...new Set([...baseRoots,...settings.data.steamRoots]));
  };
  const publicSettings=()=>({autoDownload:settings.data.autoDownload,steamRoots:settings.data.steamRoots,defaultSteamRoots:baseRoots,credentials:{sgdb:!!credentials('sgdb'),igdb:!!(credentials('igdbId')&&credentials('igdbSecret'))}});
  ipcMain.handle('settings:get',publicSettings);
  ipcMain.handle('settings:auto',async(_,enabled)=>{
    if(typeof enabled!=='boolean')throw Error('Valor no válido.');
    await settings.update(s=>s.autoDownload=enabled);return publicSettings();
  });
  ipcMain.handle('settings:credentials',async(_,provider,values)=>{
    const allowed=provider==='steamgriddb'?['sgdb']:provider==='igdb'?['igdbId','igdbSecret']:null;
    if(!allowed||!values||allowed.some(name=>typeof values[name]!=='string'||values[name].length>500))throw Error('Credenciales no válidas.');
    const protectedStorage=safeStorage.isEncryptionAvailable()&&(process.platform!=='linux'||safeStorage.getSelectedStorageBackend?.()!=='basic_text');
    const changes={};
    for(const name of allowed){
      const value=values[name].trim();
      sessionCredentials[name]=value;
      changes[name]=value&&protectedStorage?safeStorage.encryptString(value).toString('base64'):null;
    }
    await settings.update(s=>{for(const name of allowed){if(changes[name])s.credentials[name]=changes[name];else delete s.credentials[name];}});
    automatic.apiKey=credentials('sgdb');
    return {...publicSettings(),sessionOnly:!protectedStorage};
  });
  ipcMain.handle('settings:steam-add',async()=>{
    const result=await dialog.showOpenDialog(window,{properties:['openDirectory'],title:'Seleccionar carpeta de Steam o biblioteca'});
    if(!result.canceled&&result.filePaths[0]){
      const root=result.filePaths[0];
      if(!steam.roots.includes(root)){await settings.update(s=>s.steamRoots.push(root));refreshRoots();}
    }
    return {settings:publicSettings(),library:await library.scan()};
  });
  ipcMain.handle('settings:steam-remove',async(_,root)=>{
    if(typeof root!=='string')throw Error('Ruta no válida.');
    await settings.update(s=>{s.steamRoots=s.steamRoots.filter(p=>p!==root);});refreshRoots();
    return {settings:publicSettings(),library:await library.scan()};
  });
  ipcMain.handle('artwork:inspect',(_,id)=>inspectAssets(id));
  ipcMain.handle('artwork:refresh',async(_,id,source)=>{
    checkId(id);
    if(!SOURCES.includes(source))throw Error('Fuente no válida.');
    if(source==='steamgriddb'&&!credentials('sgdb'))throw Error('Configura tu API key de SteamGridDB en General.');
    if(source==='igdb'&&(!credentials('igdbId')||!credentials('igdbSecret')))throw Error('Configura IGDB en General.');
    await settings.update(s=>s.sources[id]=source);
    const result=await automatic.refresh(library.games.get(id),source);
    return {...await inspectAssets(id),updated:result.updated};
  });
  ipcMain.handle('artwork:reset',async(_,id,kind)=>{
    checkId(id);
    const answer=await dialog.showMessageBox(window,{type:'question',buttons:['Cancelar','Quitar imagen personalizada'],defaultId:0,cancelId:0,message:'¿Restaurar el recurso automático?',detail:'Se quitará la copia personalizada guardada por el launcher; el archivo original no se modifica.'});
    if(answer.response===1)await artwork.remove(id,kind);
    return inspectAssets(id);
  });
  ipcMain.handle('artwork:get', async (_,id,kind)=>{
    checkId(id);
    const custom=await artwork.get(id,kind);
    if(custom)return custom;
    // Disc art is derived on demand from the same cached cover, not another download.
    if(kind==='disc'){
      const customCase=await artwork.get(id,'case');
      if(customCase)return createDisc(customCase);
      const downloaded=await automatic.find(library.games.get(id),{source:sourceFor(id),enabled:settings.data.autoDownload});
      return await artwork.get(id,'disc')||createDisc(await artwork.get(id,'case')||downloaded);
    }
    const downloaded=await automatic.find(library.games.get(id),{source:sourceFor(id),enabled:settings.data.autoDownload});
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
  ipcMain.handle('library:edit',async(_,id,title,changePath)=>{
    checkId(id);if(library.games.get(id).provider!=='manual')throw Error('Solo se editan los juegos locales.');
    let executable;
    if(changePath){
      const result=await dialog.showOpenDialog(window,{properties:['openFile'],filters:[{name:'Ejecutable',extensions:['exe']}],title:'Cambiar ejecutable'});
      if(result.canceled)return library.scan();
      executable=result.filePaths[0];
    }
    await manual.update(id,{title,executable});return library.scan();
  });
  ipcMain.handle('library:remove',async(_,id)=>{
    checkId(id);if(library.games.get(id).provider!=='manual')throw Error('Solo se quitan juegos locales.');
    const answer=await dialog.showMessageBox(window,{type:'question',buttons:['Cancelar','Quitar de la biblioteca'],defaultId:0,cancelId:0,message:'¿Quitar este juego de la biblioteca?',detail:'No se desinstala el juego ni se elimina su ejecutable.'});
    if(answer.response===1)await manual.remove(id);
    return library.scan();
  });
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
