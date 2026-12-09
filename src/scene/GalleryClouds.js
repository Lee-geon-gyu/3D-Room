import {BackSide,Mesh,RepeatWrapping,ShaderMaterial,SphereGeometry,SRGBColorSpace} from 'three';

const vertex=`
 varying vec3 worldPoint;
 void main(){
  worldPoint=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
 }`;

export const galleryCloudColorShader=`
 uniform sampler2D cloudPanorama;
 uniform float cloudTime;
 uniform float horizon;

 vec3 distantClouds(vec2 uv){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  float x=fract(uv.x);
  vec3 primary=texture2DGradEXT(cloudPanorama,vec2(x,uv.y),dx,dy).rgb;
  float edge=min(x,1.-x);
  if(edge<.058){
   vec3 opposite=texture2DGradEXT(cloudPanorama,vec2(1.-x,uv.y),vec2(-dx.x,dx.y),vec2(-dy.x,dy.y)).rgb;
   primary=mix(primary,opposite,.5*(1.-smoothstep(0.,.058,edge)));
  }
  return primary;
 }

 vec3 cloudsBelow(vec3 ray){
  // Intersect a horizontal cloud layer so looking straight down preserves its shape.
  float distance=(cameraPosition.y+125.)/max(-ray.y,.3);
  vec2 point=cameraPosition.xz+ray.xz*distance;
  vec2 wind=vec2(.42,.37)*cloudTime;
  vec2 plane=point-vec2(17.,-3.)-wind;
  vec2 tile=vec2(.48,.43)+plane.yx/305.;
  vec2 mirrored=1.-abs(fract(tile*.5)*2.-1.);
  // Reproject the cloud band from the same dawn photograph, below its horizon.
  vec2 uv=vec2(.43,.09)+mirrored*vec2(.25,.43);
  return texture2DGradEXT(cloudPanorama,uv,dFdx(uv),dFdy(uv)).rgb;
 }

 vec3 galleryCloudColor(vec3 ray){
  float elevation=asin(clamp(ray.y,-1.,1.));
  float v=elevation<0.?horizon+.52*elevation:1.-(1.-horizon)*exp(-elevation*2.10);
  float u=atan(ray.x,-ray.z)*.318309886+.49-cloudTime*.00019;
  vec3 distant=distantClouds(vec2(u,clamp(v,.028,.977)));
  // Hand off to the horizontal cloud layer before the panorama starts to stretch.
  float foreground=smoothstep(.28,.66,-ray.y);
  return mix(distant,cloudsBelow(ray),foreground)*.89;
 }`;

const fragment=`
 varying vec3 worldPoint;
 ${galleryCloudColorShader}
 void main(){
  gl_FragColor=vec4(galleryCloudColor(normalize(worldPoint-cameraPosition)),1.);
  #include <colorspace_fragment>
 }`;

export function createGalleryClouds(panorama){
 panorama.colorSpace=SRGBColorSpace;panorama.wrapS=RepeatWrapping;
 const cloudTime={value:0};
 const material=new ShaderMaterial({
  name:'Cloud_Deck_Below_Gallery',vertexShader:vertex,fragmentShader:fragment,
  uniforms:{cloudTime,cloudPanorama:{value:panorama},horizon:{value:.58}},
  side:BackSide,depthWrite:false,toneMapped:false,fog:false,
 });
 const mesh=new Mesh(new SphereGeometry(620,48,24),material);
 mesh.name='Sky_Above_Clouds';mesh.frustumCulled=false;mesh.renderOrder=80;
 return {mesh,update(seconds){cloudTime.value=seconds;}};
}
