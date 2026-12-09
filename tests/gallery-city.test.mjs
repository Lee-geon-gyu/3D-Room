import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {galleryDesk,galleryElevation,galleryEntrance,galleryStart} from '../src/navigation/galleryLayout.js';
import {coveRibbon,galleryCovePath} from '../src/scene/GalleryCove.js';
import {cityStreetLevel,createGalleryCity} from '../src/scene/GalleryCity.js';

test('The floor-light diffuser covers the full perimeter and every miter up to the elevator jambs',()=>{
 const geometry=coveRibbon(galleryCovePath,.019,.026,.015);
 const material=new MeshBasicMaterial();
 const mesh=new Mesh(geometry,material),down=new Vector3(0,-1,0);
 const litAt=(x,z)=>new Raycaster(new Vector3(x,1,z),down).intersectObject(mesh).length>0;
 for(let i=1;i<galleryCovePath.length;i++){
  const [x,z]=galleryCovePath[i-1],[u,v]=galleryCovePath[i];
  assert.notEqual(x===u,z===v,'each edge is straight and has a nonzero length');
  const samples=Math.ceil(Math.hypot(x-u,z-v)*10);
  for(let step=1;step<samples;step++)assert.ok(litAt(x+(u-x)*step/samples,z+(v-z)*step/samples));
  if(i<galleryCovePath.length-1)assert.ok(litAt(u,v),`missing corner at ${u}, ${v}`);
 }
 assert.equal(litAt(galleryEntrance.x,galleryCovePath[0][1]),false,'lift sill stays clear');
 geometry.dispose();material.dispose();
});

test('The city sits below the 100th-floor outlook, with a grounded host tower and lower neighboring roofs',()=>{
 const {group:city}=createGalleryCity();
 const towers=city.getObjectByName('Urban_Towers_And_Rooftops');
 const host=city.getObjectByName('Host_Tower_From_Street_To_100F');
 const matrix=new Matrix4(),top=new Vector3(),bottom=new Vector3();
 assert.equal(cityStreetLevel,-galleryElevation);
 assert.ok(Math.abs(galleryStart.z-galleryEntrance.z)<1.6);
 const counterCenter=galleryStart.x-Math.tan(galleryStart.yaw)*(galleryStart.z-galleryDesk.z);
 assert.ok(Math.abs(counterCenter-galleryDesk.x)<.05,'the elevator view faces the center of the counter');
 assert.ok(towers.count>2500);
 for(let i=0;i<towers.count;i++){
  towers.getMatrixAt(i,matrix);top.set(0,.5,0).applyMatrix4(matrix);
  assert.ok(top.y<-32,'the city leaves a view over the surrounding rooftops');
 }
 host.getMatrixAt(0,matrix);
 top.set(0,.5,0).applyMatrix4(matrix);bottom.set(0,-.5,0).applyMatrix4(matrix);
 assert.ok(Math.abs(top.y+.19)<.001);
 assert.ok(Math.abs(bottom.y-cityStreetLevel)<.001);
 city.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
});

test('Traffic moves along its lane and shares its matrices with the headlight pools',()=>{
 const city=createGalleryCity(),cars=city.group.getObjectByName('Moving_Car_Bodies_And_Lights');
 const beams=city.group.getObjectByName('Moving_Headlight_Pools');
 const windows=city.group.getObjectByName('Urban_Towers_And_Rooftops');
 const beacons=city.group.getObjectByName('Pulsing_Rooftop_Beacons');
 const matrix=new Matrix4(),before=new Vector3(),after=new Vector3();
 cars.getMatrixAt(0,matrix);before.setFromMatrixPosition(matrix);
 city.update(.8);
 cars.getMatrixAt(0,matrix);after.setFromMatrixPosition(matrix);
 assert.ok(cars.count>200);
 assert.equal(cars.instanceMatrix,beams.instanceMatrix);
 assert.equal(before.x,after.x);
 assert.ok(Math.abs(after.z-before.z)>6);
 assert.ok(Math.abs(after.y-cityStreetLevel)<.001);
 assert.equal(windows.material.uniforms.cityTime.value,.8);
 assert.equal(windows.material.uniforms.cityTime,beacons.material.uniforms.cityTime);
 city.group.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
});
