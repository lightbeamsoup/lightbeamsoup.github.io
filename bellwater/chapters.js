import {currentRecord,rememberIndustryReplay} from './review-replays.js?v=54';
import {addRiverNotes,rememberRiver} from './river-notes.js?v=54';
import {captainPlan,handoff,passWatch,automatic,followUp,replayAid,crewNight} from './story-captain.js?v=55';
import {fieldPlan,orderPrice,loadId,chargeLoad,techniqueCommand,applyTechnique} from './field-orders.js?v=55';
import {keepWork,keepsakeIndex} from './works-keepsakes.js?v=59';
import {replayCelebration} from './celebrations.js?v=46';
import {tally,takeStock} from './playtime.js?v=55';
import {councilAdvance} from './council.js?v=55';
import {connectionEpisodes,freeRun,tripInfo,connectionReady,connected,departurePlan} from './connection.js?v=59';
import {deed,ridgeDelivery} from './board.js?v=57';
import {episode as mill} from './mill.js';
import {episode as order} from './order.js?v=28';
import {episode as reedbank} from './reedbank.js?v=55';
import {episode as forge} from './forge.js?v=55';
import {episode as survey} from './survey.js';
import {episode as departure} from './departure.js';
import {episode as signal} from './signals.js?v=28';
import {assignment,jobs} from './assignments.js?v=55';
import {roster} from './guild.js?v=54';
import {move} from './campaign.js?v=59';

import {blueprint,issued,receive,relics} from './equipment.js';
import {lessonsById} from './keepsakes.js?v=54';
import {chapterReady,preview,isAssignment,delivery,industryTitle,route} from './industry.js?v=54';
import {dedications} from './bells.js?v=54';
import {episodes as iron} from './iron.js?v=55';
import {episodes as works} from './works.js?v=55';
import {episodes as highrail} from './highrail.js?v=54';
import {episode as exchange,recoverLocalJourneys} from './exchange.js?v=54';

export const episodes={mill,order,reedbank,forge,survey,signal,departure,
  ...lessonsById,...dedications,...iron,...works,...highrail,exchange,...connectionEpisodes};
