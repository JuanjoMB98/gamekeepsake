const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const {boundedBody,normalized}=require('../artwork/automatic.cjs');
const {IGDB}=require('../artwork/igdb.cjs');

const MAX_JSON=2*1024*1024,MAX_IMAGE=5*1024*1024,MAX_CACHE=8*1024*1024;
const arr=value=>Array.isArray(value)?value:[];
function clean(value,max=240){
  if(typeof value!=='string')return '';
  return value.replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/g,entity=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&nbsp;':' '})[entity]).replace(/\s+/g,' ').trim().slice(0,max);
}
const names=values=>[...new Set(arr(values).map(v=>clean(typeof v==='string'?v:v?.name??v?.description)).filter(Boolean))].slice(0,12);
function screenshotUrl(value,source){
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.port||u.username||u.password)return null;
    if(source==='IGDB')return u.hostname==='images.igdb.com'&&/^\/igdb\/image\/upload\/t_screenshot_big\/[\w-]+\.jpg$/.test(u.pathname)?u.href:null;
    return ['shared.fastly.steamstatic.com','cdn.cloudflare.steamstatic.com','cdn.akamai.steamstatic.com','cdn.steamstatic.com','shared.akamai.steamstatic.com','shared.cloudflare.steamstatic.com'].includes(u.hostname)&&/^\/(?:store_item_assets\/steam\/apps|steam\/apps)\/\d+\/(?:[a-f0-9]+\/)?ss_[\w.-]+\.(?:jpg|jpeg|png)$/i.test(u.pathname)?u.href:null;
  }catch{return null;}
}
function steamDetails(data){
  if(!data||typeof data!=='object')return null;
  const categories=arr(data.categories),ids=new Set(categories.map(c=>c.id));
  const modes=[];
  for(const [id,label] of [[2,'Un jugador'],[1,'Multijugador'],[9,'Cooperativo'],[38,'Cooperativo en línea'],[39,'Cooperativo local'],[36,'JcJ en línea'],[37,'JcJ local']])if(ids.has(id))modes.push(label);
  const rating=Number(data.metacritic?.score);
  return {source:'Steam',description:clean(data.short_description,4000),release:clean(data.release_date?.date),developers:names(data.developers),publishers:names(data.publishers),genres:names(data.genres),modes,controller:data.controller_support==='full'||ids.has(28)?'Completa':data.controller_support==='partial'||ids.has(18)?'Parcial':'',rating:rating>0&&rating<=100?{value:rating,label:'Metacritic'}:null,images:arr(data.screenshots).map(s=>s.path_full||s.path_thumbnail)};
}
function igdbDetails(data){
  const companies=arr(data.involved_companies),rating=Number(data.total_rating),timestamp=Number(data.first_release_date);
  const release=timestamp>0&&timestamp<253402300800?new Date(timestamp*1000).toISOString().slice(0,10):'';
  return {source:'IGDB',description:clean(data.summary,4000),release,developers:names(companies.filter(c=>c.developer).map(c=>c.company)),publishers:names(companies.filter(c=>c.publisher).map(c=>c.company)),genres:names(data.genres),modes:names(data.game_modes),controller:'',rating:rating>0&&rating<=100?{value:Math.round(rating),label:'IGDB'}:null,images:arr(data.screenshots).filter(s=>/^[\w-]+$/.test(s.image_id||'')).map(s=>'https://images.igdb.com/igdb/image/upload/t_screenshot_big/'+s.image_id+'.jpg')};
}
class GameInfo{
  constructor({directory,fetcher=globalThis.fetch,decode,credentials=()=>({})}){
    Object.assign(this,{directory,fetcher,decode,credentials});
    this.igdb=new IGDB({fetcher,readBody:boundedBody,normalized,credentials});
    this.pending=new Map();this.queue=Promise.resolve();
  }
  file(id){return path.join(this.directory,crypto.createHash('sha256').update(id).digest('hex')+'.json');}
  async read(id){
    try{
      const file=this.file(id);if((await fs.stat(file)).size>MAX_CACHE)return null;
      const record=JSON.parse(await fs.readFile(file,'utf8'));
      return record.version===1?record:null;
    }catch{return null;}
  }
  async save(id,record){
    await fs.mkdir(this.directory,{recursive:true});
    const file=this.file(id),json=JSON.stringify({version:1,...record});
    if(Buffer.byteLength(json)>MAX_CACHE)throw Error('Ficha demasiado grande.');
    await fs.writeFile(file+'.tmp',json);await fs.rename(file+'.tmp',file);
  }
  async steam(game){
    if(game.provider!=='steam'||!/^\d+$/.test(game.appId||''))return null;
    try{
      const response=await this.fetcher('https://store.steampowered.com/api/appdetails?'+new URLSearchParams({appids:game.appId,l:'spanish',cc:'es'}),{redirect:'error',signal:AbortSignal.timeout(6000)});
      const bytes=await boundedBody(response,MAX_JSON);if(!bytes)return null;
      const entry=JSON.parse(bytes.toString('utf8'))[game.appId];
      if(!entry?.success||String(entry.data?.steam_appid)!==String(game.appId))return null;
      return steamDetails(entry.data);
    }catch{return null;}
  }
  async fromIGDB(game){
    const {clientId,secret}=this.credentials(),title=clean(game.title);
    if(!clientId||!secret||!title)return null;
    try{
      const token=await this.igdb.access(clientId,secret);
      const fields='name,platforms,summary,first_release_date,genres.name,game_modes.name,involved_companies.developer,involved_companies.publisher,involved_companies.company.name,total_rating,screenshots.image_id';
      const result=await this.igdb.json('https://api.igdb.com/v4/games',{method:'POST',headers:{'Client-ID':clientId,Authorization:'Bearer '+token,'Content-Type':'text/plain'},body:'search '+JSON.stringify(title)+'; fields '+fields+'; where platforms = (6); limit 30;'});
      const matches=arr(result).filter(g=>g.platforms?.includes(6)&&normalized(g.name)===normalized(title));
      return matches.length===1?igdbDetails(matches[0]):null;
    }catch{return null;}
  }
  async screenshot(url,source){
    const safe=screenshotUrl(url,source);if(!safe)return null;
    try{
      const response=await this.fetcher(safe,{redirect:'error',signal:AbortSignal.timeout(6000)});
      if(!/^image\/(?:png|jpeg|jpg)(?:;|$)/i.test(response.headers.get('content-type')||''))return null;
      const bytes=await boundedBody(response,MAX_IMAGE);if(!bytes)return null;
      const image=await this.decode(bytes);
      if(!image||image.length>1024*1024)return null;
      return 'data:image/jpeg;base64,'+image.toString('base64');
    }catch{return null;}
  }
  async get(game,force=false){
    const old=await this.read(game.id);
    if(!force&&old?.info)return {info:old.info,cached:true};
    if(!force&&old?.retryAfter>Date.now())return {info:null,cached:true};
    if(this.pending.has(game.id))return this.pending.get(game.id);
    const task=this.queue.then(async()=>{
      const result=await this.steam(game)||await this.fromIGDB(game);
      if(!result){
        if(!old?.info)await this.save(game.id,{retryAfter:Date.now()+15*60*1000});
        return {info:old?.info||null,cached:!!old?.info,failed:true};
      }
      const {images,...details}=result;
      const screenshots=(await Promise.all([...new Set(images)].slice(0,4).map(url=>this.screenshot(url,result.source)))).filter(Boolean);
      const info={...details,screenshots,updatedAt:new Date().toISOString()};
      // A transient image failure must not discard a previously downloaded gallery.
      if(!screenshots.length&&old?.info?.source===info.source)info.screenshots=old.info.screenshots||[];
      await this.save(game.id,{info});
      return {info,cached:false};
    }).catch(()=>({info:old?.info||null,cached:!!old?.info,failed:true})).finally(()=>this.pending.delete(game.id));
    this.pending.set(game.id,task);this.queue=task.catch(()=>{});return task;
  }
}
module.exports={GameInfo,steamDetails,igdbDetails,screenshotUrl};
