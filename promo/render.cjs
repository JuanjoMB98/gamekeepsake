/** Deterministic Cinetic Studio-inspired frame export; uses project's real catalog renderer. */
const {spawn}=require('node:child_process');
const fs=require('node:fs');const path=require('node:path');
const esbuild=require('esbuild');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const output=process.argv[2]||path.join(root,'website/media/launch-silent.mp4');
const fps=12,total=24*fps;
(async()=>{
 await esbuild.build({entryPoints:[path.join(__dirname,'film.js')],bundle:true,format:'iife',outfile:path.join(__dirname,'dist/film.js')});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:0.75,reducedMotion:'reduce'});
 await page.goto('file://'+path.join(__dirname,'index.html'));await page.waitForFunction(()=>window.filmReady);await page.waitForTimeout(1000);
 // A proof mode makes it easy to inspect the six chapters before the master render.
 if(process.env.PROOF){for(const t of [0.8,3,6,10.6,12.4,15.5,19,23]){await page.evaluate(t=>window.renderFrame(t),t);await page.waitForTimeout(200);await page.screenshot({path:'/tmp/keepsake-proof-'+t+'.jpg',type:'jpeg',quality:90});}return;}
 fs.mkdirSync(path.dirname(output),{recursive:true});
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-vf','fps=24','-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<total;i++){await page.evaluate(t=>window.renderFrame(t),i/fps);if(i===13*fps)await page.waitForTimeout(500);const buf=await page.screenshot({type:'jpeg',quality:90,timeout:60000});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%48===0)console.log('Frame '+i+'/'+total);}
 ff.stdin.end(); await new Promise((resolve,reject)=>ff.on('close',code=>code===0?resolve():reject(new Error('ffmpeg '+code))));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
