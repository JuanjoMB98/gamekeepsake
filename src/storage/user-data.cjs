const path=require('node:path');
const fs=require('node:fs');
const markers=['games.json','settings.json','artwork','automatic-artwork','game-info'];
function resolveUserData(current,appData,exists=fs.existsSync){
  // Keep data where it already lives. Never overwrite or merge two profiles.
  const candidates=[current,path.join(appData,'Game Launcher'),path.join(appData,'game-launcher')];
  return candidates.find(dir=>markers.some(name=>exists(path.join(dir,name))))||current;
}
module.exports={resolveUserData};
