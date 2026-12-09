import {useLayoutEffect,useRef} from 'react';
import {X} from 'lucide-react';
import './music-credits.css';

export function MusicCredits({onClose}){
 const dialogRef=useRef(null);
 useLayoutEffect(()=>{
  const dialog=dialogRef.current,previous=document.activeElement;
  dialog.showModal();
  return()=>{dialog.close();if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 return <dialog ref={dialogRef} className="music-credits" aria-labelledby="music-credits-title"
  onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
  <div className="music-credits-content">
   <button type="button" className="music-credits-close" onClick={onClose} aria-label="음원 크레딧 닫기" autoFocus><X size={20}/></button>
   <header><p className="music-credits-label">음원 크레딧</p><h2 id="music-credits-title">Cloud Letters</h2>
    <p>이 포트폴리오를 위해 구성한 배경음악입니다. 피아노 샘플의 제작자와 사용 허가를 안내합니다.</p>
   </header>
   <dl>
    <div><dt>피아노 샘플</dt><dd>Salamander Grand Piano V2 (Yamaha C5)</dd></div>
    <div><dt>샘플 제작자</dt><dd>Alexander Holm</dd></div>
    <div><dt>라이선스</dt><dd><a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a><small>Creative Commons Attribution 3.0</small></dd></div>
    <div><dt>원본 출처</dt><dd><a href="https://github.com/Tonejs/audio/tree/master/salamander" target="_blank" rel="noopener noreferrer">Salamander 피아노 샘플</a></dd></div>
    <div><dt>수정 사항</dt><dd>샘플의 음높이·음량·음색·잔향을 조절해 이 포트폴리오의 선율과 화음으로 구성했습니다.</dd></div>
   </dl>
  </div>
 </dialog>;
}
