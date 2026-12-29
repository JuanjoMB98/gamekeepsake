const $=id=>document.getElementById(id);
const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(className)node.className=className;return node;};
const button=(text,action)=>{const node=el('button',text);node.type='button';node.onclick=action;return node;};
const matches=(game,query)=>game.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
export class SettingsPanel{
  constructor(api,{games,selection,view,setView,onLibrary,onArtwork,onAutoChange,onClose}){
    Object.assign(this,{api,games,selection,view,setView,onLibrary,onArtwork,onAutoChange,onClose});
    this.dialog=$('settings-dialog');this.section='general';this.assetId=null;this.request=0;this.busy=false;
    this.tabs=[...this.dialog.querySelectorAll('[data-section]')];
    this.tabs.forEach(tab=>tab.onclick=()=>this.show(tab.dataset.section));
    $('settings-close').onclick=()=>this.dialog.close();
    this.dialog.addEventListener('close',()=>{this.request++;this.onClose?.();});
    $('settings-auto').onchange=()=>this.run(async()=>{this.info=await this.api.setAutoDownload($('settings-auto').checked);this.renderGeneral();this.onAutoChange?.();},()=>this.renderGeneral());
    $('settings-view').onchange=()=>this.setView($('settings-view').value);
    $('sgdb-form').onsubmit=event=>{event.preventDefault();this.run(async()=>{
      const key=$('sgdb-key').value;if(!key.trim())throw Error('Introduce una API key.');
      this.info=await this.api.saveCredentials('steamgriddb',{sgdb:key});$('sgdb-key').value='';this.renderGeneral();this.status(this.info.sessionOnly?'Clave activa durante esta sesión.':'Clave guardada.');
    });};
    $('igdb-form').onsubmit=event=>{event.preventDefault();this.run(async()=>{
      const id=$('igdb-id').value,secret=$('igdb-secret').value;if(!id.trim()||!secret.trim())throw Error('Introduce el Client ID y el secreto.');
      this.info=await this.api.saveCredentials('igdb',{igdbId:id,igdbSecret:secret});$('igdb-id').value=$('igdb-secret').value='';this.renderGeneral();this.status(this.info.sessionOnly?'Credenciales activas durante esta sesión.':'Credenciales guardadas.');
    });};
    $('steam-add').onclick=()=>this.run(async()=>this.acceptRoots(await this.api.addSteamRoot()));
    $('settings-add').onclick=()=>this.run(async()=>this.acceptLibrary(await this.api.add()));
    $('games-search').oninput=()=>this.renderGames();
    $('assets-search').oninput=()=>this.renderAssetsList();
    $('asset-refresh').onclick=()=>this.run(async()=>{
      const id=this.assetId,source=$('asset-source').value;if(!id)return;
      this.status('Buscando imágenes…');
      const data=await this.api.refreshArtwork(id,source);this.acceptAssets(id,data);
      this.status(data.updated?(data.case?'Descarga actualizada; se conserva tu carátula personalizada.':'Carátula descargada y guardada.'):'No se encontró una imagen compatible. Se conserva el recurso anterior.');
    });
    for(const kind of ['case','disc']){
      $(kind+'-change').onclick=()=>this.run(async()=>{
        const id=this.assetId;if(!id)return;
        await this.api.setArtwork(id,kind);
        this.acceptAssets(id,await this.api.inspectAssets(id));
      });
      $(kind+'-reset').onclick=()=>this.run(async()=>{
        const id=this.assetId;if(!id)return;
        this.acceptAssets(id,await this.api.resetArtwork(id,kind));
      });
    }
  }
  status(message=''){$('settings-status').textContent=message;}
  async run(fn,onError){
    if(this.busy||!this.api)return;
    this.busy=true;this.dialog.setAttribute('aria-busy','true');this.status('');
    const buttons=[...this.dialog.querySelectorAll('button:not(:disabled)')].filter(b=>!b.dataset.section&&b.id!=='settings-close');
    buttons.forEach(b=>b.disabled=true);
    try{await fn();}catch(error){this.status(error.message||String(error));onError?.();}
    finally{this.busy=false;this.dialog.removeAttribute('aria-busy');buttons.forEach(b=>b.disabled=false);}
  }
  async open(section='general',id=this.selection()){
    if(!this.api)return;
    this.assetId=id||this.games()[0]?.id||null;
    if(!this.dialog.open)this.dialog.showModal();
    this.show(section);this.status('');
    try{this.info=await this.api.settings();this.renderGeneral();this.renderRoots();}
    catch(error){this.status(error.message);}
  }
  show(section){
    this.section=section;$('settings-title').textContent={general:'General',games:'Juegos',assets:'Assets'}[section];
    for(const tab of this.tabs)tab.setAttribute('aria-current',tab.dataset.section===section?'page':'false');
    for(const panel of this.dialog.querySelectorAll('[data-panel]'))panel.hidden=panel.dataset.panel!==section;
    if(section==='general')this.renderGeneral();
    if(section==='games'){this.renderRoots();this.renderGames();}
    if(section==='assets'){this.renderAssetsList();this.loadAsset(this.assetId||this.games()[0]?.id);}
  }
  renderGeneral(){
    $('settings-view').value=this.view();
    if(!this.info)return;
    $('settings-auto').checked=this.info.autoDownload;
    $('sgdb-state').textContent=this.info.credentials.sgdb?'Configurada':'Sin configurar';
    $('igdb-state').textContent=this.info.credentials.igdb?'Configurada':'Sin configurar';
  }
  acceptRoots(result){this.info=result.settings;this.acceptLibrary(result.library);this.renderRoots();}
  acceptLibrary(result){
    this.onLibrary(result);this.renderGames();this.renderAssetsList();
    if(!this.games().some(g=>g.id===this.assetId))this.assetId=this.games()[0]?.id||null;
    if(this.section==='assets')this.loadAsset(this.assetId);
  }
  renderRoots(){
    const list=$('steam-paths');list.replaceChildren();
    if(!this.info)return;
    const roots=[...this.info.defaultSteamRoots.map(root=>({root,custom:false})),...this.info.steamRoots.map(root=>({root,custom:true}))];
    if(!roots.length)list.append(el('div','No hay rutas configuradas.','setting-row'));
    for(const {root,custom} of roots){
      const row=el('div',null,'setting-row'),span=el('span',null,'game-path');span.textContent=root;row.append(span);
      if(custom)row.append(button('Quitar',()=>this.run(async()=>this.acceptRoots(await this.api.removeSteamRoot(root)))));
      else row.append(el('small','Automática','source-state'));
      list.append(row);
    }
  }
  renderGames(){
    const list=$('games-list'),query=$('games-search').value;list.replaceChildren();
    for(const game of this.games().filter(g=>matches(g,query))){
      const row=el('div',null,'game-row');
      row.append(el('strong',game.title),el('span',game.executable||game.installDirectory||'Steam','game-path'));
      if(game.provider==='manual'){
        const actions=el('div',null,'game-actions');
        const name=el('input');name.value=game.title;name.setAttribute('aria-label','Nombre de '+game.title);name.maxLength=240;
        actions.append(name,button('Guardar nombre',()=>this.run(async()=>this.acceptLibrary(await this.api.edit(game.id,name.value,false)))),button('Cambiar ruta',()=>this.run(async()=>this.acceptLibrary(await this.api.edit(game.id,name.value,true)))),button('Quitar',()=>this.run(async()=>this.acceptLibrary(await this.api.remove(game.id)))));
        row.append(actions);
      }else row.append(el('small','Steam · Detección automática','source-state'));
      list.append(row);
    }
    if(!list.children.length)list.append(el('div','No hay juegos para mostrar.','setting-row'));
  }
  renderAssetsList(){
    const list=$('assets-list'),query=$('assets-search').value;list.replaceChildren();
    for(const game of this.games().filter(g=>matches(g,query))){
      const item=button(game.title,()=>this.loadAsset(game.id));
      item.setAttribute('aria-current',String(game.id===this.assetId));list.append(item);
    }
    if(!list.children.length)list.append(el('p','Sin resultados.','asset-note'));
  }
  async loadAsset(id){
    const game=this.games().find(g=>g.id===id);this.assetId=game?.id||null;const request=++this.request;
    this.renderAssetsList();$('asset-title').textContent=game?.title||'Selecciona un juego';$('asset-detail').hidden=true;
    if(!game)return;
    try{const data=await this.api.inspectAssets(id);if(request===this.request&&this.dialog.open)this.renderAssets(data);}
    catch(error){if(request===this.request)this.status(error.message);}
  }
  acceptAssets(id,data){
    this.onArtwork(id,'case',data.case||data.automatic||null);
    this.onArtwork(id,'disc',data.disc||data.derivedDisc||null);
    if(this.assetId===id&&this.dialog.open){this.request++;this.renderAssets(data);}
  }
  preview(id,source){
    const area=$(id);area.replaceChildren();
    if(source){const image=el('img');image.src=typeof source==='string'?source:source.dataUrl;image.alt='Vista previa del recurso';area.append(image);}
    else area.textContent='Sin imagen';
  }
  renderAssets(data){
    $('asset-detail').hidden=false;
    $('asset-source').value=data.source||'auto';
    const current=data.case||data.automatic;
    this.preview('case-preview',current);this.preview('disc-preview',data.disc||data.derivedDisc);
    $('case-state').textContent=data.case?'PNG personalizado':data.automatic?data.automatic.provider+' · '+(data.automatic.type==='wrap'?'Completa':'Frontal')+' · Guardada':'Sin carátula guardada';
    $('disc-state').textContent=data.disc?'PNG personalizado':data.derivedDisc?'Automático · Desde la carátula':'Sin imagen guardada';
    $('case-reset').hidden=!data.case;$('disc-reset').hidden=!data.disc;
    const date=data.automatic?.updatedAt?new Date(data.automatic.updatedAt).toLocaleString('es-ES'):'';
    $('asset-info').textContent=(data.case&&data.automatic?'Descarga automática en caché: '+data.automatic.provider+'. ':'')+(date?'Última descarga: '+date+'. ':'')+'Los PNG personalizados tienen prioridad. El disco usa la portada automáticamente si no se ha asignado un PNG cuadrado personalizado.';
  }
  gamepad(action){
    if(action==='back'||action==='menu'){this.dialog.close();return;}
    const focusable=[...this.dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')].filter(e=>e.getClientRects().length);
    if(!focusable.length)return;
    const i=focusable.indexOf(document.activeElement);
    if(action==='up'||action==='previous')focusable[i<0?focusable.length-1:(i-1+focusable.length)%focusable.length].focus();
    if(action==='down'||action==='next')focusable[(i+1)%focusable.length].focus();
    if(action==='confirm'&&document.activeElement?.tagName==='BUTTON')document.activeElement.click();
    else if(action==='confirm'&&document.activeElement?.type==='checkbox')document.activeElement.click();
    else if(action==='confirm'&&document.activeElement?.tagName==='SELECT'){const select=document.activeElement;select.selectedIndex=(select.selectedIndex+1)%select.options.length;select.dispatchEvent(new Event('change',{bubbles:true}));}
  }
}
