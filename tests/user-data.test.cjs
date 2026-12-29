const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {resolveUserData}=require('../src/storage/user-data.cjs');
const root=path.resolve('appData'),now=path.join(root,'GameKeepsake'),old=path.join(root,'Game Launcher'),dev=path.join(root,'game-launcher');
test('brand change preserves existing user data and never merges multiple profiles',()=>{
  let files=new Set([path.join(old,'settings.json'),path.join(dev,'games.json')]);
  const exists=file=>files.has(file);
  assert.equal(resolveUserData(now,root,exists),old);
  assert.equal(resolveUserData(dev,root,exists),dev);
  files.add(path.join(now,'game-info'));
  assert.equal(resolveUserData(now,root,exists),now);
  assert.equal(resolveUserData(now,root,()=>false),now);
});
