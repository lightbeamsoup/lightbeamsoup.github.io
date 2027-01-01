import {skyCases,skyCase,unlockedSky,canAscend} from './sky-stories.js?v=55';
import {skyScene,phase,freshStage} from './sky-scenes.js?v=55';
import {startFlight,flightPlan,flyable,coverName} from './flight.js?v=55';
import {people,person,crews,crewName,seats,busy,practices,onField} from './company.js?v=55';
import {outfit,standards,relics} from './equipment.js';
import {selectedMethod} from './fabrication.js?v=55';
import {deed} from './board.js?v=55';

const teamName=id=>id==='faculty'?'Station apprentices':crewName(id);
const teamKey=id=>typeof id==='string'&&(Object.hasOwn(crews,id)||id==='faculty');
const homeLane=k=>k==='river'?'river':'ridge';
const homePolicy=k=>k==='speed'?'speed':'shelter';
const bits=['sight','precise','guard','power','chart','observer','spare','refuge','certified','certWeather','local','cover','auto','trained','storm','pendingLanding'];
const paths=['watch','porter','runner'];
const kinds=['parts','kits'];
const nonnegative=n=>Number.isSafeInteger(n)&&n>0?Math.min(100000,n):0;
const list=(v,filter,n)=>Array.isArray(v)?[...new Set(v.filter(filter))].slice(0,n):[];
const names=ids=>list(ids,h=>typeof h==='string'&&Object.hasOwn(people,h),4);
const empty=()=>({done:[],records:{},lane:'ridge',policy:'shelter',voyages:0});
export function beginSky(s){
  if(!canAscend(s)||s.ascent)return false;
  if(s.age.notice==='cStation')s.age.notice=null;
  s.ascent=empty();
  return true;
}
const readRecord=o=>({
  team:teamKey(o?.team)?o.team:'faculty',lane:homeLane(o?.lane),tool:Object.hasOwn(standards,o?.tool)?o.tool:'field',
  method:homePolicy(o?.method),members:names(o?.members),...(kinds.includes(o?.used)?{used:o.used}:{}),
  ...(o?.trails?{trails:Math.min(2,nonnegative(o.trails))}:{}),...(o?.trail?{trail:true}:{}),...(o?.boat?{boat:true}:{}),...(o?.pilot?{pilot:true}:{}),...(o?.storm?{storm:true}:{})
});
export function readSky(s,raw){
  if(!canAscend(s)||!raw||!Array.isArray(raw.done))return;
  const a=empty();
  for(const id of list(raw.done,k=>typeof k==='string'&&Object.hasOwn(skyCases,k),28)){
    if(!unlockedSky(a,skyCases[id]))continue;
    a.done.push(id);
    a.records[id]=readRecord(raw.records?.[id]);
  }
  a.lane=homeLane(raw.lane);a.policy=homePolicy(raw.policy);
  if(a.records.crew4)a.crew=teamKey(raw.crew)?raw.crew:a.records.crew4.team;
  if(a.records.return5)a.voyages=nonnegative(raw.voyages);
  if(a.records.route5)a.proofs=nonnegative(raw.proofs)&15;
  if(raw.last&&a.done.includes(raw.last))a.last=raw.last;
  const o=raw.run,t=skyCase(o?.id);
  if(!o||!t||!unlockedSky(a,t)||!teamKey(o.team)||!Array.isArray(o.orders)||o.orders.length>160)return a;
  const load=kinds.includes(o.load)?o.load:null;
  const r={...readRecord(o),id:t.id,seed:nonnegative(o.seed)%10000,load,policy:homePolicy(o.policy),
    path:o.path==='freight'?'freight':'passage',pending:list(o.pending,k=>paths.includes(k),3),
    deputy:names(o.deputy),replay:a.done.includes(t.id),paid:!!load&&o.paid===true,
    aid:typeof o.aid==='string'?o.aid.slice(0,240):'',orders:[]};
  for(const k of bits)r[k]=o[k]===true;
  reset(r);
  for(const id of o.orders){
    if(typeof id!=='string'||!apply(r,id))return a;
  }
  if(r.used&&!r.paid&&!r.replay)return a;
  if(s.board?.run||[...r.members,...r.deputy].some(h=>busy(s,h)))return a;
  a.run=r;
  return a;
}
export function skyTeams(s,t){
  const a=s.ascent,teams=flyable(s);
  if(a.crew&&t!==skyCase('practice')&&!a.done.includes(t.id)&&t.project!=='lift'){
    if(a.crew==='faculty'||!teams.includes(a.crew))return ['faculty'];
    return [a.crew];
  }
  return teams.length?teams:['faculty'];
}
function canUse(s,r,id){
  return r.replay||r.paid||s.works?.[id]>0;
}

