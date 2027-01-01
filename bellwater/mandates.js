// One chapter watch per home day. A standing receipt stays authoritative
// even if a squad is reassigned, the board is reopened or priority changes.
import {automatic,crews,houseIds,houses} from './guild-charters.js?v=55';
import {chapterSquads,reliefCrew} from './guild-command.js?v=55';
import {jobs,jobsText,people,canWork,seats,recorded,practices,assignment} from './company.js?v=55';
import {enabledPosts,operations,homeDay,instruction,setOperation} from './operations.js?v=55';
import {methodRecord,methodCover,graduateCover} from './methods.js?v=55';
import {standingOrders,standingReceipt,heldStanding} from './standing.js?v=55';
import {standingRows,dailyBoard,mapped} from './route-selection.js?v=55';
import {trailNote} from './civic-trail.js?v=53';
import {logWatch} from './watch-log.js?v=55';

export const aids={
  timber:['Trestle crossing','trestle'],ore:['Trolley brake shoe','brake'],flour:['School kitchen','shelter'],
  repair:['Relief fitter','fitter'],survey:['Approach notes',null],rescue:['Return pilot','pilot']
};
export const dutiesAt={
  bridge:['Mill crossing','The carpenters moved the crossing upstream. Families can reach the mill with dry feet.',['timber','ore','repair']],
  school:['School launch','The class came home by launch. The school pennant went with them.',['rescue','flour','survey']],
  workshop:['Workshop spur','The old trolley is turning again. The late shift can ride home.',['repair','ore','timber']],
  shelter:['High Road refuge','A lantern marks the safe way to the refuge for tonight’s travelers.',['survey','rescue','flour','repair']]
};
const stops={
  steps:'The market children tied the last knot at the steps. The boat came back under the clock.',
  boatyard:'The class stopped at the boatyard. The apprentices taught them to mend a rowlock on the way home.'
};
const modes={home:['bridge','workshop'],crossing:['school','workshop'],high:['shelter']};
const state=s=>s.board?.service?.mandates;
export const watchesOn=s=>automatic(s)&&!!state(s)?.enabled;
const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
const has=(table,k)=>typeof k==='string'&&Object.hasOwn(table,k);
const empty=()=>({enabled:false,held:{},scenes:{},prior:{},local:{}});
export function readMandates(raw){
  if(!raw||typeof raw.enabled!=='boolean')return;
  const v=empty(),taken=new Set();
  v.enabled=raw.enabled;
  for(const h of houses){
    if(jobs.includes(raw.prior?.[h]))v.prior[h]=raw.prior[h];
    if(modes[h].includes(raw.local?.[h]))v.local[h]=raw.local[h];
    for(const key of ['held','scenes']){
      const r=raw[key]?.[h];
      if(!r||!has(people,r.member)||!validDay(r.day)||!jobs.includes(r.kind))continue;
      const {team,member,day,kind,service}=r;
      if(!(has(crews,team)||key==='scenes'&&team===null&&r.method===true))continue;
      const row={team,member,kind,day,...(r.method===true?{method:true}:{})};
      if(key==='held'&&!taken.has(kind)){
        taken.add(kind);
        if(['timber','repair'].includes(kind)&&r.rig===true&&!Object.values(v.held).some(a=>a.rig))row.rig=true;
        v.held[h]=row;
      }
      if(key==='scenes'&&modes[h].includes(service)&&dutiesAt[service][2].includes(kind)){
        v.scenes[h]={...row,service,...(service==='school'&&has(stops,r.stop)?{stop:r.stop}:{})};
      }
    }
  }
  if(raw.letter===true&&v.scenes.crossing){
    v.letter=true;
    if(['steps','boatyard'].includes(raw.stop))v.stop=raw.stop;
  }
  if(validDay(raw.day)){
    v.day=raw.day;
    v.used=Object.keys(crews).filter(c=>Array.isArray(raw.used)&&raw.used.includes(c)).slice(0,3);
  }
  return v;
}
export function toggleWatches(s,on){
  if(!automatic(s)||!s.board?.service||typeof on!=='boolean')return false;
  const v=s.board.service.mandates??=empty();
  if(on&&!operations(s))for(const h of houseIds(s))setOperation(s,h,'balanced');
  v.enabled=on;
  return true;
}
export const responsibility=(s,h)=>state(s)?.local?.[h]||
  (h==='crossing'&&s.age.results.cJunction?.stop==='spur'||h==='home'&&s.car==='freight'?'workshop':modes[h][0]);
