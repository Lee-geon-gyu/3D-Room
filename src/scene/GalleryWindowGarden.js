import {BoxGeometry,CircleGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Group,IcosahedronGeometry,InstancedMesh,Mesh,MeshStandardMaterial,Object3D,PlaneGeometry,Vector3} from 'three';
import {galleryGuardWidth,galleryLobby,galleryLobbyGlazing,galleryRoom,galleryRoomGuardInset,gallerySlots} from '../navigation/galleryLayout.js';
import {coveRibbon} from './GalleryCove.js';
import {planterSoilGrain} from './GalleryPlanter.js';

const soilLevel=.795,rimLevel=.844;
const lobbyGlass=.155,lobbyGuard=galleryLobbyGlazing.guardInset-galleryGuardWidth/2-.040;
const lobbyInset=(lobbyGlass+lobbyGuard)/2;
const roomGlass=.102,roomGuard=galleryRoomGuardInset-galleryGuardWidth/2-.040;
const roomInset=(roomGlass+roomGuard)/2;
const {right,back,front}=galleryLobby;
const northEnd=galleryLobbyGlazing.northStart+.068,eastEnd=front-.068;

// Both edges turn the corner within the clear space between the glass and the guard.
function windowPath(inset){
 return [[northEnd,back+inset],[right-inset,back+inset],[right-inset,eastEnd]];
}

const westPiers=gallerySlots.filter(slot=>slot.x<0).map(slot=>slot.z).sort((a,b)=>b-a);
const galleryRuns=westPiers.map((pier,i)=>[i===0?galleryRoom.front-.10:westPiers[i-1]-2.10,pier+2.10]);
const galleryPaths=[
 ...galleryRuns.map(([start,end])=>inset=>[[galleryRoom.left+inset,start],[galleryRoom.left+inset,end]]),
 inset=>[[galleryRoom.left+inset,westPiers.at(-1)-2.10],[galleryRoom.left+inset,galleryRoom.back+inset],
  [galleryRoom.right-.10,galleryRoom.back+inset]],
];

const northFlowers=[
 [19.46,.34,.71,0],[21.18,.44,.90,1],[21.54,.32,.78,0],
 [23.09,.44,.88,0],[23.48,.36,.82,2],[25.13,.32,.78,1],
 [25.54,.44,.90,0],[26.37,.35,.82,2],[26.68,.48,.93,0],
];
const eastFlowers=[
 [-5.25,.35,.83,1],[-4.87,.42,.89,0],[-4.16,.35,.82,2],[-3.83,.46,.91,0],
 [-2.62,.46,.95,0],[-2.28,.32,.78,1],[-1.14,.34,.81,2],[-.78,.45,.90,0],
 [.75,.36,.83,1],[1.15,.45,.91,0],[3.10,.45,.95,0],[3.42,.33,.78,2],
 [5.15,.37,.81,1],[5.56,.46,.87,0],[7.34,.34,.79,0],[7.76,.43,.84,1],
 [9.41,.38,.88,0],
];
const lobbyFlowers=[
 ...northFlowers.map(([x,...flower],i)=>[x,back+lobbyInset+.030*Math.cos(i*2.4),...flower]),
 ...eastFlowers.map(([z,...flower],i)=>[right-lobbyInset+.030*Math.cos(i*2.4),z,...flower]),
];
const galleryFlowers=[];
for(const getPath of galleryPaths){
 const path=getPath(roomInset);
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[endX,endZ]=path[i],length=Math.hypot(endX-x,endZ-z);
  const count=Math.max(2,Math.round(length/1.5));
  for(let j=0;j<count;j++){
   const position=(j+.5+.18*Math.cos(j*2.4))/count,k=galleryFlowers.length;
   galleryFlowers.push([x+(endX-x)*position,z+(endZ-z)*position,.25+.13*(.5+.5*Math.sin(k*2.4)),.68+.12*Math.cos(k*2.1),k%3]);
  }
 }
}
const petalColors=[0xfff2d7,0xf6d9ed,0xf0cdb8];
const yAxis=new Vector3(0,1,0);

