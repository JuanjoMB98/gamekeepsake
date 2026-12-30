import {Catalog} from '../src/renderer/catalog.js';
import {demoGames} from './demo-art.js';
const $=id=>document.getElementById(id);
const games=demoGames(),stage=$('stage');let selected=2,mode='disc';
const catalog=new Catalog(stage,i=>{selected=i;render();},{wheelNavigation:false});
function render(){
  document.querySelectorAll('.spine').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
  $('demo-title').textContent=games[selected].title;$('demo-index').textContent=(selected+1)+' / '+games.length;
  $('demo-prev').disabled=selected===0;$('demo-next').disabled=selected===games.length-1;
  $('demo-case').setAttribute('aria-pressed',String(mode==='case'));$('demo-disc').setAttribute('aria-pressed',String(mode==='disc'));
}
const updateFallback=catalog.updateFallback.bind(catalog);
catalog.updateFallback=()=>{
  updateFallback();
  if(!catalog.lost)return;
  const image=$('fallback').querySelector('img');
  if(image)image.src=mode==='case'?(catalog.flip?games[selected].backUrl:games[selected].frontUrl):games[selected].discUrl;
};
function setMode(value){mode=value;catalog.setMode(value);render();}
$('demo-case').onclick=()=>setMode('case');$('demo-disc').onclick=()=>setMode('disc');$('demo-flip').onclick=()=>{catalog.turn();if(catalog.lost)catalog.updateFallback();};
$('demo-prev').onclick=()=>catalog.select(selected-1);$('demo-next').onclick=()=>catalog.select(selected+1);
games.forEach((g,i)=>{const b=document.createElement('button');b.className='spine';b.textContent=g.title;b.onclick=()=>catalog.select(i);$('shelf').append(b);});
catalog.setMode('disc');catalog.setItems(games,selected);render();
// A short entrance animation, then leave navigation fully under visitor control.
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!catalog.lost){catalog.position=selected-.58;catalog.request();}
