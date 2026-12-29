import * as THREE from 'three';
import { CASE_LAYOUT } from '../core/case-layout.cjs';

// The artwork dimensions are unchanged. Only the plastic housing and sleeve
// are modelled differently, so existing unfolded PNGs still use the same UVs.
export const DVD_CASE = Object.freeze({
  height:1.98,
  width:1.98*CASE_LAYOUT.panel/CASE_LAYOUT.height,
  depth:1.98*CASE_LAYOUT.spine/CASE_LAYOUT.height,
  radius:.044,
  bevel:.006,
  seam:.012,
  gripDepth:.022,
  gripBand:.024,
  gripHalf:.105,
  gripRamp:.060,
  sleeveScale:.974
});

// Rounded rectangular profile. The opening edge is straight at every height.
// Extra collinear samples let the central seam be recessed in 3D only.
export function roundedOutline(width,height,radius,edgeSamples=false){
  const x=width/2,y=height/2,r=Math.min(radius,x,y);
  const shape=new THREE.Shape();
  shape.moveTo(-x+r,-y);
  shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
  if(edgeSamples){
    const limit=DVD_CASE.gripHalf+DVD_CASE.gripRamp;
    for(let i=0;i<=22;i++)shape.lineTo(x,-limit+2*limit*i/22);
  }
  shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);
  shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);
  shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
  shape.closePath();
  return shape;
}

export function roundedShell(width,height,depth,radius,bevel,openingSide=0){
  if(openingSide)return openingShell(width,height,depth,radius,bevel,openingSide);
  const geometry=new THREE.ExtrudeGeometry(
    roundedOutline(width-2*bevel,height-2*bevel,radius-bevel),
    {depth:depth-2*bevel,steps:1,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:12}
  );
  geometry.translate(0,0,-(depth-2*bevel)/2);
  return geometry;
}

// Build a bevelled housing from cross-sectional rings. Only the inner lip of
// each half is indented: the outer face, paper sleeve and silhouette are intact.
// Separate cap vertices preserve flat front/back normals and avoid triangulating
// across the concave grip.
function openingShell(width,height,depth,radius,bevel,outerSign){
  const half=depth/2,levels=[];
  const bevelSteps=4,sideSteps=8;
  for(let i=0;i<=bevelSteps;i++){
    const a=i/bevelSteps*Math.PI/2;
    levels.push({z:-half+bevel*(1-Math.cos(a)),inset:bevel*(1-Math.sin(a))});
  }
  for(let i=1;i<sideSteps;i++)
    levels.push({z:-half+bevel+(depth-2*bevel)*i/sideSteps,inset:0});
  for(let i=bevelSteps;i>=0;i--){
    const a=i/bevelSteps*Math.PI/2;
    levels.push({z:half-bevel*(1-Math.cos(a)),inset:bevel*(1-Math.sin(a))});
  }
  const rings=levels.map(({z,inset})=>{
    const points=roundedOutline(width-2*inset,height-2*inset,radius-inset,true).getPoints(12);
    if(points[0].equals(points.at(-1)))points.pop();
    const innerDistance=half+outerSign*z;
    const lip=1-THREE.MathUtils.smoothstep(innerDistance,0,DVD_CASE.gripBand);
    return points.map(({x,y})=>{
      const along=1-THREE.MathUtils.smoothstep(Math.abs(y),DVD_CASE.gripHalf,DVD_CASE.gripHalf+DVD_CASE.gripRamp);
      // The left (hinge) edge, corners and outer faces are untouched.
      const recess=x>width/2-bevel*3?DVD_CASE.gripDepth*lip*along:0;
      return [x-recess,y,z];
    });
  });
  const count=rings[0].length,positions=rings.flat(2),indices=[];
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<count;i++){
    const a=r*count+i,b=r*count+(i+1)%count,c=b+count,d=a+count;
    indices.push(a,b,c,a,c,d);
  }
  for(const [ring,sign] of [[rings[0],-1],[rings.at(-1),1]]){
    const first=positions.length/3,center=first+count;
    positions.push(...ring.flat(),0,0,ring[0][2]);
    for(let i=0;i<count;i++){
      const a=first+i,b=first+(i+1)%count;
      if(sign===1)indices.push(center,a,b);else indices.push(center,b,a);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

// ShapeGeometry's default UVs use world coordinates. Normalize to the sleeve
// panel so the existing wrap mapping stays exact, with no stretching/cropping.
export function sleeveGeometry(width,height,radius){
  const geometry=new THREE.ShapeGeometry(roundedOutline(width,height,radius),12);
  const position=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/width+.5,position.getY(i)/height+.5);
  return geometry;
}
