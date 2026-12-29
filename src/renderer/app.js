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
  ui['disc-mode'].setAttribute('aria-pressed',mode==='disc');ui['case-mode'].setAttribute('aria-pressed',mode==='case');
}
async function loadNearbyArtwork(){
  if(!api)return;
  for(const game of games.slice(Math.max(0,selected-3),selected+4)){
    if(artLoaded.has(game.id))continue;artLoaded.add(game.id);
    try{const source=await api.getArtwork(game.id);if(source)catalog.setArtwork(game.id,source);}
    catch{artLoaded.delete(game.id);}
  }
}
function setMode(value){
  mode=value;localStorage.setItem('catalog-view',value);catalog.setMode(value);render();
}
async function load(action){
  if(busy)return;busy=true;ui.refresh.disabled=ui.add.disabled=true;render();
  try{
    const id=games[selected]?.id;
    const result=await action();
    const previousArt=new Map(games.map(game=>[game.id,game.art]));
    games=result.games.map(game=>({...game,art:previousArt.get(game.id)}));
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
ui.artwork.onclick=async()=>{if(!api||!games[selected])return;const id=games[selected].id;try{const art=await api.setArtwork(id);if(art)catalog.setArtwork(id,art);}catch(error){ui.status.textContent=error.message;}};
setMode(mode);
if(api)load(api.scan);else{catalog.setItems([]);ui.refresh.disabled=ui.add.disabled=true;render();}
