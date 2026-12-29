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
