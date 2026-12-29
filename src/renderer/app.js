import { Catalog } from './catalog.js';
import { GameInfoPanel } from './game-info.js';
import { SettingsPanel } from './settings.js';
import { GamepadInput,readInspection } from '../core/gamepad.cjs';
const $=id=>document.getElementById(id);
const ui=Object.fromEntries(['stage','status','refresh','disc-mode','case-mode','platform','title','index','artwork','info-toggle','flip','play','prev','next','fullscreen','options','tv-hints','tv-menu','menu-resume','menu-refresh','menu-mode','menu-settings','menu-window','menu-quit'].map(id=>[id,$(id)]));
const api=window.launcher;
let games=[],selected=0,busy=false,launching=false,tv=false,mode=localStorage.getItem('catalog-view')==='case'?'case':'disc';
const catalog=new Catalog(ui.stage,index=>{selected=index;render();loadNearbyArtwork();});
const artLoaded=new Set(),artVersion=new Map();
const settings=new SettingsPanel(api,{games:()=>games,selection:()=>games[selected]?.id,view:()=>mode,setView:setMode,onLibrary:applyLibrary,onArtwork:updateArtwork,onAutoChange:()=>{artLoaded.clear();loadNearbyArtwork();},onClose:()=>ui.stage.focus({preventScroll:true})});
const info=new GameInfoPanel(api,{getGame:()=>games[selected],onClose:()=>ui.stage.focus({preventScroll:true})});
ui['info-toggle'].onclick=()=>info.toggle();
function updateArtwork(id,kind,source){const key=kind+':'+id;artVersion.set(key,(artVersion.get(key)||0)+1);artLoaded.add(key);catalog.setArtwork(id,source,kind);}
function render(){
  const game=games[selected];
  ui.title.textContent=game?.title||'Tu colección comienza aquí';
  ui.title.title=ui.title.textContent;
  ui.platform.textContent=game?({steam:'Steam',manual:'Local'}[game.provider]||game.provider):'';
  ui.index.textContent=game?`${selected+1} / ${games.length}`:'';
  ui.prev.disabled=busy||selected===0;ui.next.disabled=busy||selected>=games.length-1;
  for(const key of ['artwork','info-toggle','flip','play']){ui[key].hidden=!game;ui[key].disabled=busy;}
  ui.play.disabled=busy||launching;
  info.sync();
  ui.artwork.textContent='Gestionar assets';
  ui['disc-mode'].setAttribute('aria-pressed',mode==='disc');ui['case-mode'].setAttribute('aria-pressed',mode==='case');
}
async function loadNearbyArtwork(){
  if(!api)return;
  const kind=mode;
  const nearby=games.slice(Math.max(0,selected-3),selected+4).sort((a,b)=>Math.abs(games.indexOf(a)-selected)-Math.abs(games.indexOf(b)-selected));
  await Promise.all(nearby.map(async game=>{
    const key=kind+':'+game.id;
    if(artLoaded.has(key))return;artLoaded.add(key);const version=artVersion.get(key)||0;
    try{const source=await api.getArtwork(game.id,kind);if(source&&(artVersion.get(key)||0)===version&&!(typeof source==='object'&&typeof games.find(g=>g.id===game.id)?.artwork?.[kind]==='string'))catalog.setArtwork(game.id,source,kind);}
    catch{artLoaded.delete(key);}
  }));
}
function setMode(value){
  mode=value;localStorage.setItem('catalog-view',value);catalog.setMode(value);render();loadNearbyArtwork();
}
function applyLibrary(result){
  const id=games[selected]?.id,previousArt=new Map(games.map(game=>[game.id,game.artwork]));
  games=result.games.map(game=>({...game,artwork:previousArt.get(game.id)}));
  selected=Math.max(0,games.findIndex(g=>g.id===id));catalog.setItems(games,selected);
  artLoaded.clear();loadNearbyArtwork();render();
  ui.status.textContent=result.errors.length?'No se pudieron consultar: '+result.errors.map(e=>e.provider).join(', '):games.length?'':'Añade un juego desde Opciones → Juegos.';
}
async function load(action){
  if(busy)return;busy=true;ui.refresh.disabled=true;render();
  try{applyLibrary(await action());}
  catch(error){ui.status.textContent=error.message;}
  finally{busy=false;ui.refresh.disabled=false;render();}
}
ui['disc-mode'].onclick=()=>setMode('disc');ui['case-mode'].onclick=()=>setMode('case');
ui.prev.onclick=()=>catalog.select(selected-1);ui.next.onclick=()=>catalog.select(selected+1);ui.flip.onclick=()=>catalog.turn();
ui.refresh.onclick=()=>api&&load(api.scan);
async function play(){
  if(!api||!games[selected]||launching||busy)return;
  launching=true;render();const game=games[selected];
  try{await api.launch(game.id);ui.status.textContent='Iniciando '+game.title;}
  catch(error){ui.status.textContent=error.message;}
  finally{setTimeout(()=>{launching=false;render();},1200);}
}
ui.play.onclick=play;
ui.artwork.onclick=()=>settings.open('assets');
const menu=ui['tv-menu'];
const menuItems=[ui['menu-resume'],ui['menu-refresh'],ui['menu-mode'],ui['menu-settings'],ui['menu-window'],ui['menu-quit']];
let menuIndex=0;
function focusMenu(index){
  menuIndex=(index+menuItems.length)%menuItems.length;
  menuItems[menuIndex].focus();
}
function openMenu(){
  if(menu.open)return;
  catalog.inspect(0,0);menu.showModal();focusMenu(0);
}
function closeMenu(){
  if(menu.open)menu.close();
}
menu.addEventListener('close',()=>ui.stage.focus({preventScroll:true}));
for(const [i,item] of menuItems.entries())item.addEventListener('focus',()=>{menuIndex=i;});
function toggleView(){setMode(mode==='disc'?'case':'disc');}
function applyTV(value){
  tv=Boolean(value);
  document.body.classList.toggle('tv-mode',tv);
  ui.fullscreen.setAttribute('aria-pressed',String(tv));
  ui['tv-hints'].hidden=!tv;
  if(tv&&!menu.open)ui.stage.focus({preventScroll:true});
  if(!tv)closeMenu();
}
async function setTV(value){
  try{
    if(api?.setFullscreen)applyTV(await api.setFullscreen(value));
    else applyTV(value);
  }catch(error){ui.status.textContent=error.message;}
}
ui.fullscreen.onclick=()=>setTV(!tv);
ui.options.onclick=()=>tv?openMenu():settings.open();
ui['menu-resume'].onclick=closeMenu;
ui['menu-refresh'].onclick=()=>{closeMenu();if(api)load(api.scan);};
ui['menu-mode'].onclick=()=>{toggleView();closeMenu();};
ui['menu-settings'].onclick=()=>{closeMenu();settings.open();};
ui['menu-window'].onclick=()=>{closeMenu();setTV(false);};
ui['menu-quit'].onclick=()=>api?.quit();
function handleAction(action){
  if(settings.dialog.open){settings.gamepad(action);return;}
  if(menu.open){
    if(action==='up'||action==='previous')focusMenu(menuIndex-1);
    else if(action==='down'||action==='next')focusMenu(menuIndex+1);
    else if(action==='confirm')menuItems[menuIndex].click();
    else if(action==='back'||action==='menu')closeMenu();
    return;
  }
  switch(action){
    case 'info':info.toggle();break;
    case 'info-refresh':if(info.opened&&!document.getElementById('info-refresh').disabled)info.load(true);break;
    case 'up':if(info.opened)info.scroll(-1);break;
    case 'down':if(info.opened)info.scroll(1);break;
    case 'previous':catalog.select(selected-1);break;
    case 'next':catalog.select(selected+1);break;
    case 'confirm':play();break;
    case 'flip':catalog.turn();break;
    case 'view':toggleView();break;
    case 'menu':tv?openMenu():settings.open();break;
    case 'back':if(info.opened)info.close();else if(catalog.flip)catalog.turn();break;
    default:break;
  }
}
const gamepad=new GamepadInput();
let active=true;
function resetGamepad(){gamepad.reset();catalog.inspect(0,0);}
window.addEventListener('blur',()=>{active=false;resetGamepad();});
window.addEventListener('focus',()=>{active=true;resetGamepad();});
document.addEventListener('visibilitychange',resetGamepad);
function pollGamepad(time){
  if(active&&!document.hidden&&document.hasFocus()){
    const pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected&&p.mapping==='standard');
    const chosen=pads.find(p=>p.index===gamepad.index)||pads[0];
    for(const action of gamepad.poll(chosen,time))handleAction(action);
    const aim=!menu.open&&!settings.dialog.open&&gamepad.armed?readInspection(chosen):{x:0,y:0};
    catalog.inspect(aim.x,aim.y);
  }
  requestAnimationFrame(pollGamepad);
}
requestAnimationFrame(pollGamepad);
document.addEventListener('keydown',event=>{
  if(settings.dialog.open)return;
  if(menu.open){
    const actions={ArrowUp:'up',ArrowDown:'down',Escape:'back'};
    if(actions[event.key]){event.preventDefault();handleAction(actions[event.key]);}
    return;
  }
  if(event.key.toLowerCase()==='i'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey){event.preventDefault();info.toggle();return;}
  if(info.opened&&event.key==='Escape'){event.preventDefault();info.close();return;}
  if(info.opened&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();info.scroll(event.key==='ArrowUp'?-1:1);return;}
  if(event.key==='F11'){event.preventDefault();setTV(!tv);return;}
  if(event.key==='Escape'&&tv){event.preventDefault();openMenu();return;}
  if(tv&&event.target===ui.stage&&event.key==='Enter'){event.preventDefault();play();}
});
api?.onFullscreenChanged?.(applyTV);
api?.isFullscreen?.().then(applyTV).catch(()=>{});
setMode(mode);
if(api)load(api.scan);else{catalog.setItems([]);ui.refresh.disabled=true;render();}
