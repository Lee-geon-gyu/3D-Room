// One continuous entrance approach, independent of the resource percentage.
export const loadingStoryboard=[
 {asset:'gallery-above-clouds-edge-glass.webp',name:'구름 위 100층 갤러리 외관'},
];
export const loadingShotDuration=8000;
export const loadingSequenceDuration=loadingStoryboard.length*loadingShotDuration;
export function loadingRevealDelay(elapsed){return Math.max(0,loadingSequenceDuration-elapsed);}