export function chooseLocal(s,h,key){
  if(!watchesOn(s)||!houseIds(s).includes(h)||!modes[h].includes(key))return false;
  state(s).local[h]=key;
  return true;
}
function describe(h,r){
  const info=r.service?dutiesAt[r.service]:aids[r.kind];
  const detail=r.service?stops[r.stop]||info[1]:r.kind==='survey'?'Up to +4 search points (85% limit) on the next eligible Survey send. Needs a request, lead or call. Tips and second clues go first.':trailNote(info[1]);
  return {...r,house:h,title:info[0],detail};
}
export function mandateScene(s,h){
  const r=state(s)?.scenes?.[h];
  return r?{...describe(h,r),letter:h==='crossing'&&!!state(s).letter,stop:h==='crossing'?state(s).stop:null}:null;
}
export const schoolQuestion=s=>watchesOn(s)&&!!state(s)?.letter&&!state(s).stop;
export function schoolStop(s,stop){
  if(!schoolQuestion(s)||!['steps','boatyard'].includes(stop))return false;
  state(s).stop=stop;
  return true;
}
export function heldSupport(s){
  if(!automatic(s))return [];
  const op=operations(s);
  return houseIds(s).flatMap(h=>{
    const r=state(s)?.held?.[h];
    if(!r||r.kind==='survey'&&op?.notes!=='survey'||r.kind==='flour'&&op?.rest!=='flour')return [];
    return [describe(h,r)];
  });
}
export function releaseSupport(s,h){
  const r=heldSupport(s).find(a=>a.house===h);
  if(!r)return false;
  if(r.kind==='flour')delete operations(s).rest;
  if(r.kind==='survey')delete operations(s).notes;
  delete state(s).held[h];
  return true;
}
export function useSupport(s,k){
  const r=heldSupport(s).find(a=>a.kind===k);
  if(!r)return false;
  releaseSupport(s,r.house);
  return aids[k][1];
}
export const trailSupport=(s,k)=>k!=='survey'&&heldSupport(s).find(a=>a.kind===k);
const match=(role,k)=>role==='balanced'||({
  supply:['timber','ore','flour'],maintenance:['repair','timber','ore'],community:['flour','rescue'],
  diplomacy:['rescue'],exploration:['survey']
}[role]||[]).includes(k);
function practitioner(s,c,k,blocked){
  if(!c||blocked.includes(c)||!canWork(s,c)||!match(instruction(s,c),k))return;
  return seats(s,c).find(m=>recorded(s.company.fields[m]).includes(k)||practices(s,m).includes(k));
}
function possible(s,k,day){
  const op=operations(s);
  if(!mapped(s,k)||[s.board.run,s.board.away].some(r=>r?.kind===k))return false;
  if(k==='survey')return !op.notes&&(!op.chart||op.chart<day);
  if(k==='flour')return !op.rest&&(!op.camp||op.camp<day);
  return true;
}
function routeWorker(s,o,blocked){
  const {hero,house,kind}=o;
  if(!match(instruction(s,hero),kind))return;
  const team=reliefCrew(s,hero,kind,blocked)||hero;
  const member=practitioner(s,team,kind,blocked);
  if(member)return {team,member,kind};
  const cover=methodCover(s,house,kind,blocked);
  if(cover&&match(instruction(s,cover.team),kind))return {team:cover.team,member:cover.member,kind,method:true};
}
function atPost(s,h,blocked){
  const service=responsibility(s,h),kinds=dutiesAt[service][2];
  const last=state(s)?.scenes?.[h]?.team;
  const teams=chapterSquads(s,h).sort((a,b)=>Number(a===last)-Number(b===last));
  const lesson=methodRecord(s,h);
  if(lesson&&kinds.includes(lesson.kind)){
    const r=graduateCover(s,h,lesson.kind,blocked)||methodCover(s,h,lesson.kind,blocked);
    if(r&&(!r.team||match(instruction(s,r.team),r.kind)))return {service,team:r.team,member:r.member,kind:r.kind,method:true};
  }
  for(const kind of kinds)for(const team of teams){
    const member=practitioner(s,team,kind,blocked);
    if(member)return {service,team,member,kind};
  }
}
export function mandatePlan(s,awayTeams=[],now,needs=jobs){
  if(!automatic(s)||!s.board)return {winner:null,work:[]};
  const day=now==null?s.board.day?.since||homeDay(s,Date.now()):homeDay(s,now);
  const snapshot={...s,board:{...s.board,day:dailyBoard(s,day)}};
  const rows=standingRows(snapshot,standingOrders(snapshot),awayTeams,day);
  const winner=standingReceipt(snapshot)||rows.find(r=>r.state==='working')||
    (heldStanding(snapshot)?rows.find(r=>r.kind===snapshot.board.day.priorOrder)||rows[0]:null);
  const work=[],blocked=[...awayTeams];
  if(winner)blocked.push(winner.crew,winner.hero);
  if(!watchesOn(s))return {winner,work,blocked};
  const v=state(s),held=heldSupport(s);
  for(const house of enabledPosts(s)){
    const candidates=rows.filter(r=>needs.includes(r.kind)&&r.house===house&&!r.parked&&r.kind!==winner?.kind&&r.hero!==winner?.hero&&
      !held.some(a=>a.house===house||a.kind===r.kind)&&possible(s,r.kind,day))
      .sort((a,b)=>Number(a.kind===v.prior[house])-Number(b.kind===v.prior[house]));
    const job=candidates.map(o=>routeWorker(s,o,blocked)).find(Boolean)||atPost(s,house,blocked);
    if(!job)continue;
    const entry=describe(house,job);
    if(job.service==='school'&&v.stop)entry.detail=stops[v.stop];
    work.push(entry);
    blocked.push(job.team||assignment(s,job.member)||job.member);
  }
  return {winner,work,blocked};
}
export function runMandates(s,now){
  if(!watchesOn(s)||state(s).day>=homeDay(s,now))return {work:[],blocked:[]};
  const {work,winner}=mandatePlan(s,[],now),v=state(s),day=homeDay(s,now),op=operations(s);
  v.day=day;v.used=[];
  for(const a of work){
    const {team,member,kind,house,service,method,title,detail}=a;
    const row={team,member,kind,day,...(method?{method:true}:{})};
    const assigned=team||assignment(s,member);
    if(assigned)v.used.push(assigned);
    if(service){
      v.scenes[house]={...row,service,...(service==='school'&&v.stop?{stop:v.stop}:{})};
      if(service==='school')v.letter=true;
    }else{
      v.held[house]=row;v.prior[house]=kind;
      if(kind==='survey'){op.notes=kind;op.chart=day}
      if(kind==='flour'){op.rest=kind;op.camp=day}
    }
    logWatch(s,team,kind,'mandate',now,{house,member,title,detail:(method?'Taught method · ':'')+detail,outcome:service?'done':'ready'});
  }
  const blocked=[...new Set([winner?.crew,winner?.hero,...work.map(a=>a.team)].filter(Boolean).flatMap(c=>seats(s,c)).concat(work.map(a=>a.member)))];
  return {work,blocked};
}
// Manual alternative for a familiar landing. One installed rig at a time.
// The fitting uses the same single preparation and never multiplies yields.
export function commission(s,h){
  if(!watchesOn(s)||!enabledPosts(s).includes(h))return;
  const held=heldSupport(s);
  if(held.some(a=>a.rig||a.house===h))return;
  const o=standingRows(s).find(r=>r.house===h&&!r.parked&&['timber','repair'].includes(r.kind)&&
    mapped(s,r.kind)&&!held.some(a=>a.kind===r.kind)&&![s.board.run,s.board.away].some(t=>t?.kind===r.kind));
  if(!o)return;
  const {kind}=o,member=practitioner(s,o.hero,kind,[]);
  if(!member)return;
  const stock=kind==='repair'?'parts':'kits';
  return {...describe(h,{team:o.hero,member,kind,rig:true}),stock,enough:s.works?.[stock]>=1};
}
export function fitRig(s,h,kind,now){
  const r=commission(s,h);
  if(!r?.enough||kind!==r.kind)return false;
  s.works[r.stock]--;
  state(s).held[h]={team:r.team,member:r.member,kind,day:homeDay(s,now),rig:true};
  return true;
}
