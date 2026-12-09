import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,BoxGeometry,Group,Mesh,MeshBasicMaterial,Raycaster,Texture,Vector3} from 'three';
import {createGalleryArchitecture} from '../src/scene/GalleryArchitecture.js';
import {createGalleryTower} from '../src/scene/GalleryTower.js';
import {createGalleryShowcaseScreen,showcaseBlurStrength} from '../src/scene/GalleryShowcasePrint.js';
import {galleryShowcase} from '../src/galleryShowcase.js';
import {coveRibbon,portalCove,rectangularCove} from '../src/scene/GalleryCove.js';
import {measureTree,planterRim,planterSoil,planterSoilGeometry,plantTree} from '../src/scene/GalleryPlanter.js';
import {galleryCanStand,galleryElevation,galleryLobby,galleryRoom,gallerySlots} from '../src/navigation/galleryLayout.js';

test('The architectural finishes close the canopy and window base while keeping the cove lights visible',()=>{
 const previous=globalThis.document;
 const labels=[];
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(value){labels.push(value);}})})};
 let architecture;
 try{
  const texture=new Texture();
  architecture=createGalleryArchitecture({mineral:texture,mineralNormal:texture,marbleNormal:texture,nero:texture,botanicals:texture});
 }finally{globalThis.document=previous;}
 assert.ok(labels.includes('WELCOME'));
 assert.ok(labels.includes('GALLERY')&&!labels.some(label=>label.includes('GALLERY')&&label.includes('→')));
 for(const label of ['PROJECTS','ABOUT','CONTACT','→'])assert.ok(!labels.includes(label),`the reception wall omits ${label}`);
 const {group,amber,metal}=architecture;
 group.updateMatrixWorld(true);
 const glass=group.getObjectByName('Gallery_Smoked_Glass');
 assert.equal(glass.geometry.attributes.position.count,24,'four uninterrupted glass planes');
 const clearSightlines=[
  [[25.8,3.0,-6+16*2/7],[27,3.0,-6+16*2/7]],
  [[23,3.0,-4.8],[23,3.0,-6]],
  [[-5.8,3.0,-26+36*2/14],[-7,3.0,-26+36*2/14]],
  [[0,3.0,-24.8],[0,3.0,-26]],
  [[25.8,3.0,-5.91],[27,3.0,-5.91]],
  [[-5.8,3.0,-25.91],[-7,3.0,-25.91]],
 ];
 for(const [from,to] of clearSightlines){
  const start=new Vector3(...from),end=new Vector3(...to);
  const ray=new Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)+.06);
  const hits=ray.intersectObject(group);
  assert.ok(hits.length>0&&hits.every(hit=>hit.object===glass),`clear glass sightline at ${to.join(', ')}`);
 }
 for(const [cornerX,cornerZ,insideX] of [[galleryLobby.right,galleryLobby.back,-1],[galleryRoom.left,galleryRoom.back,1]]){
  for(const height of [1.2,3,6.2]){
   const start=new Vector3(cornerX+insideX,height,cornerZ+1);
   const end=new Vector3(cornerX,height,cornerZ);
   const ray=new Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));
   assert.equal(ray.intersectObject(group)[0]?.object.material,metal,'the narrow corner frame covers the glass joint');
  }
 }
 for(const [x,eye] of [[portalCove.start,4.15],[portalCove.end,13.8]]){
  for(const z of [portalCove.back,portalCove.front]){
   const start=new Vector3(eye,.45,5.5),end=new Vector3(x,.039,z);
   const direction=end.clone().sub(start).normalize();
   const ray=new Raycaster(start,direction,0,start.distanceTo(end)+.015);
   assert.equal(ray.intersectObject(group)[0]?.object.material,amber,`the light is visible at ${x}, ${z}`);
  }
 }
 for(const side of [-1,1]){
  for(const [start,end] of [
   [new Vector3(side*2.72,1.48,-1),new Vector3(side*1.648,.066,-1)],
   [new Vector3(0,1.48,-1+side*1.55),new Vector3(0,.066,-1+side*.548)],
  ]){
   const direction=end.clone().sub(start).normalize();
   const ray=new Raycaster(start,direction,0,start.distanceTo(end)+.015);
   assert.equal(ray.intersectObject(group)[0]?.object.material,amber,'the bench diffuser stays visible from standing height');
  }
 }
 for(const [x,z] of [[19,1.5],[21.65,2.4],[15.65,1.5],[19,-1.86],[19,4.84]]){
  const up=new Raycaster(new Vector3(x,5.15,z),new Vector3(0,1,0));
  const hit=up.intersectObject(group)[0];
  assert.ok(hit?.point.y>7.75&&hit.point.y<=7.90,'the chandelier recess has a solid ceiling to its edge');
 }
 for(const [origin,direction] of [[[25,.58,2],[1,0,0]],[[24,.58,-4],[0,0,-1]],[[-5,.58,-10],[-1,0,0]],[[0,.58,-24],[0,0,-1]]]){
  const towardWindow=new Raycaster(new Vector3(...origin),new Vector3(...direction));
  assert.equal(towardWindow.intersectObject(group)[0]?.object.name,'Gallery_Nero_Marble','the window guard blocks the low line of sight');
 }
 const garden=group.getObjectByName('Lobby_Window_Bed');
 const bounds=new Box3().setFromObject(garden);
 assert.ok(bounds.max.x<galleryLobby.right&&bounds.min.z>galleryLobby.back,'the entire bed and its flowers are on the interior side of the glass');
 for(const [x,z] of [[23,-5.69],[26.69,-5.69],[26.69,1],[26.69,9.7]]){
  const down=new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0));
  assert.ok(down.intersectObject(garden).some(hit=>hit.object.name==='Exposed_Window_Soil'),'the soil runs continuously between the glass and guard');
  assert.equal(galleryCanStand(x,z),false,'the planter remains behind the existing navigation boundary');
 }
 for(const [x,z] of [[24,-5.845],[26.845,-5.845],[26.845,5]]){
  const down=new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0));
  assert.equal(down.intersectObject(garden)[0]?.object.name,'Continuous_Planter_Coping');
 }
 assert.ok(garden.getObjectByName('Anemone_Petals').count>0);
 const exhibition=group.getObjectByName('Gallery_Window_Beds');
 const exhibitionBounds=new Box3().setFromObject(exhibition);
 assert.ok(exhibitionBounds.min.x>galleryRoom.left&&exhibitionBounds.min.z>galleryRoom.back);
 for(const [x,z] of [[-6.75,8],[-6.75,0],[-6.75,-10],[-6.75,-20],[-6.75,-25.75],[0,-25.75]]){
  const down=new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0));
  assert.ok(down.intersectObject(exhibition).some(hit=>hit.object.name==='Exposed_Window_Soil'),'the gallery bed reaches each glazed bay');
  assert.equal(galleryCanStand(x,z),false);
 }
 assert.equal(group.getObjectByName('Concealed_Amber_Wash'),undefined);
 group.traverse(object=>{object.geometry?.dispose();object.material?.map?.dispose();object.material?.dispose();});
});

