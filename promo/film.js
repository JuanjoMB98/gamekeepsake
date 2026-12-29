import {Catalog} from '../src/renderer/catalog.js';
import {demoGames} from '../website/demo-art.js';
const $=id=>document.getElementById(id);
const catalog=new Catalog($('stage'),()=>{},{wheelNavigation:false});
const games=demoGames();
catalog.request=()=>{}; // Explicit clock: every frame is rendered, never a screen recording.
if(catalog.pending)cancelAnimationFrame(catalog.pending);catalog.pending=0;
catalog.visible=true;catalog.setMode('case');catalog.setItems(games,2);catalog.resize();
if(catalog.lost)throw new Error('Film needs WebGL');
const ease=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p);};
function mix(a,b,p){return a+(b-a)*ease(p)}
let mode='case';
function scene(t){
 let title,sub,sel=2,pos=2,flip=0,inspect=0,scale=1,stageY=0,tv=0,end=0,kind='case',titleAlpha=1;
 if(t<4.2){
  title=t<2.1?'Digital games.':'Physical feeling.';
  sub='A game launcher for collectors';
  flip=mix(-.78,0,t/2.1);pos=2;scale=mix(1.13,1,t/3.2);
  titleAlpha=Math.min(1,.15+t*5,Math.abs(t-2.1)*12+.25);
 }else if(t<8.5){
  title='Make your collection yours.';sub='One library. More artwork.';
  pos=t<6.2?mix(2,1,(t-4.2)/1.4):mix(1,2,(t-6.2)/1.5);sel=Math.round(pos);
 }else if(t<13){
  title='More than a cover.';sub=t<10.35?'Front':t<11.15?'Spine':'Back';
  flip=mix(0,Math.PI,(t-8.8)/2.6);scale=mix(1,1.14,(t-8.5)/1.2);
 }else if(t<17.5){
  title='Your games. Your format.';sub='Switch from cases to discs.';
  kind='disc';pos=mix(2,3,(t-14.4)/1.6);sel=Math.round(pos);inspect=mix(-.25,.25,(t-13)/4.5);
 }else if(t<21){
  title='From desk to sofa.';sub='';tv=ease((t-17.5)/.5);scale=mix(1,.92,(t-17.5)/.8);pos=2;inspect=.19*Math.sin(t*2);
 }else{
  title='From desk to sofa.';sub='';pos=2;tv=1;end=ease((t-21)/.35);
 }
 if(mode!==kind){catalog.setMode(kind);mode=kind;catalog.findObjects();}
 catalog.index=sel;catalog.position=catalog.target=pos;catalog.flip=flip;catalog.inspection.pad.x=inspect;
 // The archived renderer uses reduced motion for direct, frame-accurate pose updates.
 catalog.dragging=true;catalog.frame(t*1000+1000);
 $('headline').textContent=title;$('headline').style.opacity=titleAlpha;
 $('sub').textContent=sub;$('stage').style.transform='scale('+scale+') translateY('+stageY+'px)';
 $('tvbar').style.opacity=tv;$('end').style.opacity=end;
}
window.renderFrame=scene;scene(0);
window.filmReady=true;
