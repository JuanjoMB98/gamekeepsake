const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {GameInfo,screenshotUrl}=require('../src/metadata/game-info.cjs');
const game={id:'steam:42',provider:'steam',appId:'42',title:'Aurora'};
const image='https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/42/ss_abc.jpg';
const steamResponse=()=>new Response(JSON.stringify({'42':{success:true,data:{steam_appid:42,short_description:'Una <b>aventura</b> &amp; más.',release_date:{date:'12 dic 2026'},developers:['Studio'],publishers:['Publisher'],genres:[{description:'Aventura'}],categories:[{id:2},{id:28},{id:39}],metacritic:{score:82},screenshots:[{path_full:image},{path_full:'https://example.com/evil.jpg'}]}}}));
async function folder(t){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'game-info-'));t.after(()=>fs.rm(directory,{force:true,recursive:true}));return directory;}
test('Steam info and screenshot are persisted, no network on reopen or restart, and failed refresh preserves cache',async t=>{
  const directory=await folder(t),calls=[];
  const fetcher=async url=>{calls.push(url);return url===image?new Response(Buffer.from('jpeg'),{headers:{'content-type':'image/jpeg'}}):steamResponse();};
  const info=new GameInfo({directory,fetcher,decode:b=>b});
  const first=await info.get(game);assert.equal(first.cached,false);assert.equal(first.info.description,'Una aventura & más.');assert.equal(first.info.controller,'Completa');assert.deepEqual(first.info.modes,['Un jugador','Cooperativo local']);
  assert.equal(first.info.screenshots.length,1);assert.equal(calls.length,2);
  assert.equal((await info.get(game)).cached,true);assert.equal(calls.length,2);
  const restarted=new GameInfo({directory,fetcher:async()=>{calls.push('failed');throw Error('offline');},decode:b=>b});
  assert.deepEqual((await restarted.get(game)).info,first.info);assert.equal(calls.length,2);
  const refreshed=await restarted.get(game,true);assert.equal(refreshed.failed,true);assert.deepEqual(refreshed.info,first.info);
});
test('failed lookups are temporarily cached and manual refresh bypasses them',async t=>{
  const directory=await folder(t);let calls=0;
  const service=new GameInfo({directory,fetcher:async()=>{calls++;return new Response('',{status:503});}});
  assert.equal((await service.get(game)).info,null);assert.equal((await service.get(game)).cached,true);assert.equal(calls,1);
  await service.get(game,true);assert.equal(calls,2);
});
test('manual game uses IGDB exact PC match and never leaks token to image CDN',async t=>{
  const directory=await folder(t),calls=[];
  const service=new GameInfo({directory,credentials:()=>({clientId:'client',secret:'secret'}),decode:b=>b,fetcher:async(url,options)=>{
    calls.push({url,options});
    if(url.includes('id.twitch.tv'))return new Response(JSON.stringify({access_token:'token',expires_in:3600}));
    if(url.includes('api.igdb.com'))return new Response(JSON.stringify([{name:'Aurora',platforms:[6],summary:'An adventure',genres:[{name:'Adventure'}],game_modes:[{name:'Single player'}],involved_companies:[{developer:true,company:{name:'Studio'}}],screenshots:[{image_id:'abc'}],total_rating:82}]));
    return new Response(Buffer.from('jpeg'),{headers:{'content-type':'image/jpeg'}});
  }});
  const result=await service.get({id:'manual:1',title:'Aurora',provider:'manual'});
  assert.equal(result.info.source,'IGDB');assert.equal(result.info.developers[0],'Studio');assert.equal(result.info.screenshots.length,1);assert.equal(calls.length,3);assert.equal(calls[2].options.headers,undefined);
});
test('rejects unauthorized screenshot hosts, paths and credentials',()=>{
  assert.equal(screenshotUrl(image,'Steam'),image);
  assert.equal(screenshotUrl('https://shared.fastly.steamstatic.com.evil.example/steam/apps/42/ss_abc.jpg','Steam'),null);
  assert.equal(screenshotUrl('https://a@shared.fastly.steamstatic.com/steam/apps/42/ss_abc.jpg','Steam'),null);
  assert.equal(screenshotUrl('https://images.igdb.com/other/abc.jpg','IGDB'),null);
});
