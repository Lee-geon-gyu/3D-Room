import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function vehicleGeometry(){
 const parts=[];
 const add=(width,height,depth,x,y,z,color)=>{
  const part=new T.BoxGeometry(width,height,depth).translate(x,y,z);
  const tint=new Float32Array(part.attributes.position.count*3);
  for(let i=0;i<tint.length;i+=3)tint.set(color,i);
  part.setAttribute('color',new T.BufferAttribute(tint,3));parts.push(part);
 };
 add(2.05,.70,4.65,0,.63,0,[.045,.06,.075]);
 add(1.72,.49,2.35,0,1.13,-.21,[.081,.105,.133]);
 for(const side of [-1,1]){
  add(.47,.22,.32,side*.69,.80,2.29,[3.6,3.03,2.36]);
  add(.48,.23,.31,side*.73,.80,-2.29,[2.5,.075,.048]);
 }
 const geometry=mergeGeometries(parts);parts.forEach(part=>part.dispose());return geometry;
}

const glowVertex=`varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`;
const glowFragment=`varying vec2 vUv;
 void main(){
  float spread=mix(.19,.48,vUv.y);
  float edge=abs(vUv.x-.5)/spread;
  float pool=exp(-edge*edge*2.5)*pow(1.-vUv.y,1.8);
  float source=smoothstep(0.,.12,vUv.y);
  gl_FragColor=vec4(1.,.73,.43,pool*source*.48);
  #include <colorspace_fragment>
 }`;

export function createGalleryTraffic(xRoads,zRoads,groundY,rotation){
 const group=new T.Group();group.name='Night_Traffic';group.rotation.y=rotation;
 let seed=105511;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const vehicles=[];
 function avenue(axis,across,along){
  const center=(across.length-1)/2,start=along[center-12].at,end=along[center+12].at;
  for(let i=center-9;i<=center+9;i++){
   const route=across[i];
   if(route.width<22&&i%2!==0)continue;
   const count=route.width>=22?13:8;
   for(const direction of [-1,1]){
    const span=end-start,step=span/count,speed=10.1+random()*5.4,phase=random()*Math.PI*2;
    const lane=route.at+direction*route.width*.24;
    for(let n=0;n<count;n++){
     vehicles.push({axis,lane,start,span,direction,speed,phase,offset:(n+.18+random()*.58)*step});
    }
   }
  }
 }
 avenue('x',xRoads,zRoads);avenue('z',zRoads,xRoads);
 const bodies=new T.InstancedMesh(vehicleGeometry(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),vehicles.length);
 bodies.name='Moving_Car_Bodies_And_Lights';bodies.instanceMatrix.setUsage(T.DynamicDrawUsage);bodies.frustumCulled=false;
 const beam=new T.PlaneGeometry(9,17).rotateX(-Math.PI/2).translate(0,.25,10.5);
 const beams=new T.InstancedMesh(beam,new T.ShaderMaterial({vertexShader:glowVertex,fragmentShader:glowFragment,transparent:true,
  blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide}),vehicles.length);
 beams.name='Moving_Headlight_Pools';beams.frustumCulled=false;
 beams.instanceMatrix=bodies.instanceMatrix;
 group.add(bodies,beams);
 const pose=new T.Object3D();
 function update(seconds){
  for(let i=0;i<vehicles.length;i++){
   const car=vehicles[i];
   const distance=car.offset+seconds*car.speed+12*Math.sin(seconds*.14+car.phase);
   const progress=T.MathUtils.euclideanModulo(distance,car.span);
   const along=car.start+(car.direction>0?progress:car.span-progress);
   const vertical=car.axis==='x';
   pose.position.set(vertical?car.lane:along,groundY,vertical?along:car.lane);
   pose.rotation.y=vertical?(car.direction>0?0:Math.PI):car.direction*Math.PI/2;
   pose.updateMatrix();bodies.setMatrixAt(i,pose.matrix);
  }
  bodies.instanceMatrix.needsUpdate=true;
 }
 update(0);
 return {group,update};
}
