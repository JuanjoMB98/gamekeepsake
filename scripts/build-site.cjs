const fs=require('node:fs/promises');
const path=require('node:path');
const esbuild=require('esbuild');
(async()=>{
  const root=path.resolve(__dirname,'..'),out=path.join(root,'website','dist');
  await fs.mkdir(out,{recursive:true});
  // Output is independently deployable and works beneath a GitHub Pages subpath.
  await esbuild.build({entryPoints:[path.join(root,'website','site.js')],bundle:true,format:'iife',minify:true,outfile:path.join(out,'site.js')});
  const publicDir=path.join(root,'website','public');
  await fs.rm(publicDir,{recursive:true,force:true});await fs.mkdir(path.join(publicDir,'dist'),{recursive:true});
  for(const name of ['index.html','styles.css'])await fs.copyFile(path.join(root,'website',name),path.join(publicDir,name));
  await fs.copyFile(path.join(root,'assets','icon.png'),path.join(publicDir,'icon.png'));
  await fs.mkdir(path.join(publicDir,'es'),{recursive:true});
  await fs.copyFile(path.join(root,'website','es','index.html'),path.join(publicDir,'es','index.html'));
  await fs.cp(path.join(root,'website','media'),path.join(publicDir,'media'),{recursive:true});
  await fs.copyFile(path.join(out,'site.js'),path.join(publicDir,'dist','site.js'));
})().catch(err=>{console.error(err);process.exitCode=1;});
