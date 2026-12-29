const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {AutomaticArtwork,normalized,portrait}=require('../src/artwork/automatic.cjs');
const game={id:'steam:42',provider:'steam',appId:'42',title:'Example'};
const local={id:'manual:42',provider:'manual',title:'Example'};
const decode=bytes=>({width:bytes.toString()==='large'?1200:600,height:bytes.toString()==='large'?1800:900,png:bytes});
const response=(body,type='image/png')=>new Response(body,{headers:{'content-type':type}});
const json=data=>response(JSON.stringify({success:true,data}),'application/json');
async function setup(t,options={}){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'auto-art-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  return {dir,service:new AutomaticArtwork({directory:path.join(dir,'cache'),steamRoots:[dir],decode,...options})};
}
test('uses best local Steam portrait including hashed folders, then caches it',async t=>{
  let calls=0;
  const {dir,service}=await setup(t,{fetcher:async()=>{calls++;throw Error('offline');}});
  const cache=path.join(dir,'appcache','librarycache');
  const hash=path.join(cache,'42','0123456789abcdef0123456789abcdef');
  await fs.mkdir(hash,{recursive:true});
  await fs.writeFile(path.join(cache,'42_library_600x900.jpg'),'small');
  await fs.writeFile(path.join(hash,'library_600x900.jpg'),'large');
  const result=await service.find(game);
  assert.equal(result.type,'front');
  assert.equal(result.provider,'Steam (local)');
  assert.equal(result.dataUrl,'data:image/png;base64,'+Buffer.from('large').toString('base64'));
  await fs.rm(path.join(dir,'appcache'),{recursive:true});
  assert.equal((await service.find(game)).dataUrl,result.dataUrl);
  assert.equal(calls,0);
});
test('uses official Steam portrait CDN without an API key',async t=>{
  const urls=[];
  const {service}=await setup(t,{fetcher:async(url)=>{urls.push(url);return response('large');}});
  const result=await service.find(game);
  assert.equal(result.provider,'Steam');
  assert.match(urls[0],/^https:\/\/shared\.fastly\.steamstatic\.com\/.*\/42\/library_600x900/);
  assert.equal(urls.length,1);
});
test('SteamGridDB picks matching title and safe portrait without sending API key to CDN',async t=>{
  const calls=[];
  const {service}=await setup(t,{apiKey:'secret',fetcher:async(url,options)=>{
    calls.push({url,options});
    if(url.includes('autocomplete'))return json([{id:7,name:'Example'},{id:8,name:'Example 2'}]);
    if(url.includes('grids/game/7'))return json([
      {width:600,height:900,url:'https://other.example/no.png',score:999},
      {width:920,height:430,url:'https://cdn.steamgriddb.com/landscape.png',score:900},
      {width:600,height:900,url:'https://cdn.steamgriddb.com/nsfw.png',nsfw:true,score:500},
      {width:600,height:900,url:'https://cdn.steamgriddb.com/ok.png',score:10}
    ]);
    return response('large');
  }});
  const result=await service.find(local);
  assert.equal(result.provider,'SteamGridDB');
  assert.equal(calls.length,3);
  assert.equal(calls[0].options.headers.Authorization,'Bearer secret');
  assert.equal(calls[2].url,'https://cdn.steamgriddb.com/ok.png');
  assert.equal(calls[2].options.headers,undefined);
});
test('does not guess between ambiguous titles',async t=>{
  let calls=0;
  const {service}=await setup(t,{apiKey:'secret',fetcher:async()=>{calls++;return json([{id:7,name:'Example'},{id:8,name:'Example'}]);}});
  assert.equal(await service.find(local),null);
  assert.equal(await service.find(local),null);
  assert.equal(calls,1);
});
test('validates portrait proportions and normalizes titles',()=>{
  assert.equal(portrait(600,900),true);
  assert.equal(portrait(1920,1080),false);
  assert.equal(normalized('  Éxample: 2! '),'example 2');
});
