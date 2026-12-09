import * as T from 'three';
import {galleryCorridor,galleryElevation,galleryLobby,galleryRoom,galleryStoreyHeight} from '../navigation/galleryLayout.js';
import {createGalleryTraffic} from './GalleryTraffic.js';

export const cityStreetLevel=-galleryElevation;
const gridAngle=-.19,gridRadius=19;
const facadeColors=[0x192735,0x2a3037,0x34383d,0x242835,0x363038,0x233440];
const landmarks=new Map([
 ['2,-1',272],['3,1',237],['4,-3',290],['5,1',262],['7,-2',312],['8,2',231],
 ['-2,-3',241],['-5,0',284],['-5,-4',258],['-1,-7',308],['2,-7',235],
 ['3,5',223],['6,6',264],['-4,5',229],['-8,2',290],
]);

const vertex=`
 attribute vec4 building;
 varying vec3 localPoint,localNormal,worldPoint,tint;
 varying vec3 worldNormal;
 varying vec4 dimensions;
 void main(){
  localPoint=position*building.xyz;localNormal=normal;dimensions=building;tint=instanceColor;
  mat4 placement=modelMatrix*instanceMatrix;
  vec4 world=placement*vec4(position,1.);
  worldNormal=normalize(mat3(placement)*normal);
  worldPoint=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`;

const skyColor=`
 vec3 nightSky(vec3 direction){
  float altitude=max(0.,direction.y);
  vec3 zenith=vec3(.002,.005,.016);
  vec3 veil=mix(vec3(.014,.024,.045),vec3(.038,.028,.041),.5+.5*sin(direction.x*2.3+direction.z));
  float bands=sin(altitude*102.+6.*direction.z+3.*direction.x)*sin(altitude*39.-5.*direction.x);
  float cloud=.0019*bands*smoothstep(0.,.10,altitude)*exp(-4.*altitude);
  return mix(zenith,veil,exp(-11.*altitude))+cloud;
 }`;

const air=`
 ${skyColor}
 vec3 throughAir(vec3 color,vec3 point){
  vec3 view=point-cameraPosition;
  float distanceToEye=length(view);
  float haze=1.-exp(-distanceToEye*.00044);
  float distant=smoothstep(1350.,6200.,distanceToEye);
  vec3 veil=nightSky(normalize(view));
  float settlement=.66+.34*sin(view.x*.00076+view.z*.00115);
  vec3 nearHaze=mix(veil,vec3(.037,.025,.019)*settlement,.39*exp(-(point.y+382.)*.004));
  return mix(color,mix(nearHaze,veil,distant),mix(haze,1.,distant));
 }`;

