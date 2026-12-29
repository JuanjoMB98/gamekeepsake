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
  return {dir,service:new AutomaticArtwork({directory:path.join(dir,'cache'),steamRoots:[dir],decode,fullCover:{find:async()=>null},...options})};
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

test('full PC DVD wrap is preferred to an existing cached Steam front and is cached separately',async t=>{
  const calls=[];
  const image='https://www.covercentury.com/covers/pc/e/Example%20PC%20DVD%20Cover.jpg';
  const fetcher=async url=>{
    calls.push(url);
    if(url.endsWith('/robots.txt'))return response('User-agent: *\nDisallow: /private','text/plain');
    if(url.includes('f=Example+PC+DVD+Cover.jpg'))return response('<title>Cover Century</title><table><tr><td>Size</td><td>3240 x 2175</td></tr></table><a href="'+image+'">image</a>','text/html');
    if(url===image)return response('wrap');
    if(url.includes('l=e&p=pc'))return response('<title>Cover Century PC Covers</title><a href="index.php?f=Example+2+DVD+Cover.jpg&amp;l=e&amp;p=pc">sequel</a><a href="index.php?f=Example+PC+DVD+Cover.jpg&amp;l=e&amp;p=pc">Example</a>','text/html');
    throw Error('Unexpected request '+url);
  };
  const decodeWrap=bytes=>bytes.toString()==='wrap'?{width:3240,height:2175,png:bytes}:decode(bytes);
  const {dir,service}=await setup(t,{fetcher,decode:decodeWrap,fullCover:undefined});
  await fs.mkdir(path.join(dir,'cache'),{recursive:true});
  await fs.writeFile(service.cacheFile(game.id),'old-front');
  const result=await service.find(game);
  assert.equal(result.type,'wrap');
  assert.equal(result.provider,'Cover Century');
  assert.equal(result.dataUrl,'data:image/png;base64,'+Buffer.from('wrap').toString('base64'));
  assert.equal(calls.length,4);
  assert.ok(calls.every(url=>url.includes('covercentury.com')));
  assert.equal((await service.find(game)).type,'wrap');
  assert.equal(calls.length,4);
});
test('a similarly named sequel or a front-only PC cover is not accepted; falls back to Steam',async t=>{
  const calls=[];
  const {service}=await setup(t,{fullCover:undefined,fetcher:async url=>{
    calls.push(url);
    if(url.endsWith('/robots.txt'))return response('', 'text/plain');
    if(url.includes('f=Example+Cover.jpg'))return response('<title>Cover Century</title> Size 600 x 900 <a href="/covers/pc/e/Example%20Cover.jpg">image</a>','text/html');
    if(url.includes('l=e&p=pc'))return response('<title>Cover Century PC Covers</title><a href="index.php?f=Example+2+DVD+Cover.jpg&amp;l=e&amp;p=pc">sequel</a><a href="index.php?f=Example+Cover.jpg&amp;l=e&amp;p=pc">Example</a>','text/html');
    if(url.includes('steamstatic.com'))return response('large');
    throw Error('Unexpected request '+url);
  }});
  assert.equal((await service.find(game)).provider,'Steam');
  assert.ok(calls.every(url=>!url.includes('Example+2')&&!url.includes('/covers/pc/')));
  const count=calls.length;
  assert.equal((await service.find(game)).type,'front');
  assert.equal(calls.length,count);
});
test('respects robots restrictions and uses Steam if the catalog is unavailable',async t=>{
  const calls=[];
  const {service}=await setup(t,{fullCover:undefined,fetcher:async url=>{
    calls.push(url);
    if(url.endsWith('/robots.txt'))return response('User-agent: *\nDisallow: /index.php','text/plain');
    if(url.includes('steamstatic.com'))return response('large');
    throw Error('Unexpected request');
  }});
  assert.equal((await service.find(game)).type,'front');
  assert.equal(calls.filter(url=>url.includes('covercentury.com')).length,1);
});
test('follows catalog pagination and checks decoded dimensions before accepting a wrap',async t=>{
  const calls=[];
  const {service}=await setup(t,{fullCover:undefined,fetcher:async url=>{
    calls.push(url);
    if(url.endsWith('/robots.txt'))return response('','text/plain');
    if(url.includes('f=Example+Cover.jpg'))return response('<title>Cover Century</title> Size 2730 x 1830 <a href="/covers/pc/e/Example%20Cover.jpg">image</a>','text/html');
    if(url.includes('currentpage=2'))return response('<title>Cover Century PC Covers</title><a href="index.php?f=Example+Cover.jpg&amp;l=e&amp;p=pc">Example</a>','text/html');
    if(url.includes('l=e&p=pc'))return response('<title>Cover Century PC Covers</title><a href="index.php?currentpage=2&amp;l=e&amp;p=pc">2</a>','text/html');
    return response('large'); // actually portrait, even if the detail page claimed otherwise
  }});
  assert.equal((await service.find(game)).type,'front');
  assert.ok(calls.some(url=>url.includes('currentpage=2')));
  assert.ok(calls.some(url=>url.includes('/covers/pc/')));
});