const ivoryPetal=[.009,.512,.490,.996];
const mauvePetal=[.639,.513,.872,.997];
const greenLeaf=[.128,.012,.364,.489];
const anthers=[.508,.010,.992,.491];

function botanicalSurface([u0,v0,u1,v1],halfWidth,length,curl){
 const geometry=new PlaneGeometry(1,1,12,14);
 const {position:positions,uv}=geometry.attributes,colors=[];
 for(let i=0;i<positions.count;i++){
  const t=.5-positions.getY(i),across=positions.getX(i)*2;
  const rise=curl*(t*t+.32*t*across*across+.15*Math.sin(t*6)*across);
  positions.setXYZ(i,across*halfWidth+.004*Math.sin(t*3),rise,.004+length*t);
  uv.setXY(i,u0+(u1-u0)*(across+1)*.5,v0+(v1-v0)*t);
  const light=.76+.24*Math.sqrt(t);colors.push(light,light,light);
 }
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 return geometry;
}

function plantFlowers(group,flowers,botanicals){
 const stemMaterial=new MeshStandardMaterial({roughness:.91});
 const botanicalMaterial=new MeshStandardMaterial({map:botanicals,roughness:.68,side:DoubleSide,vertexColors:true,alphaTest:.48});
 const centerMaterial=new MeshStandardMaterial({map:botanicals,roughness:.76,side:DoubleSide,alphaTest:.48});
 const pollenMaterial=new MeshStandardMaterial({color:0xc99b49,roughness:.83});
 const soilLitter=new MeshStandardMaterial({roughness:.98});
 const stems=new InstancedMesh(new CylinderGeometry(.006,.010,1,6),stemMaterial,flowers.length);
 const leaves=new InstancedMesh(botanicalSurface(greenLeaf,.030,.116,.018),botanicalMaterial,4*flowers.length);
 const petals=new InstancedMesh(botanicalSurface(ivoryPetal,.048,.109,.037),botanicalMaterial,8*flowers.length);
 const mauve=new InstancedMesh(botanicalSurface(mauvePetal,.034,.109,.033),botanicalMaterial,8*flowers.length);
 const centerGeometry=new CircleGeometry(1,24).rotateX(-Math.PI/2);
 const centerUv=centerGeometry.attributes.uv;
 for(let i=0;i<centerUv.count;i++)centerUv.setXY(i,anthers[0]+(anthers[2]-anthers[0])*centerUv.getX(i),anthers[1]+(anthers[3]-anthers[1])*centerUv.getY(i));
 const centers=new InstancedMesh(centerGeometry,centerMaterial,flowers.length);
 const pollen=new InstancedMesh(new IcosahedronGeometry(1,0),pollenMaterial,10*flowers.length);
 const crumbs=new InstancedMesh(new IcosahedronGeometry(1,0),soilLitter,7*flowers.length);
 const dummy=new Object3D(),color=new Color();
 const set=(mesh,index,tint)=>{
  dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  if(tint!==undefined)mesh.setColorAt(index,color.setHex(tint));
 };

 let paleCount=0,mauveCount=0;
 for(const [i,[x,z,height,size,tint]] of flowers.entries()){
  const turn=i*2.39996;
  const root=new Vector3(x,soilLevel-.025,z);
  const tip=new Vector3(x+.058*Math.cos(turn),soilLevel+height,z+.058*Math.sin(turn));
  const stem=tip.clone().sub(root);
  dummy.position.copy(root).lerp(tip,.5);
  dummy.quaternion.setFromUnitVectors(yAxis,stem.clone().normalize());
  dummy.scale.set(1,stem.length(),1);set(stems,i,0x52603c);

  for(let j=0;j<4;j++){
   const angle=turn+j*2.32;
   dummy.position.copy(root).lerp(tip,.20+j*.145);
   dummy.rotation.set(-.35-.09*j,-angle+Math.PI/2,.16*Math.sin(angle),'YXZ');
   dummy.scale.set(size,size,size);
   set(leaves,i*4+j,j%2===0?0xe4ead8:0xc8d6be);
  }

  for(let j=0;j<8;j++){
   const angle=turn+j*Math.PI/4+.11*Math.sin(4*j+i);
   dummy.position.copy(tip);
   dummy.rotation.set(.10+.23*Math.sin(i+j),angle,.18*Math.cos(angle),'YXZ');
   dummy.scale.set(size*(.83+.14*Math.sin(3*j+i)),size,size*(.90+.15*Math.cos(i+j*2.3)));
   if(tint===1)set(mauve,mauveCount++,petalColors[tint]);
   else set(petals,paleCount++,petalColors[tint]);
  }
  dummy.position.copy(tip);dummy.position.y+=.01;
  dummy.rotation.set(0,0,0);dummy.scale.set(.023*size,.016,.023*size);
  set(centers,i);

  for(let j=0;j<10;j++){
   const angle=turn+j*2.39996,spread=.023*size*Math.sqrt((j+.5)/10);
   dummy.position.set(tip.x+Math.sin(angle)*spread,tip.y+.022+.005*Math.sin(j+i),tip.z+Math.cos(angle)*spread);
   dummy.scale.set(.004,.006,.004);set(pollen,i*10+j);
  }

  for(let j=0;j<7;j++){
   const angle=turn+j*2.39996,spread=.036+.015*j;
   const scale=.009+.009*Math.abs(Math.sin(i*1.33+j*2.2));
   dummy.position.set(x+Math.sin(angle)*spread,soilLevel+.005,z+Math.cos(angle)*spread);
   dummy.rotation.set(.22,angle,.24);dummy.scale.set(scale*1.45,scale*.63,scale);
   set(crumbs,i*7+j,j%3===0?0x664839:0x453327);
  }
 }
 petals.count=paleCount;mauve.count=mauveCount;
 for(const [name,mesh] of [['Flower_Stems',stems],['Flower_Leaves',leaves],['Anemone_Petals',petals],['Mauve_Anemone_Petals',mauve],['Pollen_Centres',centers],['Pollen_Details',pollen],['Soil_And_Bark_Fragments',crumbs]]){
  mesh.name=name;mesh.computeBoundingSphere();group.add(mesh);
 }
}