const facade=`
 varying vec3 localPoint,localNormal,worldPoint,tint;
 varying vec3 worldNormal;
 varying vec4 dimensions;
 uniform float cityTime;
 #ifdef CITY_PHOTO_SURFACES
 uniform sampler2D cityAtlas;
 vec3 citySurface(vec2 uv,float panel){
  vec2 tile=vec2(mod(panel,2.),1.-floor(panel*.5));
  vec2 folded=vec2(1.-abs(2.*fract(uv.x*.5)-1.),fract(uv.y));
  vec2 coord=(tile+.038+folded*.924)*.5;
  return textureGrad(cityAtlas,coord,dFdx(uv)*.462,dFdy(uv)*.462).rgb;
 }
 #endif
 ${air}
 float randomCell(vec2 cell){return fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  vec3 side=abs(localNormal);
  bool roof=side.y>.5;
  float orientation=dot(localNormal,vec3(-.16,.50,.18));
  vec3 color=tint*(.66+orientation);
  if(!roof){
   float axis=side.x>.5 ? localPoint.z+dimensions.z*.5 : localPoint.x+dimensions.x*.5;
   float floorNumber=(worldPoint.y-(${cityStreetLevel.toFixed(3)}))/${galleryStoreyHeight.toFixed(3)};
   vec2 grid=vec2(axis/mix(2.65,4.3,fract(dimensions.w*.23)),floorNumber);
   vec2 footprint=max(fwidth(grid),vec2(.009));
   vec2 cell=floor(grid);
   vec2 uv=fract(grid);
   vec2 frame=vec2(mix(.10,.21,fract(dimensions.w*.45)),mix(.16,.27,fract(dimensions.w*.74)));
   vec2 opening=smoothstep(frame-footprint*.48,frame+footprint*.48,min(uv,1.-uv));
   float verticalLine=smoothstep(.035,.10,min(uv.x,1.-uv.x));
   float spandrel=smoothstep(.035,.13,min(uv.y,1.-uv.y));
   color*=.71+.19*spandrel+.10*verticalLine;
   float seed=dimensions.w+dot(localNormal,vec3(15.,0.,24.));
   float suite=randomCell(vec2(floor(cell.x*.5)+seed*23.,cell.y+seed));
   float floorState=randomCell(vec2(cell.y,seed*17.));
   float occupied=step(.78-floorState*.21,suite);
   float dimmer=pow(randomCell(cell+seed*.71),1.55);
   float buildingStyle=randomCell(vec2(dimensions.w,41.));
   float phase=randomCell(cell+seed*2.1);
   float roomDrift=sin(cityTime*(.33+phase*.37)+phase*6.283);
   float lighting=mix(.92+.10*roomDrift,.57+.43*smoothstep(-.45,.48,roomDrift),step(.82,phase));
   float temperature=smoothstep(.33,.82,randomCell(vec2(cell.y+seed,cell.x))+buildingStyle*.29);
   vec3 glow=mix(vec3(1.10,.65,.28),vec3(.44,.69,.93),temperature);
   glow*=1.-.38*smoothstep(.20,.62,uv.y);
   float detail=1.-smoothstep(.28,.9,max(footprint.x,footprint.y));
   float halo=(1.-smoothstep(.17,.58,length((uv-.5)*vec2(.83,1.))))*.10;
   float blinds=.77+.23*smoothstep(.38,.72,uv.y)*step(.38,fract(cell.x*.61+seed));
   vec3 litWindow=opening.x*opening.y*(vec3(.004,.006,.008)+glow*occupied*blinds*(.16+dimmer*1.48))+halo*glow*occupied*dimmer;
   litWindow*=lighting;
   color+=detail*litWindow+(1.-detail)*mix(vec3(.019,.025,.033),vec3(.044,.030,.018),buildingStyle);
   float oblique=1.-abs(dot(normalize(cameraPosition-worldPoint),normalize(worldNormal)));
   color+=vec3(.018,.033,.054)*oblique*oblique*(.20+.80*opening.x*opening.y);
   #ifdef CITY_PHOTO_SURFACES
    float panel=floor(min(2.99,buildingStyle*3.));
    vec2 mapUV=vec2(axis/mix(16.,23.,buildingStyle)+seed*.114,floorNumber/mix(3.7,4.7,buildingStyle)+seed*.161);
    vec3 photo=citySurface(mapUV,panel);
    float close=1.-smoothstep(1000.,2350.,length(worldPoint-cameraPosition));
    // Preserve visible office interiors on some blocks and let photographic glazing dominate others.
    float photoWeight=mix(.36,.83,step(.34,buildingStyle))*close;
    float brightRoom=smoothstep(.08,.34,dot(photo,vec3(.3,.59,.11)))*opening.x*opening.y;
    color=mix(color,photo*(.93+(lighting-1.)*brightRoom*.70)+tint*.44+litWindow*.12,photoWeight);
   #endif
  }else{
   vec2 roofGrid=localPoint.xz*.18;
   vec2 joints=min(fract(roofGrid),1.-fract(roofGrid));
   float roofDetail=1.-smoothstep(.10,.43,max(length(dFdx(roofGrid)),length(dFdy(roofGrid))));
   color*=1.0-.13*roofDetail*(1.-smoothstep(.006,.034,min(joints.x,joints.y)));
   #ifdef CITY_PHOTO_SURFACES
    vec3 photo=citySurface(localPoint.xz/10.0+dimensions.w*.07,3.);
    color=mix(color,photo*.58+tint*.45,.70*roofDetail);
   #endif
  }
  gl_FragColor=vec4(throughAir(color,worldPoint),1.);
  #include <colorspace_fragment>
 }`;

const solid=`
 varying vec3 localPoint,worldPoint,tint;
 varying vec4 dimensions;
 ${air}
 void main(){
  gl_FragColor=vec4(throughAir(tint,worldPoint),1.);
  #include <colorspace_fragment>
 }`;

