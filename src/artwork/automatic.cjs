const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const {CoverCentury,wrapRatio}=require('./cover-century.cjs');
const {IGDB}=require('./igdb.cjs');

const MAX_BYTES=12*1024*1024;
const portrait=(width,height)=>width>=180&&height>=240&&width/height>=.50&&width/height<=.90;
const normalized=title=>String(title||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const dataUrl=data=>'data:image/png;base64,'+data.toString('base64');
const portraitName=/^(?:library_600x900(?:_2x)?|library_capsule(?:_2x)?)\.(?:jpg|jpeg|png)$/i;
const digits=value=>/^\d+$/.test(String(value||''));

async function files(dir){
  try{return await fs.readdir(dir,{withFileTypes:true});}
  catch{return [];}
}
async function steamCoverPaths(roots,appId){
  if(!digits(appId))return [];
  const found=[];
  for(const root of roots){
    const cache=path.join(root,'appcache','librarycache');
    const names=['library_600x900_2x.jpg','library_600x900.jpg','library_600x900.png','library_capsule.jpg','library_capsule.png'];
    for(const name of names)found.push(path.join(cache,appId+'_'+name));
    const gameDir=path.join(cache,String(appId));
    for(const entry of await files(gameDir)){
      if(entry.isFile()&&portraitName.test(entry.name))found.push(path.join(gameDir,entry.name));
      // Newer Steam versions use content-hash directories.
      if(entry.isDirectory()&&/^[a-f0-9]{16,64}$/i.test(entry.name)){
        const folder=path.join(gameDir,entry.name);
        for(const child of await files(folder))if(child.isFile()&&portraitName.test(child.name))found.push(path.join(folder,child.name));
      }
    }
  }
  return [...new Set(found)];
}

async function boundedBody(response,limit=MAX_BYTES){
  if(!response.ok||Number(response.headers.get('content-length'))>limit)return null;
  if(!response.body)return null;
  const reader=response.body.getReader(),chunks=[];let total=0;
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      total+=value.byteLength;if(total>limit){await reader.cancel();return null;}
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks,total);
  }finally{reader.releaseLock();}
}
function allowedImage(url,provider){
  try{
    const u=new URL(url);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return false;
    if(provider==='igdb')return u.hostname==='images.igdb.com'&&u.pathname.startsWith('/igdb/image/upload/');
    if(provider==='cover-century')return u.hostname==='www.covercentury.com'&&u.pathname.startsWith('/covers/pc/');
    return provider==='steam'?['shared.fastly.steamstatic.com','cdn.cloudflare.steamstatic.com'].includes(u.hostname):
      u.hostname==='cdn.steamgriddb.com'||u.hostname.endsWith('.steamgriddb.com');
  }catch{return false;}
}

