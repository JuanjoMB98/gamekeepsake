const test = require('node:test');
const assert = require('node:assert/strict');
const { GameLibrary } = require('../src/core/library.cjs');
const { SteamProvider } = require('../src/providers/steam.cjs');
const { ManualProvider } = require('../src/providers/manual.cjs');
const { ManualStore } = require('../src/storage/manual-store.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

test('Scan isolates provider errors and dispatches launches', async () => {
  let launched;
  const library = new GameLibrary([
    { id: 'ok', discover: async () => [{ id: 'ok:1', title: 'Game' }], launch: g => { launched = g.id; } },
    { id: 'bad', discover: async () => { throw new Error('Unavailable'); } }
  ]);
  const result = await library.scan();
  assert.equal(result.games.length, 1);
  assert.equal(result.errors[0].provider, 'bad');
  await library.launch('ok:1');
  assert.equal(launched, 'ok:1');
  await assert.rejects(() => library.launch('missing'));
});

test('Manual store persists entries and avoids duplicate paths', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'launcher-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const provider = new ManualProvider(new ManualStore(path.join(dir, 'games.json')));
  const executable = path.join(dir, 'Game.exe');
  await provider.add(executable);
  await provider.add(executable);
  assert.equal((await provider.discover()).length, 1);
});

test('Steam discovers installed manifests and builds a valid launch URI', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'launcher-steam-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const apps = path.join(dir, 'steamapps');
  await fs.mkdir(path.join(apps, 'common', 'Example'), { recursive: true });
  await fs.writeFile(path.join(apps, 'appmanifest_42.acf'), '"AppState" { "appid" "42" "name" "Example" "installdir" "Example" "StateFlags" "4" }');
  let uri;
  const provider = new SteamProvider(async value => { uri = value; }, [dir]);
  const games = await provider.discover();
  assert.equal(games.length, 1);
  await provider.launch(games[0]);
  assert.equal(uri, 'steam://rungameid/42');
});

test('manual game can be renamed, moved and removed without changing its ID',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'launcher-edit-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const provider=new ManualProvider(new ManualStore(path.join(dir,'games.json')));
  const game=await provider.add(path.join(dir,'Game.exe'));
  await provider.update(game.id,{title:'New Name',executable:path.join(dir,'New.exe')});
  assert.deepEqual((await provider.discover())[0],{id:game.id,title:'New Name',executable:path.join(dir,'New.exe')});
  await provider.remove(game.id);assert.deepEqual(await provider.discover(),[]);
});
test('settings preserve download preference and chosen source across restarts',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'launcher-settings-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const {SettingsStore}=require('../src/storage/settings-store.cjs');
  const file=path.join(dir,'settings.json'),store=new SettingsStore(file);
  await store.load();await store.update(s=>{s.autoDownload=false;s.sources['steam:42']='igdb';s.steamRoots.push('D:/SteamLibrary');});
  const reopened=new SettingsStore(file);await reopened.load();
  assert.equal(reopened.data.autoDownload,false);assert.equal(reopened.data.sources['steam:42'],'igdb');
  assert.deepEqual(reopened.data.steamRoots,['D:/SteamLibrary']);
});

test('Steam ignores shared redistributables', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'launcher-redist-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const apps = path.join(dir, 'steamapps');
  await fs.mkdir(path.join(apps, 'common', 'Shared'), { recursive: true });
  await fs.writeFile(path.join(apps, 'appmanifest_228980.acf'),
    '"AppState" { "appid" "228980" "name" "Steamworks Common Redistributables" "installdir" "Shared" "StateFlags" "4" }');
  assert.deepEqual(await new SteamProvider(async () => {}, [dir]).discover(), []);
});