export function createGalleryWindowGarden(botanicals){
 const group=new Group();group.name='Penthouse_Interior_Window_Bed';
 const stone=new MeshStandardMaterial({name:'Window_Planter_Stone',color:0x363533,roughness:.78});
 const grain=planterSoilGrain();
 const soil=new MeshStandardMaterial({name:'Window_Planter_Soil',color:0x70503a,roughness:1,bumpMap:grain,bumpScale:.025,map:grain});
 function bed(parent,getPath,glassEdge,guardEdge){
  const width=guardEdge-glassEdge,path=getPath((guardEdge+glassEdge)/2);
  function add(name,geometry,material){const mesh=new Mesh(geometry,material);mesh.name=name;parent.add(mesh);return mesh;}
  add('Continuous_Stone_Trough',coveRibbon(path,width+.05,-.005,soilLevel+.005),stone);
  add('Exposed_Window_Soil',coveRibbon(path,width-.045,soilLevel-.026,.027),soil);
  for(const inset of [glassEdge,guardEdge]){
   add('Continuous_Planter_Coping',coveRibbon(getPath(inset),.064,soilLevel-.017,rimLevel-soilLevel+.017),stone);
  }
  const height=rimLevel-soilLevel+.03,y=rimLevel-height/2;
  for(const [[x,z],[nextX]] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
   const alongX=x!==nextX;
   add('Planter_End_Cap',new BoxGeometry(alongX?.064:width+.064,height,alongX?width+.064:.064),stone).position.set(x,y,z);
  }
 }
 const lobby=new Group();lobby.name='Lobby_Window_Bed';group.add(lobby);
 const exhibition=new Group();exhibition.name='Gallery_Window_Beds';group.add(exhibition);
 bed(lobby,windowPath,lobbyGlass,lobbyGuard);
 for(const path of galleryPaths)bed(exhibition,path,roomGlass,roomGuard);
 plantFlowers(lobby,lobbyFlowers,botanicals);
 plantFlowers(exhibition,galleryFlowers,botanicals);
 return group;
}