test('Each portrait wall screen softens the original full-bleed photo independently from the logo',()=>{
 const photo={width:1200,height:800},draws=[];
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({
  globalAlpha:1,filter:'none',drawImage(...args){draws.push({args,alpha:this.globalAlpha,filter:this.filter});},
 })})};
 try{
  for(const [index,slot] of gallerySlots.entries()){
   const work=galleryShowcase({id:`project-0${index+1}`});
   const screen=createGalleryShowcaseScreen(work,photo,slot.width/slot.height);
   const {width,height}=screen.image;
   assert.equal(draws.length,2);
   const [base,blurred]=draws.splice(0);
   const [hero,x,y,w,h]=base.args;
   assert.equal(hero,photo);
   assert.deepEqual([base.alpha,base.filter],[1,'none']);
   assert.deepEqual(blurred.args,base.args);
   assert.deepEqual([blurred.alpha,blurred.filter],[showcaseBlurStrength,'blur(17px)']);
   assert.equal(showcaseBlurStrength,.45);
   assert.ok(height>width&&slot.width>3.9&&slot.height>6.1);
   assert.ok(x<=0&&y<=0&&x+w>=width&&y+h>=height-.001);
   screen.dispose();
  }
 }finally{globalThis.document=previous;}
});

test('The marble facade stays flush around corners with a groove every second storey',()=>{
 const marble=new Texture();
 const tower=createGalleryTower({},marble);
 assert.equal(tower.children[0].material.name,'Honed_Marble_Exterior');
 assert.equal(tower.children[0].material.uniforms.towerMarble.value,marble);
 const cladding=tower.children.filter(mesh=>mesh.name==='Penthouse_Marble_Cladding');
 assert.ok(cladding.length>0&&cladding.every(mesh=>mesh.material===tower.children[0].material));
 tower.updateMatrixWorld(true);
 const extent=new Box3().setFromObject(tower);
 assert.ok(Math.abs(extent.min.y+galleryElevation)<.001&&extent.max.y>-.16);
 const tolerance=.0001;
 for(const [x,z,dx,dz,depth] of [[8,-10,-1,0,.798],[27.7,2,-1,0,.678],[-8,-10,1,0,.978],[15,-7,0,1,.798]]){
  const sample=y=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,dz)).intersectObject(tower)[0]?.distance;
  for(const y of [-.17,-.24,-3.9,-6.4,-7.94,-13,-15.64])assert.ok(Math.abs(sample(y)-depth)<tolerance);
  for(const y of [-4.09,-11.79,-19.49])assert.ok(Math.abs(sample(y)-depth-.045)<tolerance);
 }
 const throughNotch=new Raycaster(new Vector3(9,0,-4),new Vector3(0,-1,0));
 assert.equal(throughNotch.intersectObject(tower).length,0,'the lower footprint keeps a clean open recess between the wings');
 for(const [x,z] of [[23,-6.90],[27.90,-6.90],[27.90,1],[27.90,9.7]]){
  const down=new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0));
  assert.equal(down.intersectObject(tower).length,0,'the shaft follows the gallery perimeter without a wide ledge');
 }
 tower.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.map?.dispose();mesh.material?.dispose();});
 marble.dispose();
});

