const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { isDiscRatio }=require('../core/disc-layout.cjs');
const { isCaseRatio } = require('../core/case-layout.cjs');
const signature = Buffer.from([137,80,78,71,13,10,26,10]);

function pngDimensions(data) {
  if (data.length < 24 || !data.subarray(0,8).equals(signature) || data.toString('ascii',12,16) !== 'IHDR') {
    throw new Error('The selected file is not a PNG.');
  }
  const width=data.readUInt32BE(16),height=data.readUInt32BE(20);
  if (!width || !height || width>8192 || height>8192) throw new Error('La imagen debe medir como máximo 8192 píxeles por lado.');
  return {width,height};
}
function checkKind(kind) {
  if (kind!=='disc' && kind!=='case') throw new Error('Invalid artwork type.');
}
class ArtworkStore {
  constructor(directory) { this.directory = directory; }
  filename(id, kind) {
    if (kind!==undefined) checkKind(kind);
    // Unnamespaced files are from the first prototype.
    return path.join(this.directory, crypto.createHash('sha256').update(kind ? id+':'+kind : id).digest('hex') + '.png');
  }
  async set(id, source, kind = 'disc') {
    checkKind(kind);
    const info = await fs.stat(source);
    if (!info.isFile() || info.size > 12 * 1024 * 1024) throw new Error('Choose a PNG under 12 MB.');
    const data = await fs.readFile(source);
    const {width,height} = pngDimensions(data);
    if (kind==='disc' && !isDiscRatio(width,height)) {
      throw new Error('El disco debe ser un PNG cuadrado (por ejemplo, 2048 × 2048 px).');
    }
    if (kind==='case' && !isCaseRatio(width,height)) {
      throw new Error('La carátula debe tener una proporción 273:183 (por ejemplo, 2730 × 1830 px), con contraportada, lomo y portada.');
    }
    await fs.mkdir(this.directory, { recursive: true });
    const target = this.filename(id,kind);
    await fs.writeFile(target + '.tmp', data);
    await fs.rename(target + '.tmp', target);
  }
  async remove(id,kind){
    checkKind(kind);
    await fs.rm(this.filename(id,kind),{force:true});
    const legacy=this.filename(id);
    try{
      const {width,height}=pngDimensions(await fs.readFile(legacy));
      if(kind==='case'?isCaseRatio(width,height):isDiscRatio(width,height))await fs.rm(legacy,{force:true});
    }catch(error){if(error.code!=='ENOENT')throw error;}
  }
  async get(id, kind = 'disc') {
    checkKind(kind);
    for (const file of [this.filename(id,kind),this.filename(id)]) {
      try {
        const data=await fs.readFile(file);
        const {width,height}=pngDimensions(data);
        if (!(kind==='case'?isCaseRatio(width,height):isDiscRatio(width,height))) continue;
        return 'data:image/png;base64,'+data.toString('base64');
      } catch(error) { if(error.code!=='ENOENT') throw error; }
    }
    return null;
  }
}
module.exports = { ArtworkStore, pngDimensions };