const stamp=(lane,storm)=>1<<((lane==='river'?2:0)+Number(storm));
export function quoteSky(s,id,opt={}){
  const a=s.ascent,t=skyCase(id);
  if(!a||!unlockedSky(a,t)||a.run)return null;
  const teams=skyTeams(s,t),team=teams.includes(opt.team)?opt.team:teams.includes(a.crew)?a.crew:teams[0];
  const members=team==='faculty'?[]:seats(s,team);
  const force=id==='route3'?'ridge':id==='route4'?'river':null;
  const lane=force||homeLane(opt.lane||a.lane),policy=homePolicy(opt.policy||a.policy);
  const seed=((s.seed%9900+Object.keys(skyCases).indexOf(id)*17+101+(id==='courier'?a.voyages*7:0))%10000);
  const storm=id==='return4'||id==='route3'||(seed%3===1&&t.project!=='lift');
  const home=startFlight(s),route={...home,team:members.length?team:null,lane,storm,
    guideBusy:seed%4!==1,transferUsed:seed%4!==0,callOffice:opt.partner!==false};
  const p=flightPlan(s,route),d=p[p.path],g=outfit(s),trained=members.some(h=>people[h].kind===t.job||practices(s,h).includes(t.job));
  const replay=a.done.includes(id);
  const usesGround=t.steps.includes('manifest');
  const fallback=a.done.includes('liftSide2')&&d.orders.includes('porter');
  const jobs=usesGround?d.orders.filter(k=>!(fallback&&k==='porter')):[];
  const deputy=usesGround&&d.cover?[d.cover.member]:[];
  const parts=t.steps.includes('splice')||jobs.length>1;
  const kits=t.steps.includes('fronts')||t.steps.includes('crossing')&&!a.done.includes('routeSide3');
  const load=opt.load==='parts'&&parts||opt.load==='kits'&&kits?opt.load:null;
  const tool=Object.hasOwn(standards,opt.tool)?opt.tool:g.standard;
  const issued=Object.keys(relics).filter(k=>g[k]);
  const pattern=selectedMethod(s,true)||selectedMethod(s)||g.pattern;
  const sources=[...issued,pattern].filter(Boolean);
  const has=key=>sources.includes(key);
  const previous=a.done.includes('route5'),proof=a.proofs||0;
  const aid=[deputy.length?coverName(d.cover)+' covers '+(p.path==='passage'?'the watch':'porters')+'.':'',
    d.paused?'Pauses '+d.paused+'.':'',d.assisted?p.office+' · covers '+d.assisted+'.':'',
    fallback?'The handcart takes the steps.':''].filter(Boolean).join(' ');
  const r={id,team,members,seed,path:p.path,tool,load,lane,policy,storm,replay,pending:jobs,deputy,aid:usesGround?aid:'',
    auto:a.done.includes('crew4'),trained,local:!!(s.sign||s.age.results.pass?.discoveries?.length),
    sight:tool==='field'||has('lantern')||has('seal'),precise:tool==='rigging'||has('gauge'),
    guard:a.done.includes('returnSide2')||tool==='ward'||has('lining')||has('charm'),power:has('reed')||has('anchor')||has('hook'),
    spare:a.done.includes('crewSide1'),observer:a.done.includes('routeSide2')||a.done.includes('returnSide3'),refuge:a.done.includes('routeSide3'),
    chart:a.done.includes('crewSide2')||a.done.includes('routeSide1'),cover:!!deputy.length||a.done.includes('returnSide1'),
    certified:previous&&!!(proof&stamp(lane,storm)),certWeather:!!(proof&stamp(lane,true)),
    pendingLanding:!!a.records.return3?.trail&&!a.records.return5,orders:[],paid:false};
  reset(r);
  const why=s.board?.run?'Finish or leave the current Wisp trail first. Your departure can wait.':
    load&&!canUse(s,r,load)?'The shelf is empty. Travel light or craft a replacement.':
    team==='faculty'&&id==='practice'&&a.crew&&a.crew!=='faculty'?
      'No other team is ready. Bring a squad home or restore its seats to transfer command.':
    team==='faculty'&&a.crew&&a.crew!=='faculty'&&!replay&&t.project!=='lift'?
      teamName(a.crew)+' is away or short of seats. Finish its work, restore its seats or qualify a new crew.':'';
  return {t,r,teams,force,why,parts,kits,impacts:p.impacts,office:usesGround&&d.offer?p.office:null,pattern,issued};
}
export function departSky(s,id,opt){
  const q=quoteSky(s,id,opt);
  if(!q||q.why)return false;
  s.ascent.run=q.r;
  delete s.ascent.last;
  return true;
}
function reset(r){
  r.index=0;r.v=freshStage();r.flags={};r.used=false;r.note='';
}
// Retrying or undoing a field order can free the same fitting within this
// outing. A charged fitting can never be drawn twice, refunded or exported.
function apply(r,id){
  if(id==='sign'||r.orders.length>=160)return false;
  const k=phase(r),a=skyScene(r).acts.find(o=>o.id===id);
  if(!a)return false;
  const {flags,miss,failed,...patch}=a.patch;
  r.orders.push(id);
  if(a.tag==='load')r.used=true;
  if(flags)Object.assign(r.flags,flags);
  r.note=miss||a.title+' · '+a.detail;
  if(failed){
    r.v=freshStage();
    r.note='The safety line caught you. Retry this crossing. Earlier work is safe.';
  }else if(a.next){
    r.index++;r.v=freshStage();
  }else{
    const counts=['crossing','fronts','fly','lesson','trim'].includes(k)&&id!=='inspected';
    r.v={...r.v,turn:r.v.turn+Number(counts),...patch};
  }
  return true;
}
function rewind(r,orders){
  reset(r);r.orders=[];
  for(const o of orders)if(!apply(r,o))return false;
  return true;
}
export function skyAction(s,id,now=Date.now()){
  const a=s.ascent,r=a?.run;
  if(!r)return false;
  const t=skyCase(r.id);
  if(id==='leave'){delete a.run;return true}
  if(id==='undo')return !!r.orders.length&&rewind(r,r.orders.slice(0,-1));
  if(id==='retry'){
    const index=r.index,old=r.orders.slice();
    reset(r);r.orders=[];
    for(const o of old){if(r.index===index)break;apply(r,o)}
    return true;
  }
  if(id==='sign'){
    if(phase(r))return false;
    if(r.id==='practice')a.crew=r.team;
    if(r.replay&&r.flags.trails>(a.records[r.id].trails||0))a.records[r.id].trails=r.flags.trails;
    if(!r.replay){
      if(t.group&&!t.side){
        if(!a.records.route5)a.lane=r.lane;
        a.policy=r.policy;
      }
      if(r.id==='route5'||r.id==='courier')a.proofs=(a.proofs||0)|stamp(r.lane,r.storm);
      if(r.id==='courier')a.voyages=Math.min(100000,a.voyages+1);
      else if(r.id!=='practice'){
        a.done.push(r.id);a.last=r.id;
        if(r.id==='crew4')a.crew=r.team;
        a.records[r.id]=readRecord({...r,method:r.policy,used:r.paid?r.load:null,...r.flags});
        if(r.team!=='faculty')onField(s,r.team,t.job);
        // Settle while the party is still unavailable to home duty.
        deed(s,'sky-'+r.id,now,t.job);
      }
    }
    delete a.run;
    return true;
  }
  const step=skyScene(r).acts.find(o=>o.id===id);
  if(!step||step.tag==='load'&&!canUse(s,r,r.load))return false;
  if(!apply(r,id))return false;
  if(step.tag==='load'&&!r.paid&&!r.replay){
    s.works={...s.works,[r.load]:s.works[r.load]-1};
    r.paid=true;
  }
  return true;
}
export const wing=teamName;
export const flightName=r=>teamName(r.team)+(r.members.length?' · '+r.members.map(person).join(', '):'');