test('The bench diffuser forms a closed border around a recessed center',()=>{
 const geometry=coveRibbon(rectangularCove(0,0,3.283,1.083),.015,.054,.023,true);
 const mesh=new Mesh(geometry,new MeshBasicMaterial());
 const probe=(x,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObject(mesh).length>0;
 for(const x of [-1.6415,1.6415])for(const z of [-.5415,0,.5415])assert.ok(probe(x,z));
 for(const z of [-.5415,.5415])assert.ok(probe(0,z));
 assert.equal(probe(0,0),false);
 geometry.dispose();mesh.material.dispose();
});

test('An asymmetrical tree is planted by its trunk and the soil stays below the rim',()=>{
 const original=new Group();
 const trunk=new Mesh(new BoxGeometry(.13,2,.14));trunk.position.set(.21,1,-.32);
 const canopy=new Mesh(new BoxGeometry(2,1,1.5));canopy.position.set(.89,2.2,.49);
 original.add(trunk,canopy);
 const measured=measureTree(original);
 const x=13.2,z=-3.5;
 const centered=plantTree(original,measured,x,z,3.4,.74);
 centered.updateMatrixWorld(true);
 const base=measured.root.clone().applyMatrix4(centered.matrixWorld);
 assert.ok(Math.abs(base.x-x)<.00001&&Math.abs(base.z-z)<.00001);
 assert.ok(base.y<planterSoil&&planterSoil-base.y<.02);
 const soil=planterSoilGeometry(41);
 soil.computeBoundingBox();
 assert.ok(soil.boundingBox.max.y<planterRim);
 assert.ok(soil.boundingBox.max.y-soil.boundingBox.min.y>.01);
 soil.dispose();trunk.geometry.dispose();canopy.geometry.dispose();
});
