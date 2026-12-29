const test=require('node:test');
const assert=require('node:assert/strict');

test('DVD housing keeps the original insert proportions and depth',async()=>{
  const {DVD_CASE,roundedShell}=await import('../src/renderer/dvd-case.mjs');
  const {width,height,depth,radius,bevel,seam}=DVD_CASE;
  const {CASE_LAYOUT}=require('../src/core/case-layout.cjs');
  assert.ok(Math.abs(width/height-CASE_LAYOUT.panel/CASE_LAYOUT.height)<1e-12);
  assert.ok(Math.abs(depth/height-CASE_LAYOUT.spine/CASE_LAYOUT.height)<1e-12);
  const half=(depth-seam)/2,geometry=roundedShell(width,height,half,radius,bevel,.014);
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox,epsilon=.001;
  assert.ok(Math.abs(bounds.max.x-bounds.min.x-width)<epsilon);
  assert.ok(Math.abs(bounds.max.y-bounds.min.y-height)<epsilon);
  assert.ok(Math.abs(bounds.max.z-bounds.min.z-half)<epsilon);
  assert.ok(geometry.attributes.position.count>36,'rounded bevel has more vertices than a plain box');
  geometry.dispose();
});
test('rounded sleeve has normalized artwork UVs across the entire panel',async()=>{
  const {DVD_CASE,sleeveGeometry}=await import('../src/renderer/dvd-case.mjs');
  const geometry=sleeveGeometry(DVD_CASE.width*DVD_CASE.sleeveScale,DVD_CASE.height*DVD_CASE.sleeveScale,.022);
  const uv=geometry.attributes.uv,position=geometry.attributes.position;
  let minU=1,maxU=0,minV=1,maxV=0;
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    minU=Math.min(minU,u);maxU=Math.max(maxU,u);minV=Math.min(minV,v);maxV=Math.max(maxV,v);
    assert.ok(Math.abs(u-(position.getX(i)/(DVD_CASE.width*DVD_CASE.sleeveScale)+.5))<1e-6);
  }
  assert.ok(minU<1e-6&&maxU>1-1e-6&&minV<1e-6&&maxV>1-1e-6);
  geometry.dispose();
});
