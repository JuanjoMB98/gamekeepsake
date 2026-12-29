import { Catalog } from './catalog.js';
const $=id=>document.getElementById(id);
const ui=Object.fromEntries(['stage','status','refresh','add','disc-mode','case-mode','platform','title','index','artwork','flip','play','prev','next'].map(id=>[id,$(id)]));
const api=window.launcher;
let games=[],selected=0,busy=false,mode=localStorage.getItem('catalog-view')==='case'?'case':'disc';
const catalog=new Catalog(ui.stage,index=>{selected=index;render();loadNearbyArtwork();});
const artLoaded=new Set();
function render(){
  const game=games[selected];
  ui.title.textContent=game?.title||'Tu colección comienza aquí';
  ui.platform.textContent=game?({steam:'Steam',manual:'Local'}[game.provider]||game.provider):'';
  ui.index.textContent=game?`${selected+1} / ${games.length}`:'';
  ui.prev.disabled=busy||selected===0;ui.next.disabled=busy||selected>=games.length-1;
  for(const key of ['artwork','flip','play']){ui[key].hidden=!game;ui[key].disabled=busy;}
  ui.artwork.textContent=mode==='case'?'Cambiar carátula PNG':'Cambiar disco PNG';
  ui['disc-mode'].setAttribute('aria-pressed',mode==='disc');ui['case-mode'].setAttribute('aria-pressed',mode==='case');
}
async function loadNearbyArtwork(){
  if(!api)return;
  const kind=mode;
  for(const game of games.slice(Math.max(0,selected-3),selected+4)){
    const key=kind+':'+game.id;
    if(artLoaded.has(key))continue;artLoaded.add(key);
    try{const source=await api.getArtwork(game.id,kind);if(source)catalog.setArtwork(game.id,source,kind);}
    catch{artLoaded.delete(key);}
  }
}
function setMode(value){
  mode=value;localStorage.setItem('catalog-view',value);catalog.setMode(value);render();loadNearbyArtwork();
}
async function load(action){
  if(busy)return;busy=true;ui.refresh.disabled=ui.add.disabled=true;render();
  try{
    const id=games[selected]?.id;
    const result=await action();
    const previousArt=new Map(games.map(game=>[game.id,game.artwork]));
    games=result.games.map(game=>({...game,artwork:previousArt.get(game.id)}));
    selected=Math.max(0,games.findIndex(g=>g.id===id));catalog.setItems(games,selected);
    artLoaded.clear();loadNearbyArtwork();
    ui.status.textContent=result.errors.length?'No se pudieron consultar: '+result.errors.map(e=>e.provider).join(', '):games.length?'':'Añade un juego o actualiza la biblioteca para buscar Steam.';
  }catch(error){ui.status.textContent=error.message;}
  finally{busy=false;ui.refresh.disabled=ui.add.disabled=false;render();}
}
ui['disc-mode'].onclick=()=>setMode('disc');ui['case-mode'].onclick=()=>setMode('case');
ui.prev.onclick=()=>catalog.select(selected-1);ui.next.onclick=()=>catalog.select(selected+1);ui.flip.onclick=()=>catalog.turn();
ui.refresh.onclick=()=>api&&load(api.scan);ui.add.onclick=()=>api&&load(api.add);
ui.play.onclick=async()=>{if(!api||!games[selected])return;const game=games[selected];try{await api.launch(game.id);ui.status.textContent='Iniciando '+game.title;}catch(error){ui.status.textContent=error.message;}};
ui.artwork.onclick=async()=>{if(!api||!games[selected])return;const id=games[selected].id,kind=mode;try{const art=await api.setArtwork(id,kind);if(art)catalog.setArtwork(id,art,kind);ui.status.textContent='';}catch(error){ui.status.textContent=error.message;}};
setMode(mode);
if(api)load(api.scan);else{catalog.setItems([]);ui.refresh.disabled=ui.add.disabled=true;render();}
