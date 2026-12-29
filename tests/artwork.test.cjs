const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { ArtworkStore } = require('../src/storage/artwork-store.cjs');

test('PNG artwork is stored by game ID, independent of presentation', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'launcher-art-'));
  t.after(() => fs.rm(dir, { recursive:true, force:true }));
  const store = new ArtworkStore(path.join(dir, 'artwork'));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZcAAAAASUVORK5CYII=', 'base64');
  const source = path.join(dir,'source.png');
  await fs.writeFile(source,png);
  assert.equal(await store.get('steam:1'),null);
  await store.set('steam:1',source);
  await fs.unlink(source);
  assert.equal(await store.get('steam:1'),'data:image/png;base64,'+png.toString('base64'));
  assert.equal(await store.get('steam:2'),null);
});

test('Artwork rejects non-PNG content', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'launcher-art-'));
  t.after(() => fs.rm(dir, {recursive:true,force:true}));
  const source=path.join(dir, 'invalid.png');
  await fs.writeFile(source,'not an image');
  const store=new ArtworkStore(path.join(dir,'art'));
  await assert.rejects(()=>store.set('manual:2',source),/not a PNG/);
});
