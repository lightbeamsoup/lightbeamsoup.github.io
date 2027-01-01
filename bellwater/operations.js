// Chapters compete for the ordinary service seats. Only a role, the last
// receipt for each chapter and a handful of shared, dated limits survive.
import {readMethods} from './methods.js?v=55';
import {houses,houseIds,crews} from './guild-charters.js?v=55';
import {chapterOf,chapterFocus,chapterSquads} from './guild-command.js?v=55';
import {crewIds,crewName,seats,canWork,recorded,people,jobs,jobsText} from './company.js?v=55';
import {homeCalendar} from './clock.js';
import {room} from './settlement.js?v=38';
import {trailHelp} from './civic-trail.js?v=53';

export const duties={
  balanced:['Rotation','Rotate through current needs, favoring the chapter’s field skill.'],
  supply:['Supply','Bring one unit on a charted route if stores fall below the field limit. Otherwise help the workshop or an open request.'],
  maintenance:['Maintenance','Prepare a rest stop on a charted route without town help. Trade a cargo action for a key and 1 stamina when you lead. Then tend workshops and neighborhoods.'],
  exploration:['Exploration','Look for one optional investigation. When none is available, prepare up to +4 search points on a familiar route. Caps at 85% and waits behind tips.'],
  training:['Training','Give a pupil priority in the ordinary class. Teach practiced skills on new story returns.'],
  community:['Community','Help with an open project, a daily follow-up or a waterfront story.'],
  diplomacy:['Diplomacy','Exchange skills with neighbors, then favor visits and rounds with guests.'],
  reserve:['Reserve','Keep this squad out of chapter operations. Members can still serve and study individually. Standing orders stay active.']
};
export const roles=Object.keys(duties).filter(k=>k!=='balanced'&&k!=='reserve');
const bySkill={timber:'supply',flour:'community',ore:'supply',repair:'maintenance',survey:'exploration',rescue:'diplomacy'};
const routineRoles={stock:'supply',camp:'maintenance',chart:'exploration'};
export const extras={stock:'Shortage relief',camp:'Rest stop',chart:'Approach notes',watch:'Route patrol'};
const extraKey=key=>typeof key==='string'&&key.startsWith('op-')&&Object.hasOwn(extras,key.slice(3));
const valid=(list,k)=>typeof k==='string'&&Object.hasOwn(list,k);
const date=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(Date.parse(k));
const sources=['chapter','field','ridge','atlas','order','shift'];
export const operations=s=>s.board?.service?.operations;
export const enabledPosts=s=>houseIds(s).filter(h=>operations(s)?.posts?.[h]);
export const instruction=(s,team)=>operations(s)?.squads?.[team]||operations(s)?.posts?.[chapterOf(s,team)]||'off';
export function readOperations(raw,validKey){
  if(!raw||typeof raw!=='object')return;
  const out={posts:{},squads:{},last:{}};
  const methods=readMethods(raw.methods);
  if(methods)out.methods=methods;
  for(const h of houses){
    const post=raw.posts?.[h];
    if(post!=='reserve'&&valid(duties,post))out.posts[h]=post;
    const r=raw.last?.[h];
    if(!r||!valid(crews,r.team)||!valid(people,r.member)||!jobs.includes(r.kind)||!roles.includes(r.role)||
       !sources.includes(r.source)||!date(r.day)||!(extraKey(r.key)||validKey(r.key)))continue;
    const {team,member,kind,role,source,key,day}=r;
    out.last[h]={team,member,kind,role,source,key,day};
  }
  for(const team of Object.keys(crews)){
    const k=raw.squads?.[team];
    if(k==='reserve'||roles.includes(k))out.squads[team]=k;
  }
  for(const k of ['shift','stock','camp','chart'])if(date(raw[k]))out[k]=raw[k];
  for(const k of ['rest','notes'])if(jobs.includes(raw[k])&&out[k==='rest'?'camp':'chart'])out[k]=raw[k];
  if(Number.isInteger(raw.turn)&&raw.turn>=0)out.turn=raw.turn%4096;
  return out;
}
export function setOperation(s,subject,role){
  const post=houseIds(s).includes(subject);
  if(!s.board?.service||!post&&(!crewIds(s).includes(subject)||!enabledPosts(s).includes(chapterOf(s,subject))))return false;
  if(!roles.includes(role)&&!(post?['off','balanced']:['inherit','reserve']).includes(role))return false;
  const v=s.board.service,ops=v.operations??={posts:{},squads:{},last:{}};
  const choices=post?ops.posts:ops.squads;
  if(role==='off'||role==='inherit')delete choices[subject];
  else choices[subject]=role;
  return true;
}
const known=(s,h,k)=>people[h].kind===k||recorded(s.company.fields[h]).includes(k);
const mapped=(s,k)=>s.landing&&[1,2,3,4].some(n=>s.board.best?.[n+'-'+k]>=4);
export const homeDay=(s,now)=>homeCalendar(s.almanac?.zone,now).day;
const fresh=(ops,key,day)=>!ops[key]||ops[key]<day;
export const restFor=(s,k)=>operations(s)?.rest===k&&!trailHelp(s,k);
export const chartFor=(s,k)=>operations(s)?.notes===k;
const bench={timber:'line',flour:'shield',ore:'line',repair:'lamp',survey:'lamp',rescue:'shield'};
// No automatic crafting, extra search rolls or field practice. The same
// shortage ceiling is used by the Wisp boat and all chapters together.
function preparations(s,day,free){
  const list=[],op=operations(s),held=Object.values(s.board.service.mandates?.held||{});
  for(const k of jobs){
    if(!mapped(s,k))continue;
    const candidates=free.filter(h=>known(s,h,k)).map(member=>({member,kind:k,weight:0}));
    if(!candidates.length)continue;
    const add=(id,title,detail)=>list.push({id,type:'op',key:'op-'+id,title,detail,candidates});
    if(['timber','flour','ore'].includes(k)&&(k!=='ore'||s.hauled)&&room(s,k)&&fresh(op,'stock',day))
      add('stock','Restock '+k,'+1 '+k+' for a shortage. One delivery per home day across the guild.');
    // Held route preparations cannot be replaced by a routine stop.
    if(held.some(r=>r.kind===k))continue;
    if((!op.rest||trailHelp(s,op.rest)&&!held.some(r=>r.kind===op.rest))&&fresh(op,'camp',day)&&!trailHelp(s,k))
      add('camp','Shelter · '+jobsText[k],'Next time you lead here, take a free camp option. One stop held across the guild.');
    if(!op.notes&&fresh(op,'chart',day))
      add('chart','Map · '+jobsText[k],'Up to +4 search points on one Wisp send below 85%. A tip or second clue takes priority.');
  }
  return list;
}
function purpose(t){
  switch(t.type){
    case 'op':return routineRoles[t.id];
    case 'discovery':return 'exploration';
    case 'neighbor':return 'diplomacy';
    case 'school':return 'training';
    case 'workshop':return 'supply';
    case 'ward':return 'maintenance';
    case 'round':return t.job.guest?'diplomacy':t.job.tradition==='compass'?'exploration':t.job.tradition==='anvil'?'maintenance':'community';
    default:return 'community';
  }
}
const fits=(role,t)=>role==='balanced'||purpose(t)===role||
  role==='maintenance'&&t.type==='workshop'||role==='supply'&&['daily','weekly','step'].includes(t.type)||
  role==='community'&&t.type==='ward';
