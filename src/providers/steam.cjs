const fs = require('node:fs/promises');
const path = require('node:path');

// Steam's install manifests are local; no account or API key is needed.
function parseQuotedPairs(text) {
  const values = {};
  for (const match of text.matchAll(/"([^"\r\n]+)"\s*"((?:\\.|[^"\\])*)"/g)) {
    values[match[1].toLowerCase()] = match[2].replace(/\\([\\"])/g, '$1');
  }
  return values;
}

async function listDirectory(dir) {
  try { return await fs.readdir(dir); }
  catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return []; throw error; }
}

// Steam components that have an install manifest but are not games.
const NOT_GAMES = new Set(['228980']); // Steamworks Common Redistributables

class SteamProvider {
  id = 'steam';
  constructor(openExternal, roots = [
    process.env.STEAM_PATH,
    process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Steam'),
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Steam')
  ]) {
    this.openExternal = openExternal;
    this.roots = roots.filter(Boolean);
  }
  async discover() {
    const libraries = new Set(this.roots);
    for (const root of this.roots) {
      try {
        const text = await fs.readFile(path.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8');
        for (const match of text.matchAll(/"path"\s*"((?:\\.|[^"\\])*)"/g)) {
          libraries.add(match[1].replace(/\\([\\"])/g, '$1'));
        }
      } catch (error) { if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error; }
    }
    const games = [];
    for (const library of libraries) {
      const steamapps = path.join(library, 'steamapps');
      for (const file of await listDirectory(steamapps)) {
        if (!/^appmanifest_\d+\.acf$/.test(file)) continue;
        const info = parseQuotedPairs(await fs.readFile(path.join(steamapps, file), 'utf8'));
        if (NOT_GAMES.has(info.appid) || !/^\d+$/.test(info.appid || '') || !info.name || !info.installdir || !(Number(info.stateflags) & 4)) continue;
        const installed = await fs.stat(path.join(steamapps, 'common', info.installdir)).catch(() => null);
        if (!installed?.isDirectory()) continue;
        games.push({ id: 'steam:' + info.appid, title: info.name, appId: info.appid, installDirectory: path.join(steamapps, 'common', info.installdir) });
      }
    }
    return games;
  }
  async launch(game) {
    if (!/^\d+$/.test(game.appId)) throw new Error('Invalid Steam application ID.');
    await this.openExternal('steam://rungameid/' + game.appId);
  }
}
module.exports = { SteamProvider, parseQuotedPairs };
