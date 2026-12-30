import * as THREE from 'three';
import { DISC_LAYOUT } from '../core/disc-layout.cjs';
import { CASE_LAYOUT, CASE_FACES } from '../core/case-layout.cjs';
import { DVD_CASE, roundedShell, sleeveGeometry } from './dvd-case.mjs';

const TAU = Math.PI * 2;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const damp = (a, b, rate, dt) => THREE.MathUtils.lerp(a, b, 1 - Math.exp(-rate * dt));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Landing-page layout: keep the display in the camera's vertical safe area,
// while allowing the collection to continue naturally beyond the side edges.
export function landingPosition(offset) {
  const distance=Math.abs(offset);
  return new THREE.Vector3(2.15*offset,.27*clamp(offset,-2,2),
    .25*clamp(offset,-1,1)-.18*Math.max(0,distance-1));
}
export function landingScaleLimit(center, cameraZ, fov, parentScale, mode) {
  // A bounding sphere covers every rotation of the physical disc or case.
  const radius=mode==='disc'?1.001:Math.hypot(DVD_CASE.width/2+.002,DVD_CASE.height/2,DVD_CASE.depth/2+.002);
  const slope=Math.tan(THREE.MathUtils.degToRad(fov/2))*.94;
  return Math.max(.001,((cameraZ-center.z)*slope-Math.abs(center.y))/(radius*parentScale*Math.hypot(1,slope)));
}
const palette = ['#495c67','#666d5e','#6d5353','#4c5369','#786b54','#5e626a'];

function makeTexture(title, source, isCase, onReady, fit='cover') {
  const canvas = document.createElement('canvas');
  const designWidth=768,designHeight=isCase?1080:768;
  canvas.width = source&&!isCase?DISC_LAYOUT.size:designWidth; canvas.height = source&&!isCase?DISC_LAYOUT.size:designHeight;
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width/designWidth,canvas.height/designHeight);
  const hash = [...title].reduce((n, c) => n + c.charCodeAt(0), 0);
  ctx.fillStyle = palette[hash % palette.length];
  ctx.fillRect(0, 0, designWidth, designHeight);
  const grad = ctx.createLinearGradient(0, 0, designWidth, designHeight);
  grad.addColorStop(0, '#ffffff55'); grad.addColorStop(1, '#00000080');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, designWidth, designHeight);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'white';
  const lines = [];
  let line = '';
  ctx.font = '600 52px system-ui';
  for (const word of title.split(' ')) {
    if (line && ctx.measureText(line + ' ' + word).width > 570) { lines.push(line); line = word; }
    else line += (line ? ' ' : '') + word;
  }
  if (line) lines.push(line);
  lines.slice(0, 4).forEach((value,i) => ctx.fillText(value, 384, designHeight * (isCase ? .55 : .74) + i * 57 - 28, 590));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (source) {
    const img = new Image();
    img.onload = () => {
      if (texture.userData.disposed) return;
      ctx.setTransform(1,0,0,1,0,0);
      const scale = (fit==='contain'?Math.min:Math.max)(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if(fit==='contain'){ctx.fillStyle='#24272b';ctx.fillRect(0,0,canvas.width,canvas.height);}
      ctx.drawImage(img, (canvas.width - img.naturalWidth * scale) / 2, (canvas.height - img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
      texture.needsUpdate = true; onReady?.();
    };
    img.src = source;
  }
  return texture;
}
function annulus(inner, outer, segments = 220) {
  const geometry = new THREE.RingGeometry(inner, outer, segments);
  const pos = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i=0;i<pos.count;i++) uv.setXY(i, pos.getX(i)*.5+.5, pos.getY(i)*.5+.5);
  return geometry;
}
function lathe(profile, segments = 160) {
  const geometry = new THREE.LatheGeometry(profile.map(([r,z]) => new THREE.Vector2(r, z)), segments);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}
function band(inner, outer, thickness, corrugation, segments) {
  const points = [];
  const half = thickness / 2;
  for (let sign of [1,-1]) {
    for(let i=0;i<=6;i++){
      const t = sign===1 ? i/6 : 1-i/6;
      const height = half * (1 - corrugation) + half*corrugation*(.6+.4*Math.cos(3*Math.PI*t));
      points.push([inner+(outer-inner)*t, sign*height]);
    }
  }
  points.push(points[0]);
  return lathe(points, segments);
}
function surfaceTexture(radial = false) {
  const size=256, canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), data=ctx.createImageData(size,size);
  const height=new Float32Array(size*size);
  let seed=217; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot(x-size/2,y-size/2);
    height[y*size+x]=radial ? Math.sin(r*3.2)*.3+rand()*.05 : rand()*.2 + Math.sin(x*.15+y*.28)*.06;
  }
  const sample=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=sample(x-1,y)-sample(x+1,y),dy=sample(x,y-1)-sample(x,y+1);
    const v=new THREE.Vector3(dx,dy,1).normalize(),i=(y*size+x)*4;
    data.data.set([(v.x*.5+.5)*255,(v.y*.5+.5)*255,(v.z*.5+.5)*255,255],i);
  }
  ctx.putImageData(data,0,0);
  return new THREE.CanvasTexture(canvas);
}
function hubTexture() {
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d');const g=ctx.createRadialGradient(128,128,0,128,128,128);
  ['#d9dde4','#f0f2f5','#cfd4dc','#b8bec8'].forEach((v,i)=>g.addColorStop([0,.42,.72,1][i],v));
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);ctx.strokeStyle='#ffffff88';ctx.lineWidth=.6;
  for(let r=16;r<128;r+=8){ctx.beginPath();ctx.arc(128,128,r,0,TAU);ctx.stroke();}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

