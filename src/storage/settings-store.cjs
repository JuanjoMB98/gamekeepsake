const fs=require('node:fs/promises');
const path=require('node:path');
const SOURCES=['auto','cover-century','steam','steamgriddb','igdb'];
class SettingsStore{
  constructor(file){this.file=file;this.data={autoDownload:true,steamRoots:[],sources:{},credentials:{}};this.queue=Promise.resolve();}
  async load(){
    try{
      const data=JSON.parse(await fs.readFile(this.file,'utf8'));
      this.data={...this.data,...data,sources:data.sources||{},credentials:data.credentials||{}};
    }catch(error){if(error.code!=='ENOENT')throw error;}
    return this.data;
  }
  async update(fn){
    const task=this.queue.then(async()=>{
      fn(this.data);await fs.mkdir(path.dirname(this.file),{recursive:true});
      await fs.writeFile(this.file+'.tmp',JSON.stringify(this.data,null,2));
      await fs.rename(this.file+'.tmp',this.file);
    });
    this.queue=task.catch(()=>{});return task;
  }
}
module.exports={SettingsStore,SOURCES};
