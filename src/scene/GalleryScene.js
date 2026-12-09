import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {createGalleryArchitecture} from './GalleryArchitecture.js';
import {GalleryController} from '../navigation/GalleryController.js';
import {gallerySlots,galleryBenches,galleryFloor,galleryElevation,galleryFootprint} from '../navigation/galleryLayout.js';
import {createContentInteraction} from './ContentInteraction.js';
import {visibleTargets} from './interactionModel.js';
import {createGalleryShowcaseMaterial,createGalleryShowcaseScreen} from './GalleryShowcasePrint.js';
import {createGalleryTablet,galleryTabletPixels} from './GalleryTablet.js';
import {projectPresentationSurface} from './presentationSurface.js';
import {quadTransform} from '../ui/contentMotion.js';
import {galleryShowcase} from '../galleryShowcase.js';
import {createGalleryClouds} from './GalleryClouds.js';
import {createGalleryTower} from './GalleryTower.js';
import {createMovementAudio} from '../audio/MovementAudio.js';
import {createPerformanceMeter,renderScale} from './performance.js';
import {prepareSceneGpu,yieldScenePreparation} from './prepareSceneGpu.js';

const base=import.meta.env.BASE_URL,asset=p=>`${base}${p}`;
const image=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(`전시 이미지를 읽지 못했어요: ${url}`));i.src=url;});
export async function createScene(canvas,content,callbacks,signal){
 const started=performance.now(),renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.93;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.06,9200),meter=createPerformanceMeter(renderer,canvas),audio=createMovementAudio(signal),clock=new T.Timer();clock.connect(document);
 const manager=new T.LoadingManager();manager.onProgress=(_,loaded,total)=>callbacks.onProgress({loaded,total,phase:'갤러리의 재료와 작품을 준비하고 있어요'});
 const tex=new T.TextureLoader(manager),draco=new DRACOLoader(manager);draco.setDecoderPath(asset('assets/draco/'));const gltf=new GLTFLoader(manager).setDRACOLoader(draco);
 let disposed=false,raf=0,controller,interaction,composer,pmrem,env,reflection,observer,viewed=new Set(),ending=false,hover='',lastPointer=null,quality=1,liveBackdrop=false;
 const dispose=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(raf);controller?.dispose();observer?.disconnect();clock.disconnect();audio.dispose();meter.dispose();composer?.passes.forEach(p=>p.dispose?.());composer?.dispose();reflection?.getRenderTarget().dispose();pmrem?.dispose();env?.dispose();draco.dispose();const gs=new Set(),ms=new Set(),ts=new Set();scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ms.add(m);if(m.userData.finishNoise)ts.add(m.userData.finishNoise);Object.values(m).forEach(t=>{if(t?.isTexture)ts.add(t);});for(const u of Object.values(m.uniforms??{}))if(u.value?.isTexture&&!u.value.isRenderTargetTexture)ts.add(u.value);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());renderer.dispose();};signal.addEventListener('abort',dispose,{once:true});
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();callbacks.onError?.('그래픽 연결이 끊겼어요. 다시 불러오기를 눌러 주세요.');dispose();},{signal});
 try{
  const showcases=content.projects.map(galleryShowcase);
  const [mineral,tree,prints,mineralNormal,marbleNormal,nero,cloudPanorama,botanicals]=await Promise.all([
   tex.loadAsync(asset('assets/gallery/graphite-mineral-v3.png')),gltf.loadAsync(asset('assets/runtime/tree.glb')),
   Promise.all(showcases.map(work=>Promise.all([image(asset(work.photo)),image(asset(work.mark))]))),
   tex.loadAsync(asset('assets/gallery/mineral-normal.webp')),tex.loadAsync(asset('assets/gallery/marble-normal.webp')),
   tex.loadAsync(asset('assets/gallery/nero-stone.png')),
   tex.loadAsync(asset('assets/gallery/cloud-deck-dawn.webp')),
   tex.loadAsync(asset('assets/gallery/window-botanicals.webp')),
   document.fonts.load('italic 48px "Gallery Playfair"'),
  ]);
  signal.throwIfAborted();await document.fonts.ready;const assetMs=performance.now()-started;
  for(const [t,repeat]of [[mineral,1.6]]){t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
  for(const t of [mineralNormal,marbleNormal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(t===mineralNormal?1.6:.65);t.anisotropy=8;}
  nero.colorSpace=T.SRGBColorSpace;nero.wrapS=nero.wrapT=T.RepeatWrapping;nero.repeat.setScalar(.72);nero.anisotropy=8;
  botanicals.colorSpace=T.SRGBColorSpace;botanicals.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const architecture=createGalleryArchitecture({mineral,mineralNormal,marbleNormal,nero,botanicals,foliage:tree.scene});scene.add(architecture.group);
  cloudPanorama.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const clouds=createGalleryClouds(cloudPanorama);scene.add(clouds.mesh);
  scene.add(createGalleryTower(clouds.mesh.material.uniforms,nero));
  pmrem=new T.PMREMGenerator(renderer);const roomEnvironment=new RoomEnvironment();env=pmrem.fromScene(roomEnvironment,.04);roomEnvironment.dispose();scene.environment=env.texture;scene.environmentIntensity=.24;
  scene.add(new T.HemisphereLight(0x8b9fb9,0x80603e,.48));
  const sun=new T.DirectionalLight(0xffcda4,.08);sun.position.set(-8,4,-30);sun.target.position.set(1,0,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-35,right:35,top:27,bottom:-27,near:1,far:100});sun.shadow.normalBias=.025;scene.add(sun,sun.target);
  RectAreaLightUniformsLib.init();
  for(const [p,w,h,intensity,rot,color]of [[[0,6.08,-8],12,32,.80,[-Math.PI/2,0,0],0xffdeb5],[[-6.4,3.8,-8],30,3.8,1.15,[0,Math.PI/2,0],0xffd8aa],[[19,6.05,1.5],14,14,.70,[-Math.PI/2,0,0],0xffe2bc],[[19,3,-5.8],15,5.4,.75,[0,Math.PI,0],0xbccbe0]]){const light=new T.RectAreaLight(color,intensity,w,h);light.position.fromArray(p);light.rotation.set(...rot);scene.add(light);}
  const spots=Array.from({length:4},()=>{const l=new T.SpotLight(0xffd3a3,28,9,.62,.75,2);l.castShadow=false;scene.add(l,l.target);return l;});
  const entries=[],targets=[...architecture.occluders],exhibits=[],screenTime={value:0};
  for(const [index,project]of content.projects.entries()){
   const slot=gallerySlots[index%gallerySlots.length];
   const size={width:slot.width-.024,height:slot.height-.024};
   const [photo,mark]=prints[index],artwork=showcases[index];
   const map=createGalleryShowcaseScreen(artwork,photo,size.width/size.height);map.anisotropy=8;
   const root=new T.Group();root.position.set(slot.x,slot.y,slot.z);root.rotation.y=slot.rotation;root.name=`Gallery_Exhibit_${project.id}`;
   const chassis=new T.Mesh(new T.BoxGeometry(slot.width,slot.height,.035),architecture.metal);
   chassis.name='Recessed_Screen_Chassis';chassis.position.z=.010;root.add(chassis);
   const screen=new T.Mesh(new T.PlaneGeometry(size.width,size.height),createGalleryShowcaseMaterial(map,screenTime));
   screen.name='Wall_Art_Display';screen.position.z=.030;screen.userData.contentId=project.id;root.add(screen);
   const logoMap=new T.Texture(mark);logoMap.colorSpace=T.SRGBColorSpace;logoMap.needsUpdate=true;logoMap.anisotropy=8;
   const logoScale=Math.min(size.width*.72/mark.width,size.height*.12/mark.height);
   const logo=new T.Mesh(new T.PlaneGeometry(mark.width*logoScale,mark.height*logoScale),new T.MeshBasicMaterial({map:logoMap,color:artwork.wallMarkColor??0xffffff,transparent:true,toneMapped:false,depthWrite:false}));
   logo.name='Wall_Art_Centered_Logo';logo.position.z=.037;root.add(logo);
   const page=Math.floor(index/gallerySlots.length),display=new T.Group();display.name=`Gallery_Page_${page}`;
   const tablet=createGalleryTablet(slot.tablet,architecture,artwork,mark);
   display.add(root,tablet.root);scene.add(display);targets.push(screen);
   tablet.root.traverse(object=>{if(object.isMesh)targets.push(object);});
   const focus=new T.Vector3(0,1.83-slot.y,.03);
   entries.push({id:project.id,kind:'project',linksOnly:true,root,floor:0,focus,tablet});exhibits.push({display,root,tablet,page});
  }
  const firstBench=galleryBenches[0],benchSeat={id:'terrace-bench',floor:0,seatTop:.55,approach:{x:firstBench.x,z:firstBench.z+1.2},pose:{x:firstBench.x,y:0,z:firstBench.z,yaw:0,pitch:0}};
  const seatRoot=new T.Mesh(new T.BoxGeometry(3.2,.08,1.0),new T.MeshBasicMaterial({visible:false}));seatRoot.position.set(firstBench.x,.55,firstBench.z);seatRoot.userData.contentId=benchSeat.id;scene.add(seatRoot);targets.push(seatRoot);entries.push({id:benchSeat.id,kind:'seat',root:seatRoot,floor:0,seat:benchSeat,focus:new T.Vector3()});
  const ray=new T.Raycaster(),pointer=new T.Vector2();const pick=(x,y)=>{const r=canvas.getBoundingClientRect();pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(visibleTargets(targets),false)[0],id=hit?.object.userData.contentId;return id&&interaction?.canActivate(id)?id:'';};
  let galleryPage=0;const galleryPageCount=Math.max(1,Math.ceil(content.projects.length/gallerySlots.length));
  function setGalleryPage(page){galleryPage=Math.max(0,Math.min(galleryPageCount-1,page));for(const item of exhibits){item.display.visible=item.root.visible=item.page===galleryPage;}callbacks.onGallery?.({page:galleryPage,total:galleryPageCount,count:content.projects.length});}
  const nextWork=()=>{const i=Math.max(0,content.projects.findIndex(p=>!viewed.has(p.id))),s=gallerySlots[i%gallerySlots.length];return {page:Math.floor(i/gallerySlots.length),pose:s.tablet.view};};
  controller=new GalleryController(canvas,camera,{...callbacks,onClick:(x,y)=>{const id=pick(x,y);if(id)interaction.begin(id);}});
  controller.setPaused(true); // The loader hands control over at the doorway.
  interaction=createContentInteraction({camera,controller,entries,targets,callbacks,signal});
  let projectActions=null;
  const actionsPoint=new T.Vector3();
  function placeProjectActions(){
   if(!projectActions)return;
   const {element,entry}=projectActions,{surface,size}=entry.tablet;
   const viewport=camera.userData.presentationViewport;
   const inFront=surface.worldToLocal(actionsPoint.copy(camera.position)).z>.17;
   const inView=surface.getWorldPosition(actionsPoint).applyMatrix4(camera.matrixWorldInverse).z<-.45;
   if(!viewport||!entry.root.visible||!inFront||!inView){element.style.visibility='hidden';return;}
   const corners=projectPresentationSurface({kind:'project',root:surface,size},camera);
   if(corners.every(p=>p.x<0)||corners.every(p=>p.x>1)||corners.every(p=>p.y<0)||corners.every(p=>p.y>1)){
    element.style.visibility='hidden';return;
   }
   const points=corners.map(({x,y})=>({x:x*viewport.width,y:y*viewport.height}));
   const transform=quadTransform(points,galleryTabletPixels.width,galleryTabletPixels.height);
   if(!transform){element.style.visibility='hidden';return;}
   element.style.transform=`matrix3d(${transform.join(',')})`;
   element.style.visibility='visible';
  }
  function bindProjectActions(id,element){
   const entry=entries.find(item=>item.linksOnly&&item.id===id);
   if(!entry)return;
   element.style.width=`${galleryTabletPixels.width}px`;
   element.style.height=`${galleryTabletPixels.height}px`;
   const binding={element,entry};projectActions=binding;placeProjectActions();
   return ()=>{if(projectActions===binding)projectActions=null;};
  }
  canvas.addEventListener('pointermove',e=>lastPointer={x:e.clientX,y:e.clientY},{signal});canvas.addEventListener('pointerleave',()=>lastPointer=null,{signal});
  setGalleryPage(0);
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});composer=new EffectComposer(renderer,target);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new T.Vector2(1,1),.28,.45,1.35));composer.addPass(new SMAAPass());composer.addPass(new OutputPass());
  // One cached, reduced-size reflection gives the large stone floor real depth.
  const reflectionOutline=new T.Shape();for(const [i,[x,z]]of galleryFootprint.entries()){if(i===0)reflectionOutline.moveTo(x,-z);else reflectionOutline.lineTo(x,-z);}reflectionOutline.closePath();reflection=new Reflector(new T.ShapeGeometry(reflectionOutline),{color:0x7e7770,textureWidth:768,textureHeight:512,clipBias:.003});reflection.rotation.x=-Math.PI/2;reflection.position.set(0,.001,0);reflection.material.transparent=true;reflection.material.depthWrite=false;reflection.material.fragmentShader=reflection.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );','gl_FragColor = vec4( blendOverlay( base.rgb, color ), 0.18 );');scene.add(reflection);
  const reflected=reflection.onBeforeRender;let reflectionTime=-Infinity;const lastEye=new T.Vector3(Infinity,0,0),lastTurn=new T.Quaternion();reflection.onBeforeRender=function(r,s,c){if(c!==camera)return;const now=performance.now(),moving=c.position.distanceToSquared(lastEye)>.0001||c.quaternion.angleTo(lastTurn)>.001;if(now-reflectionTime<1000/(moving?24:4))return;reflectionTime=now;lastEye.copy(c.position);lastTurn.copy(c.quaternion);reflected.call(this,r,s,c);};
  reflection.material.fragmentShader=reflection.material.fragmentShader.replace('0.18 );','0.11 );').replace('vec4 base = texture2DProj( tDiffuse, vUv );',`vec4 base=vec4(0.);for(int i=0;i<4;i++){vec4 p=vUv;p.xy+=vec2(i==0?-1.:i==1?1.:0.,i==2?-1.:i==3?1.:0.)*.0024*p.w;base+=texture2DProj(tDiffuse,p)*.25;}`);
  function resize(){const r=canvas.getBoundingClientRect(),scale=renderScale(r.width,r.height,devicePixelRatio)*quality;renderer.setPixelRatio(scale);renderer.setSize(r.width,r.height,false);composer.setPixelRatio(scale);composer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.userData.presentationViewport={width:r.width,height:r.height};camera.updateProjectionMatrix();const t=reflection.getRenderTarget();t.setSize(Math.min(1024,Math.round(r.width*.65)),Math.min(768,Math.round(r.height*.65)));}
  observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const compileStart=performance.now();callbacks.onProgress({stage:'prepare',phase:'조명과 전시 공간을 마무리하고 있어요'});await prepareSceneGpu({renderer,scene,camera,target:composer.renderTarget1,signal});signal.throwIfAborted();const compileMs=performance.now()-compileStart;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const lightRecords=architecture.spotSources.map(s=>({...s,score:0}));let lastLights=-1,lastNearby=-1,lastHover=-1;
  function render(){
   if(disposed)return;raf=requestAnimationFrame(render);clock.update();const raw=clock.getDelta(),dt=Math.min(raw,.2),time=clock.getElapsed();if(document.hidden)return;
   if(controller.paused&&!liveBackdrop&&['idle','reading'].includes(interaction.phase)){audio.update(controller.position,controller.motion,dt,false);return;}
   clouds.update(time);screenTime.value=time;
   controller.step(dt);interaction.step(dt);
   camera.updateMatrixWorld();placeProjectActions();
   if(!controller.paused&&time-lastNearby>.12){lastNearby=time;interaction.updateNearby();}
   if(time-lastLights>.35){lastLights=time;for(const s of lightRecords)s.score=(s.x-camera.position.x)**2+(s.z-camera.position.z)**2;lightRecords.sort((a,b)=>a.score-b.score);for(const [i,l]of spots.entries()){const s=lightRecords[i];l.position.set(s.x,s.y,s.z);l.target.position.fromArray(s.target);}}
   if(controller.paused||ending||controller.pointer){if(hover){hover='';callbacks.onHover('');}}
   else if(lastPointer&&time-lastHover>.15){lastHover=time;const id=pick(lastPointer.x,lastPointer.y);if(id!==hover){hover=id;callbacks.onHover(id);}}
   audio.update(controller.position,controller.motion,dt,!controller.paused&&!ending);renderer.info.autoReset=false;renderer.info.reset();meter.begin();composer.render();meter.end(raw,quality,{position:controller.position,area:controller.area,presentation:interaction.phase,seated:controller.seated});
   canvas.dataset.gallery=JSON.stringify({style:'mineral-gallery',environment:'above-clouds',floor:galleryFloor,elevation:galleryElevation,exhibits:exhibits.length,ending});
  }
  composer.render();meter.ready({readyMs:performance.now()-started,assetMs,compileMs});render();
  function guide(name){
   if(interaction.phase!=='idle')return;
   if(name!=='atelier'){controller.guide(name);return;}
   if(!content.projects.length)return;
   const next=nextWork();setGalleryPage(next.page);controller.guide(name,next.pose);
  }
  return {dispose,bindProjectActions,pause:(value,animate=false)=>{liveBackdrop=animate;if(value||interaction.phase==='idle')controller.setPaused(value);},setViewed:value=>{viewed=value;},setEnding:value=>{if(value)controller.cancelRoute();ending=value;interaction.setEnabled(!value);},interact:id=>interaction.begin(id),closeContent:()=>interaction.close(),observeContent:r=>interaction.observe(r),stand:()=>controller.stand(),galleryPage:offset=>{if(interaction.phase==='idle')setGalleryPage(galleryPage+offset);},guide,cancelGuide:()=>controller.cancelRoute(),touch:(x,z)=>{if(controller.paused)return;if(x||z){controller.cancelRoute();controller.stand();}controller.touchMove={x,z};},touchAction:(a,v)=>controller.touchAction(a,v),reset:()=>{ending=false;audio.reset();interaction.reset();controller.reset();setGalleryPage(0);}};
 }catch(error){dispose();throw error;}
}
