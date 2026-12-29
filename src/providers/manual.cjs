const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { launchExecutable } = require('../core/launch.cjs');

class ManualProvider {
  id = 'manual';
  constructor(store) { this.store = store; }
  async discover() { return this.store.read(); }
  async add(executable) {
    const games = await this.store.read();
    const existing = games.find(game => game.executable.toLowerCase() === executable.toLowerCase());
    if (existing) return existing;
    const game = { id: 'manual:' + randomUUID(), title: path.basename(executable, path.extname(executable)), executable };
    await this.store.write([...games, game]);
    return game;
  }
  async launch(game) { await launchExecutable(game.executable); }
}
module.exports = { ManualProvider };
