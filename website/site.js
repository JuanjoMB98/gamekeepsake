import {Catalog} from '../src/renderer/catalog.js';
import {demoGames} from './demo-art.js';
const $=id=>document.getElementById(id);
const games=demoGames(),stage=$('stage'),scrollRegion=$('collection-scroll');
const pin=scrollRegion.querySelector('.collection-pin');
const scrollMedia=matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 480px)');
let selected=scrollMedia.matches?0:2,mode='disc',scrollDriven=false,fromScroll=false,scrollFrame=0;
const lastIndex=games.length-1;
scrollRegion.style.setProperty('--scroll-steps',String(lastIndex));
const catalog=new Catalog(stage,i=>{
  selected=i;render();
  // Manual navigation also moves the native scroll position while the scene is pinned.
  if(scrollDriven&&!fromScroll){
    const top=scrollRegion.getBoundingClientRect().top;
    const distance=scrollRegion.offsetHeight-pin.offsetHeight;
    if(distance>0&&top<=1&&top>=-distance-1){
      window.scrollTo({top:window.scrollY+top+distance*i/lastIndex,behavior:'instant'});
    }
  }
},{wheelNavigation:false,landingFraming:true});
function render(){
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
catalog.setMode('disc');catalog.setItems(games,selected);render();
// A sticky stage consumes only its own finite scroll distance, then releases naturally.
// Fractional targets keep the 3D motion proportional to scroll, not one jump per wheel tick.
let priorProgress=null;
function updateScroll(){
  scrollFrame=0;
  if(!scrollDriven||catalog.dragging)return;
  const top=scrollRegion.getBoundingClientRect().top;
  const distance=scrollRegion.offsetHeight-pin.offsetHeight;
  if(distance<=0)return;
  const progress=Math.max(0,Math.min(1,-top/distance));
  if(progress===priorProgress)return;
  // Do not steal a manual selection above/below the scene when scrolling elsewhere.
  if(priorProgress===null&&top>0){priorProgress=0;return;}
  priorProgress=progress;
  const position=progress*lastIndex;
  fromScroll=true;
  const next=Math.round(position);
  if(next!==selected)catalog.select(next);
  fromScroll=false;
  if(!catalog.lost){catalog.target=position;catalog.request();}
}
function scheduleScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);}
function configureScroll(){
  scrollDriven=scrollMedia.matches&&lastIndex>0;
  scrollRegion.classList.toggle('is-scroll-driven',scrollDriven);
  priorProgress=null;
  if(scrollDriven)scheduleScroll();
  else if(scrollFrame){cancelAnimationFrame(scrollFrame);scrollFrame=0;}
}
window.addEventListener('scroll',scheduleScroll,{passive:true});
window.addEventListener('resize',scheduleScroll,{passive:true});
scrollMedia.addEventListener('change',configureScroll);
configureScroll();
