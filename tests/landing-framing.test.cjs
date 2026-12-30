const test=require('node:test');
const assert=require('node:assert/strict');

test('landing carousel keeps discs and cases inside the vertical camera bounds at all scroll offsets',async()=>{
  globalThis.matchMedia=()=>({matches:false});
  const THREE=await import('three');
  const {landingPosition,landingScaleLimit}=await import('../src/renderer/catalog.js');
  const {DVD_CASE}=await import('../src/renderer/dvd-case.mjs');
  const camera=new THREE.PerspectiveCamera(40,1855/720,.1,80);
  camera.position.z=4.4;camera.updateMatrixWorld();
  for(const mode of ['disc','case']){
    const radius=mode==='disc'?1.001:Math.hypot(DVD_CASE.width/2+.002,DVD_CASE.height/2,DVD_CASE.depth/2+.002);
    for(const parentScale of [.2,.5,.85,1.16]){
      for(let offset=-4;offset<=4;offset+=.125){
        const center=landingPosition(offset).multiplyScalar(parentScale);
        const scale=Math.min(1-.2*Math.min(Math.abs(offset),1),landingScaleLimit(center,camera.position.z,camera.fov,parentScale,mode));
        assert.ok(scale>0);
        // Sample the enclosing sphere's vertical depth profile, covering any object rotation.
        for(let angle=0;angle<Math.PI*2;angle+=Math.PI/90){
          const p=center.clone().add(new THREE.Vector3(0,Math.sin(angle),Math.cos(angle)).multiplyScalar(radius*scale*parentScale)).project(camera);
          assert.ok(Math.abs(p.y)<.95,`${mode} offset ${offset} clipped vertically: ${p.y}`);
        }
      }
    }
  }
  // Horizontal framing remains free: distant items can leave the viewport.
  assert.ok(landingPosition(4).project(camera).x>1);
});