function groups(s,house,away){
  const last=operations(s).last?.[house]?.team;
  return chapterSquads(s,house).filter(team=>canWork(s,team)&&instruction(s,team)!=='reserve'&&
    !seats(s,team).some(h=>away.includes(h))).sort((a,b)=>Number(a===last)-Number(b===last));
}
// Construct an immutable candidate set once for all pin comparisons.
// An assignment uses the named squad and one qualified lead from it.
export function operationPlanner(s,list,away,source,now){
  const posts=enabledPosts(s);
  if(!posts.length)return;
  const ops=operations(s),day=homeDay(s,now),shift=source==='shift';
  const start=(ops.turn||0)%posts.length;
  const order=posts.slice(start).concat(posts.slice(0,start));
  const free=order.flatMap(h=>groups(s,h,away)).flatMap(c=>seats(s,c));
  const tasks=[...list,...preparations(s,day,free)];
  const choices=[];
  for(const house of order){
    const focus=chapterFocus(s,house);
    for(const team of groups(s,house,away)){
      const group=seats(s,team),role=instruction(s,team);
      for(const [i,t] of tasks.entries()){
        if(t.type==='op'&&t.id!=='stock'&&s.board.service.mandates?.held?.[house])continue;
        if(!fits(role,t)||shift&&(t.type!=='op'||t.id==='stock'))continue;
        for(const c of t.candidates){
          if(!group.includes(c.member))continue;
          const job=purpose(t),k=c.kind;
          const tool=s.board.tool===bench[k]||s.board.patterns.includes(bench[k]);
          const match=role===job,priority=t.type==='step'||t.type==='daily';
          const score=Number(t.id==='stock'&&t.type==='op'&&match)*1500+Number(priority)*1000+Number(match)*140+Number(t.type!=='round')*80+
            Number(t.type==='discovery')*20+Number(k===focus)*14+
            Number(people[c.member].kind===k)*6+Number(recorded(s.company.fields[c.member]).includes(k))*5+
            Number(ops.last[house]?.team!==team)*36+Number(tool)*3+Number(c.member===group[0])*2-i/100;
          choices.push({...t,...c,team,house,score,group,specific:role!=='balanced',operation:job,title:crewName(team)+' · '+t.title});
        }
      }
    }
  }
  choices.sort((a,b)=>b.score-a.score);
  return {order,choices,shift};
}
// Let each chapter claim one seat. Do not reserve any slot when there
// is no suitable work. Service can still fill it from the rest of town.
export function reserveOperations(plan,roomFor,assign,claimed){
  if(!plan)return;
  // A generalist can take a different task. Give specific offers first
  // refusal, rotating which chapter breaks ties after a successful return.
  const priority=h=>plan.choices.some(t=>t.house===h&&t.specific);
  const order=[...plan.order].sort((a,b)=>Number(priority(b))-Number(priority(a)));
  for(const house of order){
    if(claimed.has(house))continue;
    const candidate=plan.choices.find(t=>t.house===house&&roomFor(t));
    if(candidate)assign(candidate);
  }
}
export function finishOperation(s,t,source,now){
  const ops=operations(s),day=homeDay(s,now);
  if(t.type==='op'&&t.id!=='watch'){
    if(!fresh(ops,t.id,day))return false;
    if(t.id==='stock'){
      if(!room(s,t.kind))return false;
      s[t.kind]++;
    }else if(t.id==='camp')ops.rest=t.kind;
    else if(t.id==='chart')ops.notes=t.kind;
    else return false;
    ops[t.id]=day;
  }
  const {team,member,kind,key,operation:role}=t;
  if(key==='op-watch'&&ops.last[t.house]&&ops.last[t.house].key!==key)return true;
  (ops.last??={})[t.house]={team,member,kind,role,key,day,source};
  return true;
}
export function advanceWatch(s,now){
  const ops=operations(s),day=homeDay(s,now);
  if(!ops||!fresh(ops,'shift',day)||!enabledPosts(s).length)return;
  ops.shift=day;
  return true;
}
export function onPatrol(s,house,away,used){
  const team=groups(s,house,away).find(c=>seats(s,c).every(h=>!used.has(h)));
  if(!team)return;
  const k=chapterFocus(s,house),group=seats(s,team),member=group.find(h=>known(s,h,k))||group[0];
  const kind=known(s,member,k)?k:people[member].kind,role=instruction(s,team);
  return {key:'op-watch',operation:role==='balanced'?bySkill[kind]:role,kind,house,team,member};
}