for(const id of Object.keys(jobs))episodes[id]=assignment(id);
export const titles={
  ...Object.fromEntries(Object.keys(connectionEpisodes).map(k=>[k,tripInfo(k).title])),
  mill:'The millrace',order:'The landing order',reedbank:'Across to Reedbank',
  forge:'The apprentice',survey:'The missing road',signal:'The signal house',departure:'The first train',
  ...Object.fromEntries(route.map(k=>[k,industryTitle(k)])),
  ...Object.fromEntries(Object.entries(relics).map(([k,r])=>[blueprint(k),r[5]])),
  ...Object.fromEntries(Object.entries(jobs).map(([id,j])=>[id,j.job]))
};
export function available(s,id){
  if(connected(id))return connectionReady(s,id);
  switch(id){
    case 'mill':return true;
    case 'jobMara':case 'jobOrin':return s.orin;
    case 'jobTess':case 'order':return !!s.machine;
    case 'reedbank':return !!s.landing;
    case 'forge':return !!s.landing&&(!!s.age.results.reedbank||s.taught);
    case 'survey':case 'jobPip':return s.second;
    case 'signal':return s.power;
    case 'departure':return s.third;
    default:{
      const item=Object.keys(relics).find(k=>id===blueprint(k));
      if(item)return !!s.taught&&issued(s,item);
      return chapterReady(s,id);
    }
  }
}
// A paused trip needs its inputs, never a second copy of the whole town.
// Keep this list with the episode registry so later ages opt in explicitly.
const inputs={
  reedbank:['charter'],survey:['hamlet','relic','ring'],forge:['tool','trade','commissions'],
  signal:['mail','lines'],seam:['vein','oil'],kiln:['salvage'],gear:['drive'],
  yard:['civic','requests'],apprentice:['marks','mail','method'],shift:['operator'],
  pass:['road','discoveries','bearings'],convoy:['treaty','freed'],trial:['link']
};
export function outingResults(s){
  const results={};
  for(const id of route.concat('reedbank','forge','survey','signal')){
    const record=currentRecord(id,s.age.results[id]);
    if(!record||typeof record!=='object')continue;
    results[id]={}; // Presence alone matters for dedication previews.
    for(const key of inputs[id]||[])if(key in record)results[id][key]=structuredClone(record[key]);
  }
  addRiverNotes(s,results);
  return results;
}
function context(s,plan){
  const {wheel,flour,timber,ore,ending,machine,landing,car}=s;
  const town={wheel,flour,timber,ore,ending,machine,landing,car,sign:!!s.sign},crew={};
  for(const [id,{level,skill}] of Object.entries(roster(s)))crew[id]={level,skill};
  return {town,crew,results:outingResults(s),
    kit:plan.kit,support:plan.support,order:plan.extra,cost:plan.cost};
}
function legal(scene,id){
  return [...scene.actions,...(scene.spots||[])].some(a=>a.id===id&&!a.disabled);
}
// The starting conditions and actions are immutable within a trip. Resuming
// after a week of production cannot change the number of baskets on a ferry.
export function openEpisode(s,id,extra=null){
  if(!Object.hasOwn(episodes,id)||!available(s,id))return null;
  const module=episodes[id];
  const prior=s.age.files[id];
  const regional=connected(id);
  if(!prior&&extra&&!isAssignment(id)&&!regional)return null;
  const requested=!prior&&loadId(extra);
  const cargo=requested?orderPrice(s,id,extra):null;
  if(requested&&!cargo)return null;
  // A major load replaces the usual shipment or regional cart.
  const plan=regional?null:preview(s,id,prior||cargo?null:extra);
  const departure=regional&&!prior?departurePlan(s,id,cargo?'none':extra||'none'):null;
  if(regional?!prior&&!departure:!plan.ok)return null;
  const file=prior||{ctx:regional?departure.ctx:context(s,plan),orders:[]};
  const ctx=file.ctx;
  if(!prior&&(regional||isAssignment(id))){
    ctx.ordersV=1;
    ctx.fieldPlan=fieldPlan(s,id,cargo);
    const captain=captainPlan(s,id,ctx.fieldPlan);
    if(captain)ctx.captain=captain;
    if(cargo)ctx.cargo={stock:cargo.stock,cost:cargo.cost};
  }
  // A saved crossing replays the patrol and recharge rules it started with.
  if(!prior&&Object.hasOwn(jobs,id))ctx.wardenRules=3;
  if(!prior&&id==='kiln')ctx.pressure=true;
  if(!prior&&id==='convoy'){ctx.convoyRules=2;ctx.watchReview=true;ctx.braced=true}
  const current={id,ctx,module,used:[],feedback:''};
  try{
    const state=current.state=module.initial(ctx);
    // A higher starting heat can invalidate a recorded burn at the cap.
    // Freeze only the pre-upgrade prefix. Fresh openings and retries use the new lane.
    const oldHeat=id==='yard'?(file.legacyHeatOrders??=file.orders.length):0;
    const earlier=oldHeat?{...ctx,legacyHeat:true}:ctx;
    for(const [index,cmd] of file.orders.entries()){
      if(state.done||!takeOrder(current,cmd,index<oldHeat?earlier:ctx))throw Error('Unexpected command');
    }
    if(state.done)throw Error('Completed file');
    if(cargo)chargeLoad(s,cargo);
    else if(departure){
      for(const [k,v] of Object.entries(departure.cost))s[k]-=v;
    }else if(!prior&&plan.cost)s[plan.stock]-=plan.cost;
    s.age.files[id]=file;
    s.age.active=id;
  }catch{
    // A damaged activity can't take town progress down with it.
    delete s.age.files[id];s.age.active=null;
    return null;
  }
  return current;
}
function takeOrder(current,cmd,ctx){
  if(techniqueCommand(cmd))return applyTechnique(current,cmd);
  if(handoff(cmd))return passWatch(current,cmd);
  const {state,module}=current;
  if(automatic(cmd)){
    if(cmd.startsWith('night:'))return current.id==='shift'&&current.entrusted&&
      legal(module.view(state,current.ctx),'auto')&&!!crewNight(current,cmd);
    return replayAid(current,cmd);
  }
  if(!legal(module.view(state,current.ctx),cmd))return false;
  current.feedback='';
  module.act(state,cmd,ctx);
  return true;
}
export function play(s,current,cmd){
  if(!current||s.age.active!==current.id||s.age.files[current.id]?.ctx!==current.ctx)return false;
  const {id,ctx,state,module,used=[]}=current;
  // Internal orders can only come from a recorded departure or the crew.
  if(automatic(cmd))return false;
  const log=s.age.files[id].orders;
  if(id==='shift'&&cmd==='auto'&&current.entrusted){
    if(!legal(module.view(state,ctx),cmd))return false;
    const recorded=crewNight(current);
    log.push(recorded);
    return true;
  }
  if(!takeOrder(current,cmd,ctx))return false;
  if(!state.done){
    log.push(cmd);
    if(current.entrusted&&!techniqueCommand(cmd)){
      const aid=followUp(current);
      if(aid)log.push(aid);
    }
    return true;
  }
  delete s.age.files[id];
  s.age.active=null;
  if(id===freeRun){
    s.age.rambles=((s.age.rambles||0)+1)%1000000;
    const r=state.result;
    const before=s[r.ridgeStock];
    r.summary+=' '+ridgeDelivery(s,r.ridgeStock,r.ridgeLoad);
    tally(s,'trails');
    tally(s,'shared',r.ridgeLoad-(s[r.ridgeStock]-before));
    takeStock(s,'trail');
    s.age.results[id]=r;
    s.age.notice=id;
    return true;
  }
  if(!s.age.results[id]){
    const r=state.result;
    if(connected(id)&&(used.length||ctx.cargo))r.fieldReceipt={
      used:used.slice(),...ctx.cargo&&{cargo:{...ctx.cargo,id:ctx.fieldPlan.load}}
    };
    if(isAssignment(id)){
      r.dispatch={support:ctx.support,kit:ctx.kit,order:ctx.order,cost:ctx.cost};
      if(used.length)r.dispatch.used=used.slice();
      if(ctx.cargo)r.dispatch.cargo={...ctx.cargo,id:ctx.fieldPlan.load};
      r.delivery=delivery(s,id);
    }
    const receipt=connected(id)?r.fieldReceipt:r.dispatch;
    if(current.captainNotes?.length)receipt.captainNotes=current.captainNotes.slice();
    if(ctx.fieldPlan?.master&&used.some(key=>ctx.fieldPlan.tools[key]==='master')){
      receipt.master={...ctx.fieldPlan.master};
    }
    s.age.results[id]=r;
    receive(s,id);
    if(id==='mill'&&!s.wheel)move(s,r.wheel);
    if(id==='order'){
      if(!s.landing)move(s,'work');
      s.timber=Math.min(48,s.timber+r.favors);
      s.flour=Math.min(24,s.flour+r.favors);
    }
    if(id==='forge'&&!s.taught)move(s,'teach');
    if(id==='departure'&&!s.car)move(s,r.car);
    deed(s,id,Date.now(),module.job);
    const convoy=councilAdvance(s,id);
    if(convoy)r.summary+=' Dispatch · '+convoy;
    s.age.notice=id==='survey'&&s.tunnel&&r.ring&&!s.sign?rememberRiver(s,id,r):id;
  }else{
    // Replays may earn challenge marks and their assists. Keep the first decision.
    if(Object.hasOwn(jobs,id)&&state.result.watchStar)s.age.results[id].watchStar=true;
    const inspection=id==='convoy'&&state.result.crosswind&&!s.age.results[id].windStar&&!s.age.results[id].crosswind;
    if(id==='convoy'&&state.result.crosswind)s.age.results[id].windStar=true;
    if(id==='cPosts'&&state.result.rescueCell||id==='cBrassWarden'&&state.result.brassStorm)s.age.results[id].stormStar=true;
    const journeys=id==='exchange'?recoverLocalJourneys(s.age.results.exchange,state.result):[];
    const learned=rememberIndustryReplay(id,s.age.results[id],state.result);
    const party=replayCelebration(id,s.age.results[id],state.result);
    s.age.notice=journeys.length?'localJourneys':inspection?'industry-convoy':party||learned||rememberRiver(s,id,state.result)||'replay';
  }
  if(used.length){
    const name=keepWork(s,id);
    if(name)current.keepsake={name,id,index:keepsakeIndex(id)};
  }
  return true;
}

// Rebuild from the original departure, including the one-time cargo. Keep
// the old file until every remaining order has replayed successfully.
export function undoTrip(s,current,restart=false){
  const {id,ctx}=current;
  const file=s.age.files[id];
  if(s.age.active!==id||file?.ctx!==ctx||!file.orders.length)return null;
  const last=file.orders.at(-1);
  if(!connected(id)&&(restart||!(techniqueCommand(last)||handoff(last)||automatic(last))))return null;
  const before=file.orders;
  file.orders=restart?[]:before.slice(0,-1);
  const next=openEpisode(s,id);
  if(!next){file.orders=before;s.age.files[id]=file;s.age.active=id}
  return next;
}