const beacon=`
 varying vec3 worldPoint;
 varying vec4 dimensions;
 uniform float cityTime;
 ${air}
 void main(){
  float phase=fract(cityTime/(3.6+fract(dimensions.w)*1.4)+dimensions.w*.137);
  float blink=smoothstep(.02,.13,phase)*(1.-smoothstep(.19,.34,phase));
  gl_FragColor=vec4(throughAir(vec3(2.9,.15,.08)*(.13+blink),worldPoint),1.);
  #include <colorspace_fragment>
 }`;

const road=`
 varying vec3 localPoint,worldPoint,tint;
 varying vec4 dimensions;
 ${air}
 void main(){
  vec2 p=localPoint.xz+dimensions.xz*.5;
  float wide=step(22.,dimensions.x);
  float sides=min(p.x,dimensions.x-p.x);
  float width=fwidth(p.x);
  float pavement=1.-smoothstep(1.2-width,1.2+width,sides);
  vec3 color=tint+vec3(.013,.014,.018)*pavement;
  float center=abs(p.x-dimensions.x*.5);
  float dash=step(.6,fract(p.y*.108));
  float resolved=1.-smoothstep(.42,2.0,width);
  color+=vec3(.070,.051,.025)*(1.-smoothstep(.07,.20+width,center))*dash*resolved*wide;
  float spacing=20.5+fract(dimensions.w*.23)*5.;
  float lampDistance=abs(fract((p.y+dimensions.w)/spacing)-.5)*spacing;
  float lampWash=(sides-2.55)*.36,lampCore=(sides-1.33)*2.;
  float wash=exp(-lampDistance*lampDistance*.019-lampWash*lampWash);
  float signal=exp(-lampDistance*lampDistance*.78-lampCore*lampCore);
  float lampMix=.66+.34*fract(sin(floor((p.y+dimensions.w)/spacing+.35)*76.3+dimensions.w)*31543.3);
  vec3 lamp=mix(vec3(.50,.25,.081),vec3(.38,.32,.24),fract(dimensions.w*.12))*(wash*.43+signal*1.2)*lampMix;
  color+=lamp*(1.-smoothstep(4.,18.,fwidth(p.y)));
  gl_FragColor=vec4(throughAir(color,worldPoint),1.);
  #include <colorspace_fragment>
 }`;

function streets(random,origin){
 const axes=[origin];
 for(let i=1;i<=gridRadius;i++){
  axes.push(axes.at(-1)+84+random()*54);
  axes.unshift(axes[0]-84-random()*54);
 }
 return axes.map((at,index)=>({at,width:index===gridRadius?30:index%5===0?24:12+random()*5}));
}

