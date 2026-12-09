import {CanvasTexture,MeshBasicMaterial,SRGBColorSpace} from 'three';

export const showcaseBlurStrength=.45;

export function createGalleryShowcaseScreen(artwork,photo,aspect){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(canvas.width/aspect);
 const ctx=canvas.getContext('2d');
 const {width,height}=canvas,scale=Math.max(width/photo.width,height/photo.height);
 const photoWidth=photo.width*scale,photoHeight=photo.height*scale;
 const x=(width-photoWidth)*artwork.focus[0],y=(height-photoHeight)*artwork.focus[1];
 ctx.drawImage(photo,x,y,photoWidth,photoHeight);
 ctx.globalAlpha=showcaseBlurStrength;
 ctx.filter='blur(17px)';
 ctx.drawImage(photo,x,y,photoWidth,photoHeight);

 const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
 return texture;
}

export function createGalleryShowcaseMaterial(map,time){
 const material=new MeshBasicMaterial({name:'Gallery_Ripple_Screen',map,toneMapped:false});
 material.onBeforeCompile=shader=>{
  shader.uniforms.galleryScreenTime=time;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
   uniform float galleryScreenTime;`).replace('#include <map_fragment>',`
   vec2 surface=vMapUv;
   float drift=galleryScreenTime*.92;
   float wave=sin(surface.y*38.+sin(surface.x*8.-drift*.7)*1.4-drift);
   float swell=sin(surface.y*69.-surface.x*8.+drift*1.4);
   vec2 offset=.8*vec2(wave*.0033+swell*.0016,wave*.0025);
   vec4 image=texture2D(map,clamp(surface+offset,vec2(.001),vec2(.999)));
   diffuseColor*=image;`);
 };
 return material;
}
