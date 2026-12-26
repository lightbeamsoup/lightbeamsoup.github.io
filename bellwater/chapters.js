import {episode as mill} from './mill.js';
import {episode as order} from './order.js';
import {episode as reedbank} from './reedbank.js';
import {episode as forge} from './forge.js';
import {episode as survey} from './survey.js';
import {episode as departure} from './departure.js';
import {episode as signal} from './signals.js';
import {assignment,jobs} from './assignments.js';
import {roster} from './guild.js';
import {move} from './campaign.js?v=5';

export const episodes={mill,order,reedbank,forge,survey,signal,departure};
for(const id of Object.keys(jobs))episodes[id]=assignment(id);
export const titles={
  mill:'The millrace',order:'The landing order',reedbank:'Across to Reedbank',
  forge:'The apprentice',survey:'The missing road',signal:'The signal house',departure:'The first train',
  ...Object.fromEntries(Object.entries(jobs).map(([id,j])=>[id,j.job]))
};
export function available(s,id){
  switch(id){
    case 'mill':return true;
    case 'jobMara':case 'jobOrin':return s.orin;
    case 'jobTess':case 'order':return !!s.machine;
    case 'reedbank':return !!s.landing;
    case 'forge':return !!s.landing&&(!!s.age.results.reedbank||s.taught);
    case 'survey':case 'jobPip':return s.second;
    case 'signal':return s.power;
    case 'departure':return s.third;
    default:return false;
  }
}
function context(s){
  const {age,...town}=s;
  return {town,crew:roster(s),results:structuredClone(age.results)};
}
function legal(scene,id){
  return [...scene.actions,...(scene.spots||[])].some(a=>a.id===id&&!a.disabled);
}
// The starting conditions and actions are immutable within a trip. Resuming
// after a week of production cannot change the number of baskets on a ferry.
export function openEpisode(s,id){
  if(!Object.hasOwn(episodes,id)||!available(s,id))return null;
  const module=episodes[id];
  const file=s.age.files[id]||{ctx:context(s),orders:[]};
  const ctx=file.ctx;
  let state;
  try{
    state=module.initial(ctx);
    for(const cmd of file.orders){
      if(state.done||!legal(module.view(state,ctx),cmd))throw Error('Unexpected command');
      module.act(state,cmd,ctx);
    }
    if(state.done)throw Error('Completed file');
    s.age.files[id]=file;
    s.age.active=id;
  }catch{
    // A damaged activity can't take town progress down with it.
    delete s.age.files[id];s.age.active=null;
    return null;
  }
  return {id,ctx,state,module};
}
export function play(s,current,cmd){
  if(!current||s.age.active!==current.id)return false;
  const {id,ctx,state,module}=current;
  if(!legal(module.view(state,ctx),cmd))return false;
  module.act(state,cmd,ctx);
  if(!state.done){s.age.files[id].orders.push(cmd);return true}
  delete s.age.files[id];
  s.age.active=null;
  if(!s.age.results[id]){
    const r=state.result;
    s.age.results[id]=r;
    if(id==='mill'&&!s.wheel)move(s,r.wheel);
    if(id==='order'){
      if(!s.landing)move(s,'work');
      s.timber=Math.min(48,s.timber+r.favors);
      s.flour=Math.min(24,s.flour+r.favors);
    }
    if(id==='forge'&&!s.taught)move(s,'teach');
    if(id==='departure'&&!s.car)move(s,r.car);
    s.age.notice=id;
  }else s.age.notice='replay';
  return true;
}
