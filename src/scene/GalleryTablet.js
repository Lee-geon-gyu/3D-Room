import {CanvasTexture,Group,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const galleryTabletPixels={width:560,height:386};

export function createGalleryTablet(layout,{darkMarble,metal},artwork,mark){
 const root=new Group();root.name='Gallery_Tablet_Console';
 root.position.set(layout.x,0,layout.z);root.rotation.y=layout.rotation;
 function stone(parent,name,width,height,depth,radius,x,y,z,material){
  const mesh=new Mesh(new RoundedBoxGeometry(width,height,depth,2,radius),material);
  mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=!material.isMeshBasicMaterial;mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
 }
 stone(root,'Tablet_Inset_Plinth',1.24,.072,.60,.02,0,.037,0,metal);
 for(const x of [-.52,.52])stone(root,'Tablet_Stone_Support',.17,.78,.45,.035,x,.449,-.025,darkMarble);
 stone(root,'Tablet_Stone_Underside',1.38,.12,.54,.033,0,.81,-.02,darkMarble);

 const surface=new Group();surface.name='Tablet_Recessed_Glass';
 surface.position.set(0,1.18,0);surface.rotation.x=-Math.PI/5;root.add(surface);
 const width=layout.width-.016,size={width,height:width*galleryTabletPixels.height/galleryTabletPixels.width};
 stone(surface,'Tablet_Beveled_Stone',layout.width,size.height+.016,.11,.012,0,0,-.026,metal);
 const map=createStandbyTexture(mark,artwork.tagline);
 const glass=new Mesh(new PlaneGeometry(size.width,size.height),new MeshBasicMaterial({name:'Tablet_Standby_Glass',map,toneMapped:false}));
 glass.name='Built_In_Tablet_Display';glass.position.z=.033;surface.add(glass);
 return {root,surface,size};
}

function createStandbyTexture(mark,tagline){
 const canvas=document.createElement('canvas');
 const width=canvas.width=galleryTabletPixels.width*2,height=canvas.height=galleryTabletPixels.height*2;
 const context=canvas.getContext('2d');
 context.fillStyle='#050505';context.fillRect(0,0,width,height);
 const scale=Math.min(width*.53/mark.width,height*.19/mark.height);
 const markWidth=mark.width*scale,markHeight=mark.height*scale;
 context.drawImage(mark,(width-markWidth)/2,height*.43-markHeight/2,markWidth,markHeight);
 context.fillStyle='#f2eee9';context.textAlign='center';context.textBaseline='middle';
 context.font='italic 48px "Gallery Playfair", Georgia, serif';
 context.fillText(tagline,width/2,height*.60,width*.82);
 const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
 return texture;
}