function disc(title, source, normals, onReady) {
  const group = new THREE.Group();
  const texture = makeTexture(title,typeof source==='object'&&source?source.dataUrl:source,false,onReady);
  const face = new THREE.Mesh(annulus(DISC_LAYOUT.hub,DISC_LAYOUT.printOuter),new THREE.MeshPhysicalMaterial({
    map:texture,roughness:.42,metalness:.48,clearcoat:.8,normalMap:normals[0],normalScale:new THREE.Vector2(.3,.3),side:THREE.FrontSide
  }));
  face.position.z=.005;group.add(face);
  const reverse = new THREE.Mesh(annulus(DISC_LAYOUT.hub,DISC_LAYOUT.printOuter),new THREE.MeshPhysicalMaterial({
    color:0x1a1e2a,roughness:.23,metalness:1,clearcoat:.34,iridescence:1,iridescenceIOR:1.86,
    iridescenceThicknessRange:[900,900],normalMap:normals[1],normalScale:new THREE.Vector2(.5,.5)
  }));
  reverse.rotation.y=Math.PI;reverse.position.z=-.005;group.add(reverse);
  group.add(new THREE.Mesh(lathe([[DISC_LAYOUT.printOuter,.005],[.993,.005],[1,.002],[1,-.002],[.993,-.005],[DISC_LAYOUT.printOuter,-.005],[DISC_LAYOUT.printOuter,.005]],256),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.04,metalness:.55,side:THREE.DoubleSide})));
  const bands = [
    [DISC_LAYOUT.hole,DISC_LAYOUT.frost,.0098,.4,128,{color:0xf0f0f0,roughness:.547,transmission:.23,ior:1.5}],
    [DISC_LAYOUT.frost,DISC_LAYOUT.matrix,.009,.12,128,{color:0xc2c7d0,roughness:.28,metalness:.82,map:normals[2]}],
    [DISC_LAYOUT.matrix,DISC_LAYOUT.hub,.0102,.22,160,{color:0xffffff,roughness:.38,transmission:.68,thickness:.6,ior:2,transparent:true}]
  ];
  for (const [a,b,t,r,s,material] of bands)
    group.add(new THREE.Mesh(band(a,b,t,r,s),new THREE.MeshPhysicalMaterial({...material,side:THREE.DoubleSide})));
  group.userData.texture=texture;
  return group;
}
function gameCase(title, source, onReady) {
  const frontOnly=source?.type==='front';
  const group=new THREE.Group(),texture=makeTexture(title,frontOnly?source.dataUrl:null,true,onReady,'contain');
  const {width,height,depth,radius,bevel,seam,sleeveScale}=DVD_CASE;
  const plastic=new THREE.MeshPhysicalMaterial({color:0x252629,roughness:.48,metalness:0,clearcoat:.22,clearcoatRoughness:.48});
  const hinge=new THREE.MeshPhysicalMaterial({color:0x101114,roughness:.65,metalness:0});
  const print=new THREE.MeshPhysicalMaterial({map:texture,roughness:.58,metalness:0,clearcoat:.32,clearcoatRoughness:.42});
  const back=new THREE.MeshPhysicalMaterial({color:0x202126,roughness:.58,metalness:0,clearcoat:.32,clearcoatRoughness:.42});
  const spine=back.clone();
  // Two rounded polypropylene halves separated by a recessed dark seam.
  const half=(depth-seam)/2;
  for(const sign of [-1,1]){
    const shell=new THREE.Mesh(roundedShell(width,height,half,radius,bevel,sign),plastic);
    shell.position.z=sign*(half+seam)/2;group.add(shell);
  }
  const core=new THREE.Mesh(roundedShell(width-.052,height-.023,seam+.015,radius-.008,.003),hinge);
  core.position.x=-.005;group.add(core);
  // A thin sleeve lies against the outer plastic. The three UV regions
  // retain their original orientation and proportions.
  const sleeveWidth=width*sleeveScale,sleeveHeight=height*sleeveScale;
  const faceGeometry=sleeveGeometry(sleeveWidth,sleeveHeight,.022);
  const frontMesh=new THREE.Mesh(faceGeometry,print);
  frontMesh.position.z=depth/2+.0015;group.add(frontMesh);
  const backMesh=new THREE.Mesh(faceGeometry.clone(),back);
  backMesh.rotation.y=Math.PI;backMesh.position.z=-depth/2-.0015;group.add(backMesh);
  const spineMesh=new THREE.Mesh(sleeveGeometry(depth*sleeveScale,sleeveHeight,.012),spine);
  spineMesh.rotation.y=-Math.PI/2;spineMesh.position.x=-width/2-.0015;group.add(spineMesh);
  group.userData.textures=[texture];
  if(source&&!frontOnly){
    const img=new Image();
    img.onload=()=>{
      if(texture.userData.disposed)return;
      const base=new THREE.Texture(img);
      base.colorSpace=THREE.SRGBColorSpace;
      // Crop by normalized UVs without baking three separate files.
      for(const [name,material] of Object.entries({front:print,back,spine})){
        const tex=base.clone(),face=CASE_FACES[name];
        tex.offset.x=face.offset;tex.repeat.x=face.width;
        tex.needsUpdate=true;
        material.color.set(0xffffff);material.map=tex;material.needsUpdate=true;
        group.userData.textures.push(tex);
      }
      base.dispose();onReady?.();
    };
    img.src=source?.type==='wrap'?source.dataUrl:source;
  }
  return group;
}
function room(renderer) {
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x90949a);
  const box=new THREE.BoxGeometry(0.7,4.5,.1);
  for(let i=0;i<10;i++){
    const angle=i*TAU/10;
    const mesh=new THREE.Mesh(box,new THREE.MeshBasicMaterial({color:i%2?0x4b4c51:0xffffff}));
    mesh.position.set(Math.sin(angle)*3,0,Math.cos(angle)*3);mesh.rotation.y=angle;scene.add(mesh);
  }
  const top=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
  top.position.y=3;top.rotation.x=Math.PI/2;scene.add(top);
  const generator=new THREE.PMREMGenerator(renderer),target=generator.fromScene(scene,.04);
  scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});generator.dispose();return target;
}

