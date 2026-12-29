// Expedition checkpoints are separate from campaign receipts. A complete
// notebook, a previewed ending or a new replay can never change a town's bell.
import {slotKey} from './campaign.js?v=31';
import {readAtlas,notes} from './expedition.js?v=17';

const total=Object.keys(notes).length;
export function riverChapters(s){
  const r=s.age.results;
  return [s.ending,r.reedbank||s.taught,s.second,r.survey||s.tunnel,s.car].map(Boolean);
}

export function episodeStatus(s,id,unlocked,next){
  const done=!!s.age.results[id],paused=!!s.age.files[id];
  if(!unlocked)return 'Locked';
  if(!done&&!paused&&!next)return s.board?.seenActivities?.includes('episode-'+id)?'Ready · Optional':'New · Optional';
  return state(done,false,paused);
}

function state(done,practice,paused){
  if(done)return paused?'✓ Resume replay':'✓ Complete · Replay';
  if(practice)return paused?'Resume practice':'Practice';
  return paused?'Resume':'Up next';
}

export function belfryProgress(s,data){
  const done=!!s.ending,practice=!s.orin;
  const count=readAtlas(data?.book).notes.length;
  const atlas='Optional atlas · '+count+'/'+total+(count===total?' complete':' notes');
  // load() keeps the chart but starts a fresh campaign passage after an
  // early practice win. A saved choice can be completed without a new fight.
  const paused=data?.mode==='journey'?!!data.trip?.length:
    ['fight','choice'].includes(data?.mode)||data?.mode==='report'&&!data.outcome;
  const detail=done?'First bell restored. '+(s.ending==='keeper'?'Pipkin came home.':'The beacon is lit.')+' Replays keep this choice.':
    practice?'Recruit Orin at the mill, then win and choose an ending to finish Chapter I. Practice keeps your notes.':
    data?.mode==='choice'?'The clamp is broken. Choose Pipkin or the lamp to complete Chapter I.':
    data?.outcome?'Practice kept your notes. Sail with Orin, break the clamp and choose an ending.':
    'Break the clamp and choose Pipkin or the lamp to complete Chapter I.';
  return {done,practice,paused,notes:count,atlas,status:state(done,practice,paused),detail:detail+' '+atlas+'.'};
}

function checkpoint(key){
  try{return JSON.parse(localStorage.getItem(slotKey(key)))}catch{return null}
}

export function standaloneProgress(s){
  const belfry=belfryProgress(s,checkpoint('bellwater.belfry.4'));
  const data=checkpoint(s.tunnel?'bellwater.powerhouse.story.1':'bellwater.powerhouse.1');
  const done=!!s.power,practice=!s.tunnel,paused=data?.mode==='fight';
  const detail=done?'The generator is online. Replays keep the power on.':
    practice?'Recover the signal key in the tunnel to restore power. Practice uses a separate save.':
    'Protect Tess until the generator runs. The signal house opens next.';
  return {belfry,generator:{done,practice,paused,status:state(done,practice,paused),detail}};
}
