const test=require('node:test');
const assert=require('node:assert/strict');
const {DISC_LAYOUT,isDiscRatio}=require('../src/core/disc-layout.cjs');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {ArtworkStore,pngDimensions}=require('../src/storage/artwork-store.cjs');
test('Disc guide and print geometry use the same square template',async()=>{
  assert.equal(isDiscRatio(2048,2048),true);
  assert.equal(isDiscRatio(2730,1830),false);
  assert.ok(DISC_LAYOUT.hole<DISC_LAYOUT.hub&&DISC_LAYOUT.hub<DISC_LAYOUT.printOuter);
  assert.deepEqual(pngDimensions(await fs.readFile(path.join(__dirname,'../docs/templates/disc-guide.png'))),{width:2048,height:2048});
});
test('New disc artwork must be square',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'launcher-disc-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const store=new ArtworkStore(path.join(dir,'art'));
  const png=Buffer.alloc(33);
  Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
  png.writeUInt32BE(13,8);png.write('IHDR',12);png.writeUInt32BE(2730,16);png.writeUInt32BE(1830,20);
  const source=path.join(dir,'wrap.png');await fs.writeFile(source,png);
  await assert.rejects(()=>store.set('game:1',source,'disc'),/cuadrado/);
});
