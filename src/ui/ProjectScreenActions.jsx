import {useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft} from 'lucide-react';

const captions={Process:'Process View',Web:'Web View',Proto_Type:'Prototype View'};

export function ProjectScreenActions({project,sceneRef,onViewed}){
 const actions=useRef(null);
 const panel=useRef(null);
 const primaryAction=useRef(null);
 const [screen,setScreen]=useState(null);
 const activeId=screen?.project.id;
 useLayoutEffect(()=>{
  if(!screen){
   if(project)setScreen({project,page:'links',phase:'opening'});
  }else if(project?.id!==activeId&&screen.phase!=='closing'){
   const startClip=screen.phase==='opening'?getComputedStyle(panel.current).clipPath:undefined;
   setScreen({...screen,phase:'closing',nextPage:null,focusOnOpen:false,startClip});
  }
 },[project,screen,activeId]);
 useLayoutEffect(()=>{
  if(activeId)return sceneRef.current?.bindProjectActions(activeId,actions.current);
 },[activeId,sceneRef]);
 useLayoutEffect(()=>{
  if(screen?.phase==='ready'&&screen.focusOnOpen)primaryAction.current?.focus({preventScroll:true});
 },[screen]);

 if(!screen)return null;
 const {project:active,page,phase,nextPage,focusOnOpen,startClip}=screen;
 const {description=active.description,metadata=active.metadata,hideProcess}=active.tablet??{};
 const links=hideProcess?active.links.filter(({label})=>label!=='Process'):active.links;
 const showInfo=page==='info';
 function switchPage(destination){
  setScreen({...screen,phase:'closing',nextPage:destination,focusOnOpen:true});
 }
 function finishAnimation(event){
  if(event.target!==event.currentTarget||event.pseudoElement)return;
  if(phase==='opening'&&event.animationName==='gallery-tablet-unfold'){
   setScreen({...screen,phase:'ready'});
  }
  if(phase!=='closing'||event.animationName!=='gallery-tablet-fold')return;
  if(showInfo&&(nextPage==='links'||project?.id!==active.id))onViewed(active.id);
  if(project?.id===active.id){
   setScreen({project,page:nextPage??page,phase:'opening',focusOnOpen});
  }else{
   setScreen(project?{project,page:'links',phase:'opening'}:null);
  }
 }

 return <div ref={actions} className="project-screen-actions" role="group" aria-label={`${active.title} 작품 태블릿`} data-switching={Boolean(nextPage||(phase==='opening'&&focusOnOpen))}>
  <div ref={panel} className="gallery-tablet-panel" data-phase={phase} data-page={page} style={startClip?{'--tablet-close-start':startClip}:undefined} onAnimationEnd={finishAnimation}>
   <div className="gallery-tablet-content" inert={phase!=='ready'}>
    {showInfo?<div className="gallery-tablet-info">
     <div className="gallery-tablet-copy">
      <p>{description}</p>
      <dl>{metadata?.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
     </div>
     <button ref={primaryAction} type="button" className="gallery-tablet-button gallery-tablet-back" onClick={()=>switchPage('links')}>
      <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true"/>
      <span>BACK</span>
     </button>
    </div>:<div className="gallery-tablet-buttons">
     <button ref={primaryAction} type="button" className="gallery-tablet-button" onClick={()=>switchPage('info')}>Project Info</button>
     {links.map(({label,href})=><a className="gallery-tablet-button" key={href} href={href} target="_blank" rel="noopener noreferrer" onClick={()=>onViewed(active.id)}>
      {captions[label]??label}
     </a>)}
    </div>}
   </div>
  </div>
 </div>;
}
