const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const {CoverCentury,wrapRatio}=require('./cover-century.cjs');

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
    if(provider==='cover-century')return u.hostname==='www.covercentury.com'&&u.pathname.startsWith('/covers/pc/');
    return provider==='steam'?['shared.fastly.steamstatic.com','cdn.cloudflare.steamstatic.com'].includes(u.hostname):
      u.hostname==='cdn.steamgriddb.com'||u.hostname.endsWith('.steamgriddb.com');
  }catch{return false;}
}

class AutomaticArtwork {
  constructor({directory,steamRoots=[],fetcher=globalThis.fetch,decode,apiKey='',fullCover}){
    this.directory=directory;this.steamRoots=steamRoots;this.fetcher=fetcher;this.decode=decode;this.apiKey=String(apiKey||'').trim();
    this.fullCover=fullCover??new CoverCentury({fetcher,readBody:boundedBody,normalized,download:(url,signal)=>this.getImage(url,'cover-century',wrapRatio,signal)});
    this.pending=new Map();this.missing=new Map();this.queue=Promise.resolve();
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
  async lookup(game){
    if(game.provider==='steam'&&digits(game.appId)){
      const local=await this.localSteam(game);
      if(local)return {png:local,provider:'Steam (local)'};
      const remote=await this.remoteSteam(game);
      if(remote)return {png:remote,provider:'Steam'};
    }
    const grid=await this.steamGridDB(game);
    return grid?{png:grid,provider:'SteamGridDB'}:null;
  }
  async cached(file,type){
    try{
      const data=await fs.readFile(file);
      if(data.length<=MAX_BYTES)return {type,dataUrl:dataUrl(data),provider:'Caché local'};
    }catch{}
    return null;
  }
  async save(file,data){
    await fs.mkdir(this.directory,{recursive:true});
    await fs.writeFile(file+'.tmp',data);await fs.rename(file+'.tmp',file);
  }
  async checkedRecently(file){
    try{return Number(await fs.readFile(file,'utf8'))>Date.now();}
    catch{return false;}
  }
  async find(game){
    // Separate cache keys let existing Steam fronts upgrade to complete wraps.
    const frontFile=this.cacheFile(game.id),wrapFile=frontFile.replace(/\.png$/,'.wrap.png'),checked=frontFile+'.wrap-check';
    const wrap=await this.cached(wrapFile,'wrap');
    if(wrap)return wrap;
    const front=await this.cached(frontFile,'front');
    if(await this.checkedRecently(checked)&&front)return front;
    if((this.missing.get(game.id)||0)>Date.now())return front;
    if(this.pending.has(game.id))return this.pending.get(game.id);
    const task=this.queue.then(async()=>{
      if(!await this.checkedRecently(checked)){
        let full=null,delay=24*60*60*1000;
        try{full=await this.fullCover.find(game);}
        catch{delay=15*60*1000;}
        if(full){
          await this.save(wrapFile,full).catch(()=>{});
          return {type:'wrap',dataUrl:dataUrl(full),provider:'Cover Century'};
        }
        await this.save(checked,String(Date.now()+delay)).catch(()=>{});
      }
      if(front)return front;
      const result=await this.lookup(game);
      if(!result){this.missing.set(game.id,Date.now()+15*60*1000);return null;}
      await this.save(frontFile,result.png).catch(()=>{});
      return {type:'front',dataUrl:dataUrl(result.png),provider:result.provider};
    }).catch(()=>front).finally(()=>this.pending.delete(game.id));
    this.pending.set(game.id,task);this.queue=task;
    return task;
  }
}
module.exports={AutomaticArtwork,steamCoverPaths,portrait,normalized,allowedImage};
