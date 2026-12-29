const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file));
test('Windows release icon is valid, includes 256/48/32/16 and ships its source PNG',()=>{
  const ico=read('assets/icon.ico');
  assert.equal(ico.readUInt16LE(0),0);
  assert.equal(ico.readUInt16LE(2),1);
  const sizes=[];
  for(let i=0;i<ico.readUInt16LE(4);i++){
    const offset=6+16*i;
    sizes.push(ico[offset]||256);
    assert.ok(ico.readUInt32LE(offset+12)+ico.readUInt32LE(offset+8)<=ico.length);
  }
  for(const size of [256,48,32,16])assert.ok(sizes.includes(size));
  const png=read('assets/icon.png');
  assert.equal(png.readUInt32BE(16),512);
  assert.equal(png.readUInt32BE(20),512);
  const config=JSON.parse(read('package.json'));
  assert.ok(config.build.files.includes('assets/icon.png'));
  assert.equal(config.build.win.icon,'assets/icon.ico');
  assert.deepEqual(config.build.win.target,['nsis','portable']);
  assert.ok(fs.existsSync(path.join(root,'docs/releases','v'+config.version+'.md')));
});