export function createGalleryCity(cityAtlas){
 const group=new T.Group();group.name='Real_Depth_City_Below_100F';
 let seed=230367;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const buildings=[],ground=[],roads=[],roofEquipment=[],roofLights=[];
 const cityTime={value:0};
 const groundY=cityStreetLevel;
 const color=new T.Color();
 const local=(items,x,y,z,w,h,d,tint,angle=0)=>{
  items.push({x,y,z,w,h,d,tint,angle});
 };
 const standing=(items,x,z,w,h,d,base,tint)=>local(items,x,base+h/2,z,w,h,d,tint);
 const xRoads=streets(random,-45),zRoads=streets(random,-36);
 const left=xRoads[0].at,right=xRoads.at(-1).at,back=zRoads[0].at,front=zRoads.at(-1).at;
 // Keep the base below the street meshes at long viewing distances.
 local(ground,0,groundY-7.5,0,15800,1.1,15800,0x10131b);

 // Continuous east-west streets meet north-south segments at exact endpoints.
 for(const {at,width} of zRoads)local(roads,(left+right)/2,groundY-.09,at,width,.10,right-left,0x1e2230,Math.PI/2);
 for(const {at,width} of xRoads){
  for(let j=0;j<zRoads.length-1;j++){
   const a=zRoads[j].at+zRoads[j].width/2,b=zRoads[j+1].at-zRoads[j+1].width/2;
   local(roads,at,groundY-.09,(a+b)/2,width,.10,b-a,0x1c202c);
  }
 }
 for(let i=0;i<xRoads.length-1;i++)for(let j=0;j<zRoads.length-1;j++){
  const ix=i-gridRadius,iz=j-gridRadius;
  const a=xRoads[i].at+xRoads[i].width/2,b=xRoads[i+1].at-xRoads[i+1].width/2;
  const c=zRoads[j].at+zRoads[j].width/2,d=zRoads[j+1].at-zRoads[j+1].width/2;
  const x=(a+b)/2,z=(c+d)/2,w=b-a,l=d-c;
  if(Math.hypot(x-10,z+4)<54)continue;
  const tower=landmarks.get(`${ix},${iz}`);
  const downtown=Math.max(Math.exp(-Math.hypot(ix-3,iz+1)*.12),Math.exp(-Math.hypot(ix+5,iz-3)*.18));
  const park=!tower&&random()<.06;
  local(ground,x,groundY+.17,z,w,.27,l,park?0x202d30:0x2b2c35);
  if(park){
   local(ground,x,groundY+.34,z,2.3,.13,l*.98,0x4f4942);
   const walk=(w*.98-2.3)/2;
   for(const side of [-1,1])local(ground,x+side*(1.15+walk/2),groundY+.34,z,walk,.13,2.3,0x4f4942);
   continue;
  }
  // Pedestrian-scale podiums with finer four-lot coverage, then quieter
  // single-podium blocks farther out. Landmark roofs have real setbacks.
  const lotCount=tower||Math.max(Math.abs(ix),Math.abs(iz))>12?1:4;
  for(let plot=0;plot<lotCount;plot++){
   const cx=lotCount===1?x:x+(plot%2-.5)*w*.46;
   const cz=lotCount===1?z:z+(Math.floor(plot/2)-.5)*l*.46;
   const bw=w*(lotCount===1?.61:.38)*(.72+random()*.28);
   const depth=l*(lotCount===1?.59:.38)*(.75+random()*.25);
   const height=tower??(12+18*random()+174*downtown*Math.pow(random(),3.9));
   const base=groundY+.30,style=facadeColors[Math.floor(random()*facadeColors.length)];
   const podium=tower?18+random()*14:Math.min(height*.38,10+random()*7);
   standing(buildings,cx,cz,bw,podium,depth,base,style);
   const setback=tower ? .76 : .72+random()*.19;
   const xOffset=bw*(1-setback)*(.32-random()*.64),zOffset=depth*(1-setback)*(.32-random()*.64);
   const shoulder=tower&&random()<.72?height*(.74+random()*.14):height;
   standing(buildings,cx+xOffset,cz+zOffset,bw*setback,shoulder-podium,depth*setback,base+podium,style);
   const crownX=cx+xOffset+(shoulder<height?bw*.08:0),crownZ=cz+zOffset-(shoulder<height?depth*.06:0);
   if(shoulder<height)standing(buildings,crownX,crownZ,bw*setback*.68,height-shoulder,depth*setback*.65,base+shoulder,style);
   const cap=tower?7+random()*15:1.3+random()*3.7;
   standing(buildings,crownX,crownZ,bw*setback*.55,cap,depth*setback*.54,base+height,style);
   const roofY=base+height+cap;
   const roofWidth=bw*setback*.55,roofDepth=depth*setback*.54;
   if(tower||((ix*7+iz*5+plot)%3===0&&Math.max(Math.abs(ix),Math.abs(iz))<9)){
    for(const side of [-1,1]){
     local(roofEquipment,crownX+side*(roofWidth*.5-.20),roofY+.37,crownZ,.38,.92,roofDepth,0x40444a);
     local(roofEquipment,crownX,roofY+.37,crownZ+side*(roofDepth*.5-.20),roofWidth-.76,.92,.38,0x41454d);
    }
    for(let unit=0;unit<3;unit++){
     const dx=(unit-1)*roofWidth*.22;
     standing(roofEquipment,crownX+dx,crownZ+roofDepth*.18,roofWidth*.155,.95+unit*.21,roofDepth*.24,roofY,0x5e6264);
     standing(roofEquipment,crownX+dx,crownZ+roofDepth*.18,roofWidth*.12,.19,roofDepth*.17,roofY+.95+unit*.21,0x262e33);
    }
   }
   if(tower){
    standing(roofEquipment,crownX,crownZ,1.04,cap*.84,1.04,roofY,0x62666a);
    standing(roofLights,crownX,crownZ,1.55,1.22,1.55,roofY+cap*.84,0xc95f52);
    const roofEdge=shoulder<height?shoulder:height;
    const spineHeight=roofEdge-podium;
    const edgeX=cx+xOffset+bw*setback*.5,edgeZ=cz+zOffset+depth*setback*.5;
    standing(roofEquipment,edgeX-.36,edgeZ-.39,.94,spineHeight,1.04,base+podium,0x3a4149);
    local(roofEquipment,cx+xOffset,base+roofEdge+.14,edgeZ,bw*setback*.87,.31,.72,0x867965);
   }
  }
 }

 // Lower, irregular suburbs carry the skyline beyond the detailed street grid.
 // Their roofs and lights dissolve into the same atmosphere as the sky.
 for(let x=-6390;x<=6390;x+=108)for(let z=-6390;z<=6390;z+=108){
  const radius=Math.hypot(x,z);
  if((x>left-42&&x<right+42&&z>back-42&&z<front+42)||radius>7120)continue;
  const district=.51+.22*Math.sin(x*.0009+z*.0017)+.19*Math.cos(z*.0019-x*.0006);
  if(random()>district*(1.04-radius/16000))continue;
  const cx=x+(random()-.5)*51,cz=z+(random()-.5)*51;
  const width=22+random()*36,depth=24+random()*39;
  const height=8+random()*29+71*Math.pow(random(),7.4);
  standing(buildings,cx,cz,width,height,depth,groundY,facadeColors[Math.floor(random()*facadeColors.length)]);
 }

 const dummy=new T.Object3D();
 const append=(name,items,fragment,rotation)=>{
  const geometry=new T.BoxGeometry();
  const material=new T.ShaderMaterial({name,vertexShader:vertex,fragmentShader:fragment,uniforms:{cityTime},toneMapped:false,fog:false});
  if(fragment===facade&&cityAtlas){
   material.defines.CITY_PHOTO_SURFACES=1;
   material.uniforms.cityAtlas={value:cityAtlas};
  }
  const mesh=new T.InstancedMesh(geometry,material,items.length);mesh.name=name;
  const attributes=new Float32Array(items.length*4);
  for(const [i,b] of items.entries()){
   dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.rotation.y=b.angle;dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setHex(b.tint));
   attributes.set([b.w,b.h,b.d,random()*50],i*4);
  }
  geometry.setAttribute('building',new T.InstancedBufferAttribute(attributes,4));
  mesh.rotation.y=rotation;mesh.computeBoundingSphere();group.add(mesh);
 };
 append('Urban_Towers_And_Rooftops',buildings,facade,-gridAngle);
 append('Urban_Block_And_Roof_Finishes',ground,solid,-gridAngle);
 append('Parapets_Mechanical_Roofs_And_Tower_Fins',roofEquipment,solid,-gridAngle);
 append('Pulsing_Rooftop_Beacons',roofLights,beacon,-gridAngle);
 append('Street_Grid_and_Warm_Streetlights',roads,road,-gridAngle);
 const traffic=createGalleryTraffic(xRoads,zRoads,groundY,-gridAngle);group.add(traffic.group);

 const host=[];
 for(const b of [galleryRoom,galleryLobby,galleryCorridor]){
  const w=b.right-b.left,d=b.front-b.back,x=(b.left+b.right)/2,z=(b.back+b.front)/2;
  standing(host,x,z,w,-.19-groundY,d,groundY,0x36404d);
  standing(host,x,z,w+.12,.18,d+.12,-.19,0x353b46);
 }
 append('Host_Tower_From_Street_To_100F',host,facade,0);

 const sky=new T.Mesh(new T.SphereGeometry(8500,48,24),new T.ShaderMaterial({
  name:'Midnight_Over_City',side:T.BackSide,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec3 worldPoint;void main(){worldPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);}',
  fragmentShader:`varying vec3 worldPoint;
   ${skyColor}
   void main(){
    gl_FragColor=vec4(nightSky(normalize(worldPoint-cameraPosition)),1.);
    #include <colorspace_fragment>
   }`,
 }));
 sky.name='Night_Sky';sky.renderOrder=-100;sky.frustumCulled=false;group.add(sky);
 return {group,update(seconds){cityTime.value=seconds;traffic.update(seconds);}};
}
