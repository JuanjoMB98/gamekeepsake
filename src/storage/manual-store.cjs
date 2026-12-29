const fs = require('node:fs/promises');
const path = require('node:path');

class ManualStore {
  constructor(file) { this.file = file; }
  async read() {
    try { return JSON.parse(await fs.readFile(this.file, 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  }
  async write(games) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const temp = this.file + '.tmp';
    await fs.writeFile(temp, JSON.stringify(games, null, 2));
    await fs.rename(temp, this.file);
  }
}
module.exports = { ManualStore };