class AutomaticArtwork {
  constructor({directory,steamRoots=[],fetcher=globalThis.fetch,decode,apiKey='',fullCover,igdbCredentials=()=>({})}){
    this.directory=directory;this.steamRoots=steamRoots;this.fetcher=fetcher;this.decode=decode;this.apiKey=String(apiKey||'').trim();
    this.fullCover=fullCover??new CoverCentury({fetcher,readBody:boundedBody,normalized,download:(url,signal)=>this.getImage(url,'cover-century',wrapRatio,signal)});
    this.igdb=new IGDB({fetcher,readBody:boundedBody,normalized,credentials:igdbCredentials,download:url=>this.getImage(url,'igdb')});
    this.pending=new Map();this.queue=Promise.resolve();
  }
  cacheFile(id){return path.join(this.directory,crypto.createHash('sha256').update(id).digest('hex')+'.png');}
  async convert(data,valid=portrait){
    try{
      if(!data||data.length>MAX_BYTES)return null;
      const decoded=await this.decode(data);
      return decoded&&valid(decoded.width,decoded.height)&&decoded.png?.length<=MAX_BYTES?decoded:null;
    }catch{return null;}
  }
  async localSteam(game){
    let best=null;
    for(const file of await steamCoverPaths(this.steamRoots,game.appId)){
      try{
        const stat=await fs.stat(file);if(!stat.isFile()||stat.size>MAX_BYTES)continue;
        const candidate=await this.convert(await fs.readFile(file));
        if(candidate&&(!best||candidate.width*candidate.height>best.width*best.height))best=candidate;
      }catch{}
    }
    return best?.png||null;
  }
  async getImage(url,provider,valid=portrait,signal=AbortSignal.timeout(6000)){
    if(!allowedImage(url,provider))return null;
    try{
      const response=await this.fetcher(url,{signal,redirect:'error',...(provider==='cover-century'?{headers:{'User-Agent':'GameLauncher'}}:{})});
      if(!/^image\/(?:png|jpeg|jpg)(?:;|$)/i.test(response.headers.get('content-type')||''))return null;
      return (await this.convert(await boundedBody(response),valid))?.png||null;
    }catch{return null;}
  }
  async remoteSteam(game){
    if(!digits(game.appId))return null;
    const base='https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+game.appId+'/';
    for(const name of ['library_600x900_2x.jpg','library_600x900.jpg']){
      const art=await this.getImage(base+name,'steam');if(art)return art;
    }
    return null;
  }
  async sgdb(endpoint){
    const response=await this.fetcher('https://www.steamgriddb.com/api/v2/'+endpoint,{
      headers:{Authorization:'Bearer '+this.apiKey},signal:AbortSignal.timeout(6000),redirect:'error'
    });
    if(!response.ok)return [];
    const body=await boundedBody(response,2*1024*1024);
    if(!body)return [];
    const result=JSON.parse(body.toString('utf8'));
    return result.success&&Array.isArray(result.data)?result.data:[];
  }
  async steamGridDB(game){
    if(!this.apiKey)return null;
    try{
      let endpoint;
      if(game.provider==='steam'&&digits(game.appId))endpoint='grids/steam/'+game.appId;
      else{
        const title=normalized(game.title);
        if(!title)return null;
        const matches=(await this.sgdb('search/autocomplete/'+encodeURIComponent(game.title))).filter(g=>normalized(g.name)===title&&digits(g.id));
        if(matches.length!==1)return null; // Never guess a similarly named game.
        endpoint='grids/game/'+matches[0].id;
      }
      const candidates=(await this.sgdb(endpoint)).filter(g=>!g.nsfw&&!g.humor&&portrait(g.width,g.height)&&allowedImage(g.url,'sgdb'))
        .sort((a,b)=>(b.score||0)-(a.score||0)||b.width*b.height-a.width*a.height);
      for(const grid of candidates.slice(0,3)){
        const data=await this.getImage(grid.url,'sgdb');if(data)return data;
      }
    }catch{}
    return null;
  }
  async lookup(game,source='auto',force=false){
    if(source==='auto'||source==='cover-century'){
      try{
        if(force)this.fullCover.pages?.clear();
        const png=await this.fullCover.find(game);
        if(png)return {png,type:'wrap',provider:'Cover Century'};
      }catch{}
    }
    if((source==='auto'||source==='steam')&&game.provider==='steam'&&digits(game.appId)){
      // An explicit refresh tries the CDN first rather than the old Steam cache.
      const local=force?null:await this.localSteam(game);
      if(local)return {png:local,type:'front',provider:'Steam (local)'};
      const remote=await this.remoteSteam(game);
      if(remote)return {png:remote,type:'front',provider:'Steam'};
      if(force){const fallback=await this.localSteam(game);if(fallback)return {png:fallback,type:'front',provider:'Steam (local)'};}
    }
    if(source==='auto'||source==='steamgriddb'){
      const png=await this.steamGridDB(game);
      if(png)return {png,type:'front',provider:'SteamGridDB'};
    }
    if(source==='auto'||source==='igdb'){
      const png=await this.igdb.find(game);
      if(png)return {png,type:'front',provider:'IGDB'};
    }
    return null;
  }
  async cached(file,type,metadata={}){
    try{
      const data=await fs.readFile(file);
      if(data.length<=MAX_BYTES)return {type,dataUrl:dataUrl(data),provider:metadata.provider||'Caché local',updatedAt:metadata.updatedAt||new Date((await fs.stat(file)).mtimeMs).toISOString()};
    }catch{}
    return null;
  }
  async save(file,data){
    await fs.mkdir(this.directory,{recursive:true});
    await fs.writeFile(file+'.tmp',data);await fs.rename(file+'.tmp',file);
  }
  async metadata(id){
    try{return JSON.parse(await fs.readFile(this.cacheFile(id)+'.json','utf8'));}
    catch{return null;}
  }
  async read(id){
    const file=this.cacheFile(id),wrap=file.replace(/\.png$/,'.wrap.png'),meta=await this.metadata(id);
    if(meta?.type==='front'||meta?.type==='wrap'){
      const result=await this.cached(meta.type==='wrap'?wrap:file,meta.type,meta);
      if(result)return result;
    }
    return await this.cached(wrap,'wrap')||await this.cached(file,'front');
  }
  async checkedRecently(file){
    try{return Number(await fs.readFile(file,'utf8'))>Date.now();}
    catch{return false;}
  }
  async store(id,result){
    const file=this.cacheFile(id),updatedAt=new Date().toISOString();
    await this.save(result.type==='wrap'?file.replace(/\.png$/,'.wrap.png'):file,result.png);
    await this.save(file+'.json',JSON.stringify({type:result.type,provider:result.provider,updatedAt}));
    return {type:result.type,provider:result.provider,updatedAt,dataUrl:dataUrl(result.png)};
  }
  enqueue(id,fn){
    const task=this.queue.then(fn).finally(()=>{if(this.pending.get(id)===task)this.pending.delete(id);});
    this.pending.set(id,task);this.queue=task.catch(()=>{});return task;
  }
  async find(game,{source='auto',enabled=true}={}){
    const file=this.cacheFile(game.id),old=await this.read(game.id),meta=await this.metadata(game.id);
    // Existing downloads never expire. Migrate old fronts once if they were
    // created before the full-wrap lookup was introduced.
    if(!enabled||old&&(meta||old.type==='wrap'||await fs.stat(file+'.wrap-check').then(()=>true).catch(()=>false)))return old;
    if(this.pending.has(game.id))return this.pending.get(game.id);
    if(await this.checkedRecently(file+'.miss')&&!old)return null;
    if(this.pending.has(game.id))return this.pending.get(game.id);
    return this.enqueue(game.id,async()=>{
      const result=await this.lookup(game,source);
      if(result)return this.store(game.id,result);
      if(old){await this.save(file+'.json',JSON.stringify({type:old.type,provider:old.provider,updatedAt:old.updatedAt}));return old;}
      await this.save(file+'.miss',String(Date.now()+15*60*1000));return null;
    }).catch(()=>old);
  }
  async refresh(game,source='auto'){
    // Explicit requests are serialized with background downloads. A failed
    // search never removes the previous image or a custom override.
    return this.enqueue(game.id,async()=>{
      const previous=await this.read(game.id);
      const result=await this.lookup(game,source,true);
      if(!result)return {updated:false,artwork:previous};
      const artwork=await this.store(game.id,result);
      await fs.rm(this.cacheFile(game.id)+'.miss',{force:true});
      return {updated:true,artwork};
    });
  }
}
module.exports={AutomaticArtwork,steamCoverPaths,portrait,normalized,allowedImage,boundedBody};
