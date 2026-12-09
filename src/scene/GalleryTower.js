import {BufferGeometry,Float32BufferAttribute,Group,Mesh,PlaneGeometry,ShaderMaterial} from 'three';
import {galleryCorridor,galleryElevation,galleryFootprint,galleryLobby,galleryLobbyGlazing,galleryRoom,galleryStoreyHeight} from '../navigation/galleryLayout.js';
import {galleryCloudColorShader} from './GalleryClouds.js';

const marbleFace=.202,glassFace=.022,firstJoint=-.24-galleryStoreyHeight,grooveDepth=.045;
const grooveInterval=galleryStoreyHeight*2;

const vertex=`
 varying vec3 worldPoint;
 varying vec3 faceNormal;
 void main(){
  worldPoint=(modelMatrix*vec4(position,1.)).xyz;
  faceNormal=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
 }`;

const fragment=`
 varying vec3 worldPoint;
 varying vec3 faceNormal;
 uniform sampler2D towerMarble;
 ${galleryCloudColorShader}

 float slabSeam(float grid){
  float edge=min(fract(grid),1.-fract(grid));
  float aa=clamp(fwidth(grid)*.55,.001,.12);
  return 1.-smoothstep(.005-aa,.015+aa,edge);
 }

 void main(){
  vec3 ray=normalize(worldPoint-cameraPosition);
  vec3 facing=abs(faceNormal);
  float daylight=.88+.21*dot(faceNormal,vec3(.38,.91,-.34));
  float axis=facing.x>.5?worldPoint.z:worldPoint.x;
  vec2 slabPoint=facing.y>.5?worldPoint.xz:vec2(axis,worldPoint.y);
  vec3 marble=texture2D(towerMarble,slabPoint*.23).rgb;
  float seam=slabSeam(slabPoint.x/3.25);
  float grazing=1.-abs(dot(faceNormal,ray));
  vec3 color=marble*vec3(.20,.194,.180)+vec3(.0036,.0036,.0039);
  color=(color+vec3(.0038,.0043,.0052)*grazing*grazing)*(1.-.14*seam);
  // A shadow gap marks every second storey and continues around the corners.
  float interval=${grooveInterval.toFixed(3)};
  float joint=abs(fract((worldPoint.y+${Math.abs(firstJoint).toFixed(2)})/interval+.5)-.5)*interval;
  float aa=min(.06,fwidth(worldPoint.y)*.55);
  float recess=1.-smoothstep(.024-aa,.051+aa,joint);
  color*=1.-step(worldPoint.y,0.)*recess*.48;

  // Below the visible upper storeys the facade dissolves into the same cloud deck.
  float fog=smoothstep(22.,132.,-worldPoint.y);
  vec3 result=mix(color*daylight,galleryCloudColor(ray),fog);
  gl_FragColor=vec4(result,1.);
  #include <colorspace_fragment>
 }`;

function outset([ax,az],[bx,bz],inset){
 const nx=Math.sign(bz-az),nz=-Math.sign(bx-ax);
 const glazed=(nx<0&&ax===galleryRoom.left)||(nx>0&&ax===galleryLobby.right)||(nz<0&&az===galleryRoom.back);
 const face=(glazed?glassFace:marbleFace)-inset;
 return [nx*face,nz*face];
}

function towerGeometry(){
 const count=galleryFootprint.length;
 const profile=[[-.152,0]];
 for(let y=firstJoint;y> -galleryElevation+.08;y-=grooveInterval){
  // The larger marble faces share one plane. Only the joint goes inward.
  profile.push([y+.051,0],[y+.024,grooveDepth],[y-.024,grooveDepth],[y-.051,0]);
 }
 profile.push([-galleryElevation,0]);
 const rings=profile.map(([y,inset])=>galleryFootprint.map((point,i)=>{
  const [x,z]=point;
  const [ax,az]=outset(galleryFootprint[(i+count-1)%count],point,inset);
  const [bx,bz]=outset(point,galleryFootprint[(i+1)%count],inset);
  return [x+ax+bx,y,z+az+bz];
 }));
 const positions=[];
 for(let row=1;row<rings.length;row++){
  for(let i=0;i<count;i++){
   const next=(i+1)%count;
   const a=rings[row-1][i],b=rings[row-1][next],c=rings[row][next],d=rings[row][i];
   positions.push(...a,...b,...c,...a,...c,...d);
  }
 }
 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
 geometry.computeVertexNormals();
 return geometry;
}

function addPenthouseCladding(group,material){
 const room=galleryRoom,lobby=galleryLobby,corridor=galleryCorridor;
 const outside=marbleFace;
 function panel(x,z,width,bottom,top,yaw){
  if(bottom===0)bottom=-.152;
  const face=new Mesh(new PlaneGeometry(width,top-bottom),material);
  face.name='Penthouse_Marble_Cladding';face.position.set(x,(top+bottom)/2,z);face.rotation.y=yaw;
  group.add(face);
 }
 panel(0,room.front+outside,room.right-room.left,0,room.height,0);
 panel((lobby.left+lobby.right)/2,lobby.front+outside,lobby.right-lobby.left,0,lobby.height,0);
 panel((lobby.left+galleryLobbyGlazing.northStart)/2,lobby.back-outside,galleryLobbyGlazing.northStart-lobby.left,0,lobby.height,Math.PI);
 for(const [from,to,bottom] of [[room.back,corridor.back,0],[corridor.front,room.front,0],[corridor.back,corridor.front,4.25]]){
  panel(room.right+outside,(from+to)/2,to-from,bottom,room.height,Math.PI/2);
 }
 for(const [from,to,bottom] of [[lobby.back,corridor.back,0],[corridor.front,lobby.front,0],[corridor.back,corridor.front,4.25]]){
  panel(lobby.left-outside,(from+to)/2,to-from,bottom,lobby.height,-Math.PI/2);
 }
 const passageX=(corridor.left+corridor.right)/2,passageWidth=corridor.right-corridor.left;
 panel(passageX,corridor.back-outside,passageWidth,0,4.30,Math.PI);
 panel(passageX,corridor.front+outside,passageWidth,0,4.30,0);
}

export function createGalleryTower(cloudUniforms,marble){
 const group=new Group();group.name='Host_Tower_From_Street_To_100F';
 const material=new ShaderMaterial({name:'Honed_Marble_Exterior',vertexShader:vertex,fragmentShader:fragment,
  uniforms:{...cloudUniforms,towerMarble:{value:marble}},toneMapped:false,fog:false});
 const mesh=new Mesh(towerGeometry(),material);
 mesh.name='Tower_Shaft';group.add(mesh);
 addPenthouseCladding(group,material);
 return group;
}
