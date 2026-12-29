const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const signature = Buffer.from([137,80,78,71,13,10,26,10]);

class ArtworkStore {
  constructor(directory) { this.directory = directory; }
  filename(id) {
    return path.join(this.directory, crypto.createHash('sha256').update(id).digest('hex') + '.png');
  }
  async set(id, source) {
    const info = await fs.stat(source);
    if (!info.isFile() || info.size > 12 * 1024 * 1024) throw new Error('Choose a PNG under 12 MB.');
    const data = await fs.readFile(source);
    if (!data.subarray(0, 8).equals(signature)) throw new Error('The selected file is not a PNG.');
    await fs.mkdir(this.directory, { recursive: true });
    const target = this.filename(id);
    await fs.writeFile(target + '.tmp', data);
    await fs.rename(target + '.tmp', target);
  }
  async get(id) {
    try { return 'data:image/png;base64,' + (await fs.readFile(this.filename(id))).toString('base64'); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }
}
module.exports = { ArtworkStore };
