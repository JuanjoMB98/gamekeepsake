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
  async update(id,{title,executable}){
    const games=await this.store.read(),game=games.find(g=>g.id===id);
    if(!game)throw Error('Juego local no encontrado.');
    if(typeof title!=='string'||!title.trim()||title.length>240)throw Error('Nombre no válido.');
    if(executable&&games.some(g=>g.id!==id&&g.executable.toLowerCase()===executable.toLowerCase()))throw Error('Esta ruta ya está en la biblioteca.');
    game.title=title.trim();if(executable)game.executable=executable;
    await this.store.write(games);return game;
  }
  async remove(id){const games=await this.store.read();await this.store.write(games.filter(g=>g.id!==id));}
  async launch(game) { await launchExecutable(game.executable); }
}
module.exports = { ManualProvider };
