import {readMandates,runMandates} from './mandates.js?v=55';
import {logWatch,readWatchLog} from './watch-log.js?v=55';
import {operationPlanner,reserveOperations,readOperations,finishOperation,operations,advanceWatch,onPatrol,extras,enabledPosts} from './operations.js?v=55';
import {marked,roundOffers,takeRound,isRound,roundTitle,readRounds,finishCall} from './rounds.js?v=55';
import {isTradition} from './traditions.js?v=55';
import {civicSteps,dailyKind} from './civic-week.js?v=55';
import {provisionName,provisionOffer,useProvision} from './fabrication.js?v=55';
// One town-wide plan. No timers, per-person queues or extra worker requests.
import {currentAge} from './campaign-age.js?v=55';
import {people,person,assignment,busy,register,founders,recorded,jobsText,jobs} from './company.js?v=55';
import {projects} from './projects.js?v=34';
import {weeklyOffers,grantWeekly,weeklyKind} from './service-week.js?v=55';
import {dailyJob,savedDailyJob} from './service-daily.js?v=55';
import {readStories,potentialStories,earnStory,storyPreference,servicePriorities,stories} from './service-stories.js?v=55';
import {readDiscoveries,potentialFinds,markDiscovery,discoveries} from './service-discoveries.js?v=55';
import {devices,hasParts} from './research.js?v=55';
import {teachRecruits} from './mentoring.js?v=55';

export const policies={
  balanced:['Balanced','Help with current requests and share the remaining work across town.'],
  town:['Bellwater first','Favor neighborhood care, workshop parts and local stories.'],
  neighbor:['Good neighbors','Offer help across the valley before other work.'],
  discovery:['Discovery','Look for trails to investigate. One lead stays open at a time.'],
  school:['Apprenticeship','Teach a known skill after a new story milestone. Ordinary field lessons continue.']
};
export const duties={op:'Chapter operation',round:'Guild rounds',step:'Weekly contribution',weekly:'Weekly help',daily:'Daily follow-up',ward:'Neighborhood care',
  workshop:'Workshop salvage',local:'Around Bellwater',neighbor:'Neighbor exchanges',discovery:'Scouting',school:'Teaching'};