export class Catalog {
  constructor(stage, callback, {wheelNavigation=true,landingFraming=false}={}) {
    this.stage=stage;this.wheelNavigation=wheelNavigation;this.landingFraming=landingFraming;this.onSelect=callback;this.mode='disc';this.items=[];this.index=0;this.position=0;this.target=0;
    this.objects=new Map();this.flip=0;this.inspection={pad:{x:0,y:0},mouse:{x:0,y:0}};this.wheelEnergy=0;this.wheelTime=0;this.wheelStep=0;
    this.canvas=document.querySelector('#scribble');this.ctx=this.canvas.getContext('2d');this.fallback=document.querySelector('#fallback');
    try {
      this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=THREE.SRGBColorSpace;
      this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.86;
      stage.prepend(this.renderer.domElement);
      this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(40,1,.1,80);this.camera.position.z=4.4;this.camera.updateMatrixWorld();
      this.parent=new THREE.Group();this.parent.rotation.set(-Math.PI/6,-Math.PI/6,0);this.scene.add(this.parent);
      this.scene.add(new THREE.AmbientLight(0xffffff,.3));
      const light=(color,power,x,y,z)=>{const a=new THREE.DirectionalLight(color,power);a.position.set(x,y,z);this.scene.add(a);};
      light(0xfff0d9,.75,3.5,-8,4);light(0x499ff5,.75,-4,1,-2);light(0xffffff,1.9,0,5,3);
      this.environment=room(this.renderer);this.scene.environment=this.environment.texture;
      this.normals=[surfaceTexture(),surfaceTexture(true),hubTexture()];
      this.renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;this.renderer.domElement.hidden=true;this.updateFallback();});
    } catch (error) { console.warn('3D unavailable',error);this.lost=true; }
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(stage);
    this.observer=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;this.request();});this.observer.observe(stage);
    this.visibilityHandler=()=>{this.last=0;this.request();};document.addEventListener('visibilitychange',this.visibilityHandler);
    this.motionHandler=()=>{this.position=this.target;this.request();};reduced.addEventListener('change',this.motionHandler);
    this.bind();this.resize();
  }
  setItems(items, index=0) {
    this.items=items;this.index=clamp(index,0,Math.max(0,items.length-1));this.position=this.target=this.index;this.flip=0;
    this.clear();this.updateFallback();this.request();
  }
  setMode(mode) {
    if(this.mode===mode)return;this.mode=mode;this.flip=0;this.clear();this.updateFallback();this.request();
  }
  setArtwork(id,art,kind=this.mode) {
    const item=this.items.find(g=>g.id===id);if(!item)return;item.artwork={...item.artwork,[kind]:art};
    if(kind!==this.mode)return;
    for(const [index,obj] of this.objects){if(this.items[index]?.id===id){this.disposeObject(obj);this.objects.delete(index);}}
    this.updateFallback();this.request();
  }
  select(index, immediate=false) {
    const next=clamp(Math.round(index),0,Math.max(0,this.items.length-1));
    if(next!==this.index){this.index=next;this.flip=0;this.onSelect(next);}
    this.target=next;if(immediate||reduced.matches)this.position=next;
    this.updateFallback();this.request();
  }
  turn(){if(this.items.length){this.flip=this.flip===0?Math.PI:0;this.request();}}
  inspect(x=0,y=0,source='pad'){
    const previous=this.inspection[source],next={x:clamp(x,-1,1),y:clamp(y,-1,1)};
    if(Math.abs(previous.x-next.x)<.002&&Math.abs(previous.y-next.y)<.002)return;
    this.inspection[source]=next;this.request();
  }
  hitsSelected(event){
    if(!this.renderer||this.lost||!this.items.length)return false;
    const bounds=this.stage.getBoundingClientRect(),ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((event.clientX-bounds.left)/bounds.width*2-1,-((event.clientY-bounds.top)/bounds.height*2-1)),this.camera);
    const obj=this.objects.get(this.index);
    return Boolean(obj&&ray.intersectObject(obj,true).length);
  }
  resize() {
    this.width=this.stage.clientWidth;this.height=this.stage.clientHeight;
    if(!this.width||!this.height)return;
    const dpr=Math.min(devicePixelRatio,1.5);
    this.canvas.width=this.width*dpr;this.canvas.height=this.height*dpr;this.ctx.setTransform(dpr,0,0,dpr,0,0);
    if(this.renderer&&!this.lost){this.renderer.setSize(this.width,this.height,false);this.camera.aspect=this.width/this.height;this.camera.updateProjectionMatrix();this.fit();}
    this.request();
  }
  fit(){
    // Preserve the carousel perspective; use more of the available stage height.
    const corners=[];const x=this.mode==='disc'?1:.99*CASE_LAYOUT.panel/CASE_LAYOUT.height,y=this.mode==='disc'?1:.99;
    for(let i=0;i<4;i++)corners.push(new THREE.Vector3((i&1?1:-1)*x,(i&2?1:-1)*y,0));
    let lo=.2,hi=2;
    for(let n=0;n<24;n++){
      const s=(lo+hi)/2;this.parent.scale.setScalar(s);this.parent.updateMatrixWorld(true);
      const fits=corners.every(v=>{const p=v.clone().applyMatrix4(this.parent.matrixWorld).project(this.camera);return Math.abs(p.x)<.72&&Math.abs(p.y)<.88;});
      if(fits)lo=s;else hi=s;
    }
    this.parent.scale.setScalar(Math.min(lo,1.16));
  }
  findObjects() {
    const all=this.items.length?this.items:[{id:'empty',title:'Tu próxima partida'}];
    const start=Math.max(0,Math.floor(this.position)-4),end=Math.min(all.length-1,Math.ceil(this.position)+4);
    for(const [i,object] of this.objects)if(i<start||i>end){this.disposeObject(object);this.objects.delete(i);}
    for(let i=start;i<=end;i++){
      if(this.objects.has(i))continue;
      const item=all[i],obj=this.mode==='disc'?disc(item.title,item.artwork?.disc,this.normals,()=>this.request()):gameCase(item.title,item.artwork?.case,()=>this.request());
      obj.userData.index=i;obj.userData.animated=false;this.parent.add(obj);this.objects.set(i,obj);
    }
  }
  disposeObject(object){
    this.parent?.remove(object);
    for(const tex of object.userData.textures||[object.userData.texture]){tex.userData.disposed=true;tex.dispose();}
    const materials=new Set();object.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});materials.forEach(m=>m.dispose());
  }
  clear(){for(const object of this.objects.values())this.disposeObject(object);this.objects.clear();if(this.renderer&&!this.lost)this.fit();}
  request(){if(this.lost||this.pending||document.hidden||this.visible===false)return;this.pending=requestAnimationFrame(t=>this.frame(t));}
  frame(time){
    this.pending=0;if(document.hidden||this.visible===false)return;
    const dt=this.last?Math.min((time-this.last)/1000,.05):1/60;this.last=time;
    const prev=this.position;
    if(reduced.matches)this.position=this.target;else if(!this.dragging)this.position=damp(this.position,this.target,10,dt);
    if(Math.abs(this.position-this.target)<.002&&!this.dragging)this.position=this.target;
    const velocity=(this.position-prev)/dt;this.findObjects();let moving=Math.abs(this.position-this.target)>.002||this.dragging;
    const narrow=this.width<=991;
    const inspection=this.pointer?.kind==='rotate'?this.inspection.mouse:this.inspection.pad;
    for(const [i,obj] of this.objects){
      const m=i-this.position,theta=.35*m,dist=Math.abs(m);
      let px=narrow?2.2*m:Math.sin(theta)*2.3*2.4;
      let py=narrow?-.45*Math.min(dist,2.5):.06*(1-Math.min(dist,1));
      let pz=narrow?-.5*Math.min(dist,2.5):(1-Math.cos(theta))*2.4;
      const active=i===this.index;let scale=1-.2*Math.min(dist,1);
      if(this.landingFraming){
        const local=landingPosition(m).applyQuaternion(this.parent.quaternion.clone().invert());
        ({x:px,y:py,z:pz}=local);
      }
      const yaw=(narrow?0:-theta)+(active?this.flip+inspection.x*.67:0)-clamp(.055*velocity,-.3,.3);
      const pitch=active?inspection.y*.55:0;
      const rate=Math.max(6.5,15-1.15*dist);
      const immediate=!obj.userData.animated||reduced.matches;
      const update=(old,v)=>immediate?v:damp(old,v,rate,dt);
      obj.position.set(update(obj.position.x,px),update(obj.position.y,py),update(obj.position.z,pz));
      if(this.landingFraming){
        const center=obj.position.clone().multiplyScalar(this.parent.scale.x).applyQuaternion(this.parent.quaternion);
        const limit=landingScaleLimit(center,this.camera.position.z,this.camera.fov,this.parent.scale.x,this.mode);
        scale=Math.min(scale,limit);
        obj.scale.setScalar(Math.min(limit,update(obj.scale.x,scale)));
      }else obj.scale.setScalar(update(obj.scale.x,scale));
      obj.rotation.y=update(obj.rotation.y,yaw);
      obj.rotation.x=update(obj.rotation.x,pitch);
      obj.userData.animated=true;
      moving ||= Math.abs(obj.position.x-px)>.002||Math.abs(obj.rotation.y-yaw)>.002||Math.abs(obj.rotation.x-pitch)>.002||Math.abs(obj.scale.x-scale)>.002;
    }
    this.renderer.render(this.scene,this.camera);this.drawScribble(time);
    if(moving||this.hover)this.request();else this.last=0;
  }
  drawScribble(time){
    this.ctx.clearRect(0,0,this.width,this.height);
    if(!this.hover||reduced.matches||this.mode!=='disc'||this.dragging||!this.items.length)return;
    const obj=this.objects.get(this.index);if(!obj)return;
    const progress=clamp((time-this.hoverStart)/680,0,1);
    this.ctx.strokeStyle='#171717';this.ctx.lineWidth=1.1;
    for(let k=0;k<2;k++){
      this.ctx.beginPath();
      for(let j=0;j<=24*progress;j++){
        const a=j/24*TAU,r=1.06+k*.045+Math.sin(j*12.98+Math.floor(time/100)+k)*.028;
        const p=obj.localToWorld(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,.015)).project(this.camera);
        const x=(p.x*.5+.5)*this.width,y=(-p.y*.5+.5)*this.height;
        if(!j)this.ctx.moveTo(x,y);else this.ctx.lineTo(x,y);
      }
      this.ctx.stroke();
    }
  }
  updateFallback(){
    if(!this.lost)return;
    this.fallback.hidden=false;this.fallback.classList.toggle('case',this.mode==='case');this.fallback.replaceChildren();
    const item=this.items[this.index],art=item?.artwork?.[this.mode];
    const el=document.createElement(art?'img':'span');
    if(art){el.src=typeof art==='object'?art.dataUrl:art;el.alt=item.title;el.classList.toggle('front-only',art?.type==='front');}else el.textContent=item?.title||'Tu próxima partida';
    this.fallback.append(el);
  }
  bind(){
    const stage=this.stage;
    stage.addEventListener('pointermove',e=>{
      if(!this.pointer){
        if(!this.renderer||this.lost||e.pointerType==='touch')return;
        const hover=this.hitsSelected(e);
        if(hover!==this.hover){this.hover=hover;this.hoverStart=performance.now();this.request();}
        return;
      }
      const dx=e.clientX-this.pointer.x,dy=e.clientY-this.pointer.y;
      if(!this.pointer.kind&&Math.hypot(dx,dy)>5){this.pointer.kind=this.pointer.onItem?'rotate':'browse';this.dragging=true;stage.classList.add('dragging');}
      if(this.pointer.kind==='rotate')this.inspect(dx/180,dy/180,'mouse');
      if(this.pointer.kind==='browse'){
        this.position=clamp(this.pointer.start-dx/Math.max(110,this.width*.22),0,Math.max(0,this.items.length-1));this.target=this.position;
      }
      if(this.pointer.kind)this.request();
    });
    stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;this.pointer={x:e.clientX,y:e.clientY,start:this.position,onItem:e.pointerType==='mouse'&&this.hitsSelected(e)};stage.setPointerCapture(e.pointerId);});
    const release=()=>{if(!this.pointer)return;const browse=this.pointer.kind==='browse';this.pointer=null;this.dragging=false;this.inspect(0,0,'mouse');stage.classList.remove('dragging');if(browse)this.select(this.position);this.request();};
    stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
    stage.addEventListener('pointerleave',()=>{this.hover=false;this.request();});stage.addEventListener('blur',()=>{this.hover=false;this.request();});
    stage.addEventListener('wheel',e=>{
      if(!this.items.length||!this.wheelNavigation)return;e.preventDefault();
      const delta=e.deltaMode===1?e.deltaY*16:Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if(Math.abs(delta)<.3)return;
      const now=performance.now(),elapsed=now-this.wheelTime,direction=Math.sign(delta);
      this.wheelEnergy=elapsed>150||this.wheelDirection!==direction?0:this.wheelEnergy*Math.exp(-elapsed/550);
      this.wheelEnergy+=Math.min(24,Math.abs(delta));this.wheelTime=now;this.wheelDirection=direction;
      if(this.wheelEnergy>=6&&now-this.wheelStep>(Math.abs(delta)>30?90:190)){this.select(this.index+direction);this.wheelEnergy=0;this.wheelStep=now;}
    },{passive:false});
    stage.addEventListener('keydown',e=>{
      const actions={ArrowLeft:()=>this.select(this.index-1),ArrowRight:()=>this.select(this.index+1),Home:()=>this.select(0),End:()=>this.select(this.items.length-1),' ':()=>this.turn()};
      if(actions[e.key]){e.preventDefault();actions[e.key]();}
    });
  }
}
