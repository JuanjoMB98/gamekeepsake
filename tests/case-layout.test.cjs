const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {CASE_LAYOUT, CASE_FACES, isCaseRatio}=require('../src/core/case-layout.cjs');
const {ArtworkStore}=require('../src/storage/artwork-store.cjs');

test('DVD wrap splits into 1295 / 140 / 1295 pixels and covers the entire image',()=>{
  const {width,panel,spine}=CASE_LAYOUT;
  assert.equal(2*panel+spine,width);
  assert.equal(CASE_FACES.back.offset,0);
  assert.equal(CASE_FACES.back.width,CASE_FACES.spine.offset);
  assert.ok(Math.abs(CASE_FACES.spine.offset+CASE_FACES.spine.width-CASE_FACES.front.offset)<1e-10);
  assert.ok(Math.abs(CASE_FACES.front.offset+CASE_FACES.front.width-1)<1e-10);
  assert.equal(isCaseRatio(2730,1830),true);
  assert.equal(isCaseRatio(2048,1372),true);
  assert.equal(isCaseRatio(1295,1830),false);
  assert.equal(isCaseRatio(1024,1024),false);
});

test('Disc and wrap files are independent; invalid wraps are rejected',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'launcher-wrap-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const store=new ArtworkStore(path.join(dir,'art'));
  // Header fixtures exercise dimensions and storage, not PNG decoding.
  function pngHeader(width,height){
    const data=Buffer.alloc(33);
    Buffer.from([137,80,78,71,13,10,26,10]).copy(data);
    data.writeUInt32BE(13,8);data.write('IHDR',12);data.writeUInt32BE(width,16);data.writeUInt32BE(height,20);
    return data;
  }
  const disc=pngHeader(1024,1024),wrap=pngHeader(2730,1830);
  const a=path.join(dir,'disc.png'),b=path.join(dir,'wrap.png');
  await fs.writeFile(a,disc);await fs.writeFile(b,wrap);
  await store.set('game:1',a,'disc');
  await assert.rejects(()=>store.set('game:1',a,'case'),/273:183/);
  assert.equal(await store.get('game:1','case'),null);
  await store.set('game:1',b,'case');
  assert.equal(await store.get('game:1','case'),'data:image/png;base64,'+wrap.toString('base64'));
  assert.equal(await store.get('game:1','disc'),'data:image/png;base64,'+disc.toString('base64'));
});