const groups={
  town:['ward','workshop','local','weekly'],neighbor:['neighbor'],discovery:['discovery'],school:['school']
};
const posts={
  timber:['Bracing the quay','Inspecting sleepers','Fitting freight ramps'],
  flour:['Baking for the ferry','Running the night oven','Packing lunches for through trains'],
  ore:['Sorting iron at the mill','Recovering axle pins','Checking the exchange scales'],
  repair:['Mending the footbridge','Testing brake shoes','Tuning the shared signal'],
  survey:['Sounding the shallows','Walking the railway','Joining the valley charts'],
  rescue:['Keeping the ferry watch','Checking mountain shelters','Coordinating relief boats']
};
export const care={
  mill:{title:'Mill Row · A covered kitchen',kinds:['timber','flour','rescue'],
    line:'A covered bread oven gives the night crew and the mill families a shared table.'},
  bank:{title:'Foundry Bank · A wash station',kinds:['repair','ore','survey'],
    line:'A hand pump lets the late shift wash off the foundry dust before going home.'}
};
const workshops={
  timber:{title:'Seasoned offcuts',kinds:['timber','survey'],line:'Save 1 timber on one field invention.'},
  ore:{title:'A reclaimed spindle',kinds:['ore','repair'],line:'Save 1 ore on one field invention.'}
};
const known=h=>typeof h==='string'&&Object.hasOwn(people,h);
const recruit=h=>known(h)&&!founders.includes(h);
const token=(type,id)=>type+'-'+id;
const order=['weekly','discovery','local','neighbor','ward','workshop','school'];
function validToken(key){
  if(typeof key!=='string'||key.length>48||!/^([a-z]+)-([a-z]+)$/.test(key))return false;
  const [type,id]=key.split('-');
  switch(type){
    case 'weekly':return projects.some(p=>p.id===id);
    case 'local':case 'neighbor':return stories.some(t=>t.id===id&&t.type===type);
    case 'discovery':return discoveries.some(d=>d.id===id);
    case 'ward':return Object.hasOwn(care,id);
    case 'workshop':return Object.hasOwn(workshops,id);
    case 'school':return recruit(id);
    case 'round':return isRound(id);
    case 'step':return jobs.includes(id);
    case 'daily':return jobs.some(k=>savedDailyJob(k,id));
    default:return false;
  }
}
// Contributions are automatic. Only longer-lived initiatives can be pinned.
const automatic=key=>key.startsWith('step-')||key.startsWith('daily-');
export function retirePin(s){
  const b=s.board,v=b?.service;
  if(!v?.pin)return false;
  const [type,id]=v.pin.split('-');
  const w=b.week;
  if(type==='weekly'&&(w?.id!==id||w.closed||w.help||w.done.length===3)||
     type==='school'&&practiced(s,id).length===jobs.length||
     type==='workshop'&&!Object.entries(devices).some(([key,a])=>a.stock===id&&!b.tools.includes(key))){
    delete v.pin;return true;
  }
  return false;
}
export function readService(raw){
  const out={policy:typeof raw?.policy==='string'&&Object.hasOwn(policies,raw.policy)?raw.policy:'balanced',
    turn:Number.isInteger(raw?.turn)&&raw.turn>=0?raw.turn%order.length:0,
    stories:readStories(raw?.stories),finds:readDiscoveries(raw?.finds),ward:{},workshop:{}};
  const mandates=readMandates(raw?.mandates);
  if(mandates)out.mandates=mandates;
  const days=readWatchLog(raw?.watchLog);
  if(days)out.watchLog=days;
  const ops=readOperations(raw?.operations,validToken);
  if(ops)out.operations=ops;
  const rounds=readRounds(raw?.rounds);
  if(rounds)out.rounds=rounds;
  if(isTradition(raw?.banner))out.banner=raw.banner;
  if(raw?.recap===true)out.recap=true;
  if(validToken(raw?.pin)&&!automatic(raw.pin))out.pin=raw.pin;
  for(const [key,items] of Object.entries({ward:care,workshop:workshops})){
    for(const [id,item] of Object.entries(items)){
      const r=raw?.[key]?.[id];
      if(!known(r?.member)||!item.kinds.includes(r.kind))continue;
      const entry=out[key][id]={member:r.member,kind:r.kind};
      if(key==='workshop'&&typeof r.spent==='string'&&Object.hasOwn(devices,r.spent)&&devices[r.spent].stock===id)entry.spent=r.spent;
    }
  }
  if(Array.isArray(raw?.last))out.last=raw.last.slice(0,3).filter(r=>validToken(r?.key)&&known(r.member)&&jobs.includes(r.kind))
    .map(({key,member,kind})=>({key,member,kind}));
  return out;
}
export const policy=s=>s.board?.service?.policy||'balanced';
export const slipFor=(s,k)=>dailyJob(s,k,s.board?.day?.slips?.[k])||dailyJob(s,k);
export function postSlips(s){
  const day=s.board.day;
  if(!day||currentAge(s)<2&&!s.wheel)return false;
  let changed=false;
  for(const k of day.offers){
    if(savedDailyJob(k,day.slips?.[k])||day.done.includes(k))continue;
    const job=dailyJob(s,k);
    if(job){(day.slips??={})[k]=job.id;changed=true}
  }
  return changed;
}
export function restoreContributions(b,d,w){
  if(b.day){
    if(d.callSent===true)b.day.callSent=true;
    for(const k of b.day.offers){
      const key=d.slips?.[k];
      if(savedDailyJob(k,key))(b.day.slips??={})[k]=key;
    }
    const r=d.companion,job=savedDailyJob(r?.job,b.day.slips?.[r?.job]);
    if(job?.support&&b.day.done.includes(job.kind)&&known(r.member))b.day.companion={member:r.member,job:r.job};
    const p=d.provision;
    if(known(p?.member)&&jobs.includes(p.route)&&b.day.done.includes(p.job)&&b.day.done.length>1)
      b.day.provision={member:p.member,job:p.job,route:p.route};
  }
  const c=w?.companion;
  if(b.week&&recruit(c?.member)&&b.week.done.length>=2&&b.week.done.includes(c.kind))
    b.week.companion={member:c.member,kind:c.kind};
}
export function supplyReceipt(s){
  const r=s.board?.day?.provision,job=r&&slipFor(s,r.job);
  return job?person(r.member)+' covered “'+job.title+'” with 1 '+provisionName(r.route)+' from the '+jobsText[r.route]+' crew.':'';
}
export function dailyNote(s){
  const r=s.board?.day?.companion,job=r&&slipFor(s,r.job);
  const line=job?person(r.member)+' · '+jobsText[job.support]+' · '+job.task+'. '+job.result:'';
  return [line,supplyReceipt(s)].filter(Boolean).join(' ');
}
export function weekNote(s){
  const w=s.board?.week,c=w?.companion;
  return c?person(c.member)+' handled '+jobsText[c.kind]+' at home. This fills one project step only.':'';
}
export function serviceTitle(key){
  const [type,id]=key.split('-');
  if(type==='op')return extras[id];
  if(type==='round')return roundTitle(id);
  if(type==='school')return known(id)?'Practice with '+person(id):duties.school;
  if(type==='step')return 'Complete '+jobsText[id];
  if(type==='daily')return jobs.map(k=>savedDailyJob(k,id)).find(Boolean)?.task||duties.daily;
  const list=type==='weekly'?projects:type==='discovery'?discoveries:stories;
  const item=type==='ward'?care[id]:type==='workshop'?workshops[id]:list.find(x=>x.id===id);
  return item?.name||item?.title||duties[type];
}
const practiced=(s,h)=>recorded(s.company.fields[h]);
const trained=(s,h,k)=>practiced(s,h).includes(k);
const eligible=(s,h,k)=>people[h].kind===k||trained(s,h,k);
const home=(s,away)=>register(s).filter(h=>!busy(s,h)&&!away.includes(h));
export function stepOptions(s,away=[]){
  const {week:w,run,away:sent}=s.board,p=projects.find(p=>p.id===w?.id),era=currentAge(s);
  if(!p||era<2||w.closed||w.companion||w.done.length<(era>=3?1:2))return [];
  const working=[run,sent].filter(Boolean).map(t=>weeklyKind(s,t.kind));
  return civicSteps(s,p).filter(t=>!w.done.includes(t.kind)&&!working.includes(t.kind))
    .map(t=>({...t,member:home(s,away).find(h=>recruit(h)&&trained(s,h,t.kind))})).filter(t=>t.member);
}
function proposals(s,away,source,now){
  const b=s.board,v=b.service,free=home(s,away),tasks=[];
  const prefs=storyPreference(s),preferred=Object.values(servicePriorities(s));
  function add(type,id,job,detail,restrict=()=>true){
    const qualified=[];
    for(const h of free)for(const kind of job.kinds){
      if(!eligible(s,h,kind)||!restrict(h,kind))continue;
      const weight=8*Number(recruit(h))+4*Number(!assignment(s,h))+2*Number(trained(s,h,kind))+
        Number(people[h].kind===kind)+2*Number(prefs.includes(kind))+
        (type==='round'&&!marked(s,job,kind)?4:0)-
        (type==='round'&&v.rounds?.log.slice(0,2).some(e=>e.member===h)?6:0);
      qualified.push({member:h,kind,weight});
    }
    if(qualified.length)tasks.push({type,key:token(type,id),id,title:job.title,detail,job,
      candidates:qualified.sort((a,b)=>b.weight-a.weight)});
  }
  if(!register(s).some(recruit))return [];
  // A chapter, a successful outing or a settled Atlas site can have one
  // practiced recruit complete a separate project step. An order cannot.
  if(source!=='order')for(const t of stepOptions(s,away)){
    add('step',t.kind,{...t,kinds:[t.kind]},'Fill one weekly step. No XP, stock or other credit.',
      (h,k)=>recruit(h)&&trained(s,h,k));
  }
  if(currentAge(s)>=2&&!b.day?.companion)for(const k of b.day?.done||[]){
    const slip=savedDailyJob(k,b.day.slips?.[k]);
    if(slip?.support)add('daily',slip.id,{...slip,title:slip.task,kinds:[slip.support]},slip.result);
  }
  for(const q of weeklyOffers(s))add('weekly',q.id,q,q.line);
  for(const type of ['local','neighbor'])for(const t of potentialStories(s,type))
    add(type,t.id,t,type==='local'?'A new story for the waterfront.':'Exchange skills and receive a visit in return.');
  for(const t of potentialFinds(s))add('discovery',t.id,t,'Mark an optional trail in the Atlas. You decide who goes.');
  for(const [id,d] of Object.entries(care)){
    if(v.ward[id]||!(id==='mill'?s.wheel:s.taught))continue;
    add('ward',id,d,d.line);
  }
  for(const [id,d] of Object.entries(workshops)){
    if(!s.landing||v.workshop[id]||!Object.entries(devices).some(([key,a])=>a.stock===id&&
       !b.tools.includes(key)&&s.research?.known?.includes(a.study)&&hasParts(s,key)))continue;
    add('workshop',id,d,d.line+' Neighbor help stays separate.');
  }
  // Chapter service uses only knowledge earned before this class. Ordinary
  // Wisp and standing order lessons keep their separate per-return cap.
  if(source==='chapter'||source==='plan'){
    const pupils=free.filter(recruit).sort((a,b)=>practiced(s,a).length-practiced(s,b).length);
    for(const pupil of pupils){
      const kinds=jobs.filter(k=>!trained(s,pupil,k)).sort((a,b)=>Number(b===people[pupil].kind)-Number(a===people[pupil].kind));
      add('school',pupil,{title:'Teach '+person(pupil),kinds},'One home lesson on a new story return. No field XP.',
        (h,k)=>h!==pupil&&trained(s,h,k));
    }
  }
  for(const q of roundOffers(s,now))add('round',q.id,q,q.line);
  // Keep the next duty in rotation. A featured story can move a later
  // duty up one place without starving other kinds of work.
  const rank=t=>{
    if(t.type==='round')return 8;
    if(t.type==='step')return -12;
    if(t.type==='daily')return -10;
    const i=order.indexOf(t.type),rotation=(i-v.turn+order.length)%order.length;
    return (v.policy!=='balanced'&&groups[v.policy].includes(t.type)?-6:0)+
      (rotation-(rotation>1&&preferred.includes(t.type)?1.5:0))/order.length;
  };
  return tasks.sort((a,b)=>rank(a)-rank(b));
}
// At most one lead, story, weekly intervention, etc. per service. Reserve
// a different person for each, while leaving every actual crew untouched.
function allocate(list,capacity,pin,plan){
  const active=[],options=[],used=new Set(),types=new Set(),claimed=new Set();
  const typeKey=t=>t.type==='op'?t.key:t.type==='step'?'weekly':t.type;
  function roomFor(t){
    return active.length<capacity&&!types.has(typeKey(t))&&!used.has(t.member)&&
      !(t.type==='school'&&used.has(t.id))&&!t.group?.some(h=>used.has(h));
  }
  function assign(row){
    active.push(row);
    types.add(typeKey(row));
    for(const h of row.group||[row.member])used.add(h);
    if(row.type==='school')used.add(row.id);
    if(row.house)claimed.add(row.house);
  }
  const sorted=pin?[...list.filter(t=>t.key===pin),...list.filter(t=>t.key!==pin)]:list;
  // A pin is an explicit promise. It wins even over an independent order.
  function ordinary(t){
    const worker=t.candidates.find(c=>roomFor({...t,...c}));
    if(worker)assign({...t,...worker});
  }
  for(const t of sorted){
    if(!automatic(t.key)&&!options.some(x=>x.key===t.key))options.push({...t,...t.candidates[0]});
    if(t.key===pin)ordinary(t);
  }
  reserveOperations(plan,roomFor,assign,claimed);
  for(const t of sorted)if(active.length<capacity)ordinary(t);
  return {active,options};
}
// Build candidates once per return type. Comparing every possible pin can
// then use the same assignment rules as serve(), without editing the town.
export function servicePlanner(s,away=[],source='plan',now){
  const pin=s.board?.service?.pin,capacity=Math.min(3,currentAge(s));
  const list=s.board?.service&&s.company?.enlisted?.length?proposals(s,away,source,now):[];
  const plan=operations(s)&&s.company?.enlisted?.length?operationPlanner(s,list,away,source,now):null;
  return (key=pin)=>allocate(list,capacity,key,plan);
}
export function servicePlan(s,away=[],source='plan',now){
  return servicePlanner(s,away,source,now)();
}
export function occupation(s,h,plan){
  if(busy(s,h))return 'Away on field duty. The guild covers the post.';
  const current=(plan||servicePlan(s)).active.find(x=>x.member===h||x.group?.includes(h)||x.type==='school'&&x.id===h);
  if(current?.group&&current.member!==h&&!(current.type==='school'&&current.id===h))return 'Next up · Assist '+person(current.member)+' · '+current.title;
  if(current?.type==='school')return 'New story only · '+(current.id===h?
    'Study '+jobsText[current.kind]+' with '+person(current.member):'Teach '+jobsText[current.kind]+' to '+person(current.id))+'.';
  return current?'Next up · '+jobsText[current.kind]+' · '+current.title:
    'Home post · '+posts[people[h].kind][Math.min(3,currentAge(s))-1]+' · On call.';
}
export function setPolicy(s,id){
  const v=s.board?.service;
  if(!v||typeof id!=='string'||!Object.hasOwn(policies,id)||id===v.policy)return false;
  v.policy=id;return true;
}
export function pinService(s,key){
  const v=s.board?.service;
  if(!v||!validToken(key)||automatic(key))return false;
  if(key===v.pin)delete v.pin;
  else if(servicePlan(s).options.some(t=>t.key===key))v.pin=key;
  else return false;
  return true;
}
function apply(s,t,invite){
  const b=s.board,v=b.service,{type,job,id,member,kind}=t;
  if(type==='op')return true;
  if(type==='round')return takeRound(s,t,invite);
  if(type==='discovery')return markDiscovery(s,id,member,kind);
  if(type==='local'||type==='neighbor')return earnStory(s,id,member,kind);
  if(type==='weekly')return grantWeekly(s,job,member,kind);
  if(type==='step'){
    b.week.done.push(kind);
    b.week.companion={member,kind};
  }
  if(type==='daily')b.day.companion={member,job:job.kind};
  if(type==='ward'||type==='workshop')v[type][id]={member,kind};
  if(type==='school')teachRecruits(s,[[id,member,kind]]);
  return true;
}
// Only the crew's first posted request can sponsor a second one. Reserve
// helpers for normal guild work first and leave trips in progress alone.
// A supplied request has no field, search, weekly or lunch credit.
function secondRequest(s,route,occupied,now){
  const {day,run,away}=s.board;
  if(!day||day.provision||day.done.length!==1||!day.done.includes(dailyKind(s,route))||
     !provisionOffer(s,route,now)?.ready)return '';
  const held=[run,away].filter(Boolean).map(t=>dailyKind(s,t.kind));
  // Experienced founders can back a small guild. Prefer a trained recruit
  // whenever both have the skill, especially as the roster grows.
  const free=home(s,occupied).sort((a,b)=>Number(recruit(b))-Number(recruit(a)));
  for(const job of day.offers){
    if(day.done.includes(job)||held.includes(job))continue;
    const member=free.find(h=>trained(s,h,job)),slip=slipFor(s,job);
    if(!member||!slip)continue;
    const cost=useProvision(s,route,now);
    if(!cost)return '';
    day.done.push(job);
    day.provision={member,job,route};
    return 'Daily ✓ '+person(member)+' · '+slip.title+' · '+cost;
  }
  return 'Crew supplies held · No free helper for another open request';
}
export function serve(s,source,away=[],kind=null,now,supportKind=null){
  const v=s.board?.service;
  if(!v||!s.company?.enlisted?.length)return '';
  retirePin(s);
  const {active}=servicePlan(s,away,source,now);
  const answer=kind?finishCall(s,kind):'';
  const receipts=[],lines=answer?[answer]:[],occupied=new Set(away);
  let count=0;
  for(const t of active){
    if(!apply(s,t,!answer))continue;
    const {key,member,kind,type}=t;
    for(const h of t.group||[member])occupied.add(h);
    if(type==='school')occupied.add(t.id);
    if(t.operation){
      if(!finishOperation(s,t,source,now))continue;
      count++;
    }
    const posted=t.team||assignment(s,member);
    if(posted)logWatch(s,posted,kind,'service',now,{house:t.house,member,
      title:(t.team?'':'Individual · ')+serviceTitle(t.key),
      recipient:type==='school'?t.id:undefined,detail:type==='op'&&t.id==='stock'?'+1 '+kind+' for a shortage.':t.detail,
      outcome:type==='discovery'?'decision':type==='op'&&t.id!=='stock'?'ready':'done'});
    if(type!=='op')receipts.push({key,member,kind});
    lines.push(person(member)+' · '+(type==='step'?'Weekly ✓ ':type==='discovery'?'Atlas · ':'')+t.title);
    if(key===v.pin)delete v.pin;
    if(order.includes(type))v.turn=(order.indexOf(type)+1)%order.length;
  }
  if(count)v.operations.turn=((v.operations.turn||0)+1)%4096;
  if(receipts.length||count)v.last=receipts;
  if(supportKind&&away.length>=2&&(source==='field'||source==='order')){
    const extra=secondRequest(s,supportKind,[...occupied],now);
    if(extra)lines.unshift(extra);
  }
  retirePin(s);
  return lines.length?' Guild service · '+lines.join(' / ')+'.':'';
}

// An elapsed shift can prepare route support or leave a watch entry. It
// cannot touch a request, train anyone, pay cargo, mark sites or spend a pin.
export function operationShift(s,now){
  if(!s.company?.enlisted?.length||!advanceWatch(s,now))return false;
  const {work,blocked}=runMandates(s,now);
  const done=new Set(work.map(r=>r.house));
  const plan=operationPlanner(s,[],blocked,'shift',now);
  plan.choices=plan.choices.filter(t=>!done.has(t.house));
  const {active}=allocate([],Math.min(3,currentAge(s)),null,plan);
  const used=new Set(active.flatMap(t=>t.group));
  for(const house of enabledPosts(s)){
    if(done.has(house))continue;
    const t=active.find(t=>t.house===house)||onPatrol(s,house,blocked,used);
    if(t&&finishOperation(s,t,'shift',now)){
      logWatch(s,t.team,t.kind,'watch',now,{house,member:t.member,title:serviceTitle(t.key),
        detail:t.detail,outcome:t.key==='op-watch'?'routine':'ready'});
    }
  }
  return true;
}
