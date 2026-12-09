import {ExtrudeGeometry,Path,Shape,Vector2} from 'three';
import {galleryCorridor,galleryEntrance,gallerySlots} from '../navigation/galleryLayout.js';

const inset=.045;
const pierFace=6.83-.50/2;
const entryEdge=2.075;
export const portalCove={
 start:galleryCorridor.left-inset,end:galleryCorridor.right+inset,
 back:galleryCorridor.back+inset,front:galleryCorridor.front-inset,
};

function galleryWall(side){
 const wallX=side*(7-inset),pierX=side*(pierFace-inset);
 const piers=gallerySlots.filter(slot=>Math.sign(slot.x)===side).sort((a,b)=>side*(a.z-b.z));
 return piers.flatMap(({z})=>{
  const before=z-side*(2+inset),after=z+side*(2+inset);
  return [[wallX,before],[pierX,before],[pierX,after],[wallX,after]];
 });
}

// Trace the interior perimeter as one path, including the pier returns and
// both corridor thresholds. The elevator sill is the only interruption.
export const galleryCovePath=[
 [galleryEntrance.x-entryEdge,10-inset],[portalCove.end,10-inset],[portalCove.end,portalCove.front],
 [portalCove.start,portalCove.front],[portalCove.start,10-inset],[-7+inset,10-inset],
 ...galleryWall(-1),[-7+inset,-26+inset],[7-inset,-26+inset],...galleryWall(1),
 [portalCove.start,portalCove.back],[portalCove.end,portalCove.back],[portalCove.end,-6+inset],
 [27-inset,-6+inset],[27-inset,10-inset],[galleryEntrance.x+entryEdge,10-inset],
];

export function coveRibbon(path,width,bottom,height,closed=false){
 const points=path.map(([x,z])=>new Vector2(x,z));
 const edges=closed?points:points.slice(0,-1);
 const normals=edges.map((start,i)=>{
  const end=points[(i+1)%points.length];
  return new Vector2(start.y-end.y,end.x-start.x).normalize();
 });
 const left=[],right=[];
 for(const [i,point] of points.entries()){
  const before=normals[i-1]??(closed?normals.at(-1):normals[i]),after=normals[i]??before;
  const offset=before.clone().add(after).multiplyScalar(width/(2*(1+before.dot(after))));
  left.push(point.clone().add(offset));right.push(point.clone().sub(offset));
 }
 const shape=closed?new Shape(right):new Shape([...left,...right.reverse()]);
 if(closed)shape.holes.push(new Path(left));
 const geometry=new ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});
 geometry.rotateX(Math.PI/2);
 geometry.translate(0,bottom+height,0);
 return geometry;
}

export function rectangularCove(x,z,width,depth){
 return [[x-width/2,z-depth/2],[x+width/2,z-depth/2],[x+width/2,z+depth/2],[x-width/2,z+depth/2]];
}
