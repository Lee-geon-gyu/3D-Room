import {counts} from '../state/session.js';

export function allExhibitsViewed(viewed,projects){
 return projects.length>0&&counts(viewed,projects).portfolio===projects.length;
}

export const endingWriting={korean:4/3,english:1,englishDelay:.3};
export const endingTimings={depart:2600,first:3800,firstOut:6900,gap:7500,second:7750,secondOut:10600,complete:11250};

export const endingAllowsMovement=stage=>stage==='clear'||stage==='depart';

export function endingStage(elapsed){
 let stage='clear';
 for(const [next,time] of Object.entries(endingTimings))if(elapsed>=time)stage=next;
 return stage;
}