test('cached downloads survive restart without requests; explicit source refresh preserves old art on failure',async t=>{
  let lookups=0,remote=0;
  const {dir,service}=await setup(t,{fullCover:{find:async()=>{lookups++;return Buffer.from('wrap');}},fetcher:async()=>{remote++;return response('large');}});
  assert.equal((await service.find(game)).type,'wrap');
  const restarted=new AutomaticArtwork({directory:path.join(dir,'cache'),decode,fullCover:{find:async()=>{throw Error('must not fetch');}},fetcher:async()=>{remote++;return response('large');}});
  assert.equal((await restarted.find(game)).provider,'Cover Century');
  assert.equal(remote,0);assert.equal(lookups,1);
  const updated=await restarted.refresh(game,'steam');
  assert.equal(updated.updated,true);assert.equal(updated.artwork.type,'front');
  assert.equal((await restarted.find(game)).provider,'Steam');
  assert.equal(remote,1);
  restarted.fetcher=async()=>{throw Error('offline');};
  const failed=await restarted.refresh(game,'steam');
  assert.equal(failed.updated,false);
  assert.equal(failed.artwork.dataUrl,updated.artwork.dataUrl);
  assert.equal((await restarted.find(game)).type,'front');
});
test('automatic search disabled never contacts providers; manual refresh remains available',async t=>{
  let called=0;
  const {service}=await setup(t,{fullCover:{find:async()=>{called++;return Buffer.from('wrap');}}});
  assert.equal(await service.find(game,{enabled:false}),null);
  assert.equal(called,0);
  assert.equal((await service.refresh(game,'cover-century')).updated,true);
  assert.equal((await service.find(game,{enabled:false})).type,'wrap');
  assert.equal(called,1);
});
test('IGDB matches exact PC game and keeps credentials away from image server',async t=>{
  const calls=[];
  const {service}=await setup(t,{igdbCredentials:()=>({clientId:'client',secret:'secret'}),fetcher:async(url,options)=>{
    calls.push({url,options});
    if(url.includes('id.twitch.tv'))return response(JSON.stringify({access_token:'token',expires_in:3600}),'application/json');
    if(url.includes('api.igdb.com'))return response(JSON.stringify([{name:'Example',platforms:[6],cover:{image_id:'co123'}},{name:'Example 2',platforms:[6],cover:{image_id:'no'}}]),'application/json');
    return response('large');
  }});
  const result=await service.refresh(local,'igdb');
  assert.equal(result.updated,true);assert.equal(result.artwork.provider,'IGDB');
  assert.equal(calls.length,3);assert.equal(calls[1].options.headers.Authorization,'Bearer token');
  assert.match(calls[2].url,/images\.igdb\.com.*co123\.jpg$/);assert.equal(calls[2].options.headers,undefined);
});
