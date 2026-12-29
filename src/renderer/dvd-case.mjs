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
  sleeveScale:.974
});

// Rounded rectangular profile, optionally with a shallow finger grip at
// the opening edge. The grip remains outside the printable sleeve.
export function roundedOutline(width,height,radius,grip=0){
  const x=width/2,y=height/2,r=Math.min(radius,x,y);
  const shape=new THREE.Shape();
  shape.moveTo(-x+r,-y);
  shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
  if(grip){
    const half=.13,curve=.045;
    shape.lineTo(x,-half-curve);
    shape.quadraticCurveTo(x,-half,x-grip,-half+curve);
    shape.lineTo(x-grip,half-curve);
    shape.quadraticCurveTo(x,half,x,half+curve);
  }
  shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);
  shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);
  shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
  shape.closePath();
  return shape;
}

export function roundedShell(width,height,depth,radius,bevel,grip=0){
  const geometry=new THREE.ExtrudeGeometry(
    roundedOutline(width-2*bevel,height-2*bevel,radius-bevel,grip),
    {depth:depth-2*bevel,steps:1,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:12}
  );
  geometry.translate(0,0,-(depth-2*bevel)/2);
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
