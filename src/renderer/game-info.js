const $=id=>document.getElementById(id);
export class GameInfoPanel{
  constructor(api,{getGame,onClose}){
    Object.assign(this,{api,getGame,onClose});
    this.panel=$('game-info');this.opened=false;this.id=null;this.request=0;
    $('info-close').onclick=()=>this.close();
    $('info-refresh').onclick=()=>this.load(true);
  }
  toggle(){this.opened?this.close():this.open();}
  open(){
    if(!this.getGame()||!this.api?.getGameInfo)return;
    this.opened=true;this.panel.hidden=false;this.panel.inert=false;
    document.body.classList.add('info-open');
    $('info-toggle').setAttribute('aria-expanded','true');
    $('info-toggle').textContent='× Información';
    $('tv-info-label').textContent='Cerrar ficha';
    this.sync();
    $('stage').focus({preventScroll:true});
  }
  close(){
    if(!this.opened)return;
    this.opened=false;this.request++;this.id=null;
    this.panel.inert=true;this.panel.hidden=true;document.body.classList.remove('info-open');
    $('info-toggle').setAttribute('aria-expanded','false');$('info-toggle').textContent='ⓘ Información';
    $('tv-info-label').textContent='Información';this.onClose?.();
  }
  sync(){
    if(!this.opened)return;
    const game=this.getGame();if(!game){this.close();return;}
    if(game.id!==this.id){this.id=game.id;this.load(false);}
    else $('info-title').textContent=game.title;
  }
  async load(force){
    const game=this.getGame();if(!this.opened||!game)return;
    const request=++this.request;
    this.id=game.id;$('info-title').textContent=game.title;
    $('info-platform').textContent=game.provider==='steam'?'Steam · Instalado':'Local · Instalado';
    if(!force){
      $('info-content').hidden=true;$('info-source').textContent='';$('info-scroll').scrollTop=0;
      $('info-facts').replaceChildren();$('info-screenshots').replaceChildren();$('info-genres').replaceChildren();
    }
    $('info-message').textContent=force?'Actualizando ficha…':'Consultando información…';
    $('info-refresh').disabled=true;
    try{
      const data=await this.api.getGameInfo(game.id,force);
      if(!this.opened||request!==this.request)return;
      this.render(data);
    }catch{
      if(request===this.request&&this.opened)$('info-message').textContent='No se ha podido consultar la información. Puedes reintentar.';
    }finally{if(request===this.request)$('info-refresh').disabled=false;}
  }
  render({info,cached,failed}){
    $('info-message').textContent=info?(failed?'No se pudo actualizar. Se conserva la ficha guardada.':''):'No hay información adicional disponible. Prueba a actualizar o configura IGDB en Opciones.';
    $('info-message').hidden=false;
    if(!info){$('info-content').hidden=true;return;}
    $('info-content').hidden=false;
    $('info-description').textContent=info.description||'';
    $('info-description').hidden=!info.description;
    const tags=$('info-genres');tags.replaceChildren();
    for(const genre of info.genres||[]){const tag=document.createElement('span');tag.textContent=genre;tags.append(tag);}
    tags.hidden=!tags.children.length;
    const facts=$('info-facts');facts.replaceChildren();
    const fact=(label,value)=>{if(!value)return;const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;row.append(dt,dd);facts.append(row);};
    let date=info.release;
    if(/^\d{4}-\d{2}-\d{2}$/.test(date||''))date=new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
    fact('Lanzamiento',date);fact('Desarrollador',info.developers?.join(', '));fact('Distribuidor',info.publishers?.join(', '));fact('Modos de juego',info.modes?.join(' · '));fact('Compatibilidad con mando',info.controller);fact('Valoración',info.rating?info.rating.value+' / 100 · '+info.rating.label:'');
    facts.hidden=!facts.children.length;
    const gallery=$('info-screenshots');gallery.replaceChildren();
    for(const [index,source] of (info.screenshots||[]).entries()){
      if(typeof source!=='string'||!source.startsWith('data:image/jpeg;base64,'))continue;
      const image=document.createElement('img');image.src=source;image.alt='Captura '+(index+1)+' de '+$('info-title').textContent;gallery.append(image);
    }
    $('info-gallery').hidden=!gallery.children.length;
    const dateSaved=info.updatedAt?new Date(info.updatedAt).toLocaleDateString('es-ES'):'';
    $('info-source').textContent=info.source+(cached?' · Guardada':'')+(dateSaved?' · '+dateSaved:'');
  }
  scroll(direction){$('info-scroll').scrollBy({top:direction*Math.max(100,$('info-scroll').clientHeight*.4),behavior:'smooth'});}
}
