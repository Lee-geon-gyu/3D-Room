import {Box3,Color,DataTexture,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,PlaneGeometry,RGBAFormat,RepeatWrapping,Vector3} from 'three';

export const planterRim=.56;
export const planterSoil=.492;
const up=new Vector3(0,1,0);

export function measureTree(plant){
 plant.updateMatrixWorld(true);
 const bounds=new Box3().setFromObject(plant);
 const height=bounds.max.y-bounds.min.y;
 const sampleTop=bounds.min.y+height*.019;
 const trunk=new Box3(),point=new Vector3();
 plant.traverse(part=>{
  if(!part.isMesh)return;
  const positions=part.geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld);
   if(point.y<=sampleTop)trunk.expandByPoint(point);
  }
 });
 const root=trunk.getCenter(new Vector3());
 root.y=bounds.min.y;
 return {height,root};
}

export function plantTree(source,{height,root},x,z,treeHeight,yaw){
 const group=new Group();group.name='Centered_Olive_Above_Soil';
 const plant=source.clone(true);
 plant.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
 group.add(plant);
 const scale=treeHeight/height;
 const anchor=root.clone().applyAxisAngle(up,yaw).multiplyScalar(scale);
 group.rotation.y=yaw;group.scale.setScalar(scale);
 group.position.set(x-anchor.x,planterSoil-.016-anchor.y,z-anchor.z);
 return group;
}

export function planterSoilGeometry(seed){
 const geometry=new PlaneGeometry(.934,.934,30,30);
 geometry.rotateX(-Math.PI/2);
 const position=geometry.getAttribute('position');
 const colors=[];
 const dark=new Color(0x433022),earth=new Color(0x7c6047),tint=new Color();
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i),grain=random();
  const inset=Math.min(1,4*(1-Math.max(Math.abs(x),Math.abs(z))/.467));
  const ripple=.005*Math.sin(x*19+z*27)+.003*Math.sin(x*31-z*16);
  position.setY(i,planterSoil+inset*(ripple+.015*(grain-.5)));
  tint.copy(dark).lerp(earth,grain*.65+.20*(.5+.5*Math.sin(x*24-z*17)));
  colors.push(tint.r,tint.g,tint.b);
 }
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 return geometry;
}

export function planterSoilGrain(){
 const size=96,data=new Uint8Array(size*size*4);
 let seed=17431;
 for(let i=0;i<data.length;i+=4){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const tone=111+Math.floor(144*(seed/4294967296)**1.7);
  data[i]=tone;data[i+1]=tone;data[i+2]=tone;data[i+3]=255;
 }
 const grain=new DataTexture(data,size,size,RGBAFormat);
 grain.wrapS=grain.wrapT=RepeatWrapping;grain.repeat.set(3.8,3.8);
 grain.generateMipmaps=true;grain.minFilter=LinearMipmapLinearFilter;grain.magFilter=LinearFilter;
 grain.needsUpdate=true;
 return grain;
}
