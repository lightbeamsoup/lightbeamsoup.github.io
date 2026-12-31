import {standingOrders,standingQueue,standingLimit,standingReceipt,heldStanding,restoreStanding,writeStanding} from './standing.js?v=52';
import {operations,restFor,chartFor} from './operations.js?v=52';
import {reliefCrew} from './guild-command.js?v=52';
import {staffing,refreshSquads} from './squad-management.js?v=52';
import {trailTeacher,teachingLight,legacyXP,practices} from './mastery.js?v=51';
import {judge,standingLessons,decisionBonus,readDecision,captainNote} from './crew-orders.js?v=52';
import {provisionName,provisionOffer} from './fabrication.js?v=47';
import {savedDailyJob} from './service-daily.js?v=42';
import {trailPlan,veteranMoves} from './trail-orders.js?v=50';
import {civicRule,civicSteps,nextRenewal,renew,restoreCivic,dailyKind,bookExchange} from './civic-week.js?v=51';
import {trailHelp} from './civic-trail.js?v=52';
import {matchesCall} from './rounds.js?v=51';
import {serve,servicePlanner,retirePin,postSlips,readService,restoreContributions,slipFor} from './service.js?v=52';
import {localSource} from './search-help.js?v=51';
import {searchOdds,searchInsights,readFactors} from './field-summary.js';
import {readGoalPins,readActivityLeaders} from './goal-pins.js?v=51';
import {trainField,packTraining,readTraining} from './field-training.js?v=52';
import {teachRecruits,lessonNames} from './mentoring.js?v=52';
import {work,tools,kinds,sites,site,ageOf,trailAge,discover,prizeAt,clueResult,atlasResult} from './field-sites.js?v=51';
export {work,tools,site,ageOf,reward,clueOutlook,atlasOutlook} from './field-sites.js?v=51';
import {crewOptions,crewName,isCrew,seats,canWork,onStory,crewPlan,heroPlan,people,jobsText,skillFor,firstOuting} from './company.js?v=51';
import {exploreCredit} from './atlas.js?v=28';
import {boroughTool,onMilestone} from './borough.js?v=51';
import {deposit,lunchCost,mealPrice} from './settlement.js?v=38';
import {familyLesson} from './family.js?v=25';
import {forecast} from './weather.js';
// All town, guild and outing work goes through credit(). The board never
// simulates a roster in the background or queues a job for each missed day.
import {homeCalendar} from './clock.js';
import {outfit,standards} from './equipment.js';
import {regionalWork,roster,members} from './guild.js?v=50';
import {projects} from './projects.js?v=34';
import {restoreWeeklyHelp,weeklyKind,weeklyHelp} from './service-week.js?v=51';
import {createRun,act,validRun,summary,trailInsights} from './wisp.js?v=52';

const specialties={mara:['survey','flour'],orin:['rescue','timber'],tess:['repair','ore'],pip:['survey','rescue'],patrol:[]};
export const nameOf=h=>isCrew(h)?crewName(h):members[h]?.name||'River patrol';
export const leaders=s=>Object.keys(specialties).filter(h=>canWork(s,h)).concat(crewOptions(s).map(c=>c.id));
const entries={
  timber:['Shore up the boat shed','Bring dry poles for the roof before the nets go back in.','Sleepers for the spur','The track crew needs oak where the rails cross the marsh.'],
  flour:['Bread for the ferry','The baker can spare an oven for the families waiting on the bank.','A meal for third shift','Send hot loaves to the crew who keep the station warm.'],
  ore:['Pins for the mill','Salvage metal to stop the wheel knocking the old nails loose.','A cracked coupler','Find iron for the spare car at the end of the line.'],
  rescue:['Stranded at the ford','Bring the last basket weavers through the shallows.','Lost above the snow line','Follow a porter’s tracks before the wind fills them in.'],
  survey:['A mark on the bank','Nia wants to know where the water ends and the old road begins.','Beyond the viaduct','Chart a way around the cut for passengers traveling on foot.'],
  repair:['The broken footbridge','Tess has a plan to brace the span with salvaged hinges.','A signal goes dark','The night crew are working by hand flag. Reconnect their lamp.']
};
export function request(s,k){
  const slip=slipFor(s,k);
  if(slip)return [slip.title,slip.line];
  const n=2*(ageOf(s)-1);
  return entries[k].slice(n,n+2);
}
export const activeProject=b=>projects.find(p=>p.id===b.week?.id);
export const institutions=b=>projects.flatMap(p=>p.choices.filter(c=>b.built[p.id]===c.id));
export const improved=(b,k)=>institutions(b).some(c=>c.bonus===k);
const int=(n,cap=99999)=>Number.isInteger(n)?Math.max(0,Math.min(n,cap)):0;
const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)?d:'';
const list=(a,allow)=>Array.isArray(a)?[...new Set(a.filter(k=>allow.includes(k)))]:[];
const delta=n=>Number.isInteger(n)?Math.max(-99999,Math.min(99999,n)):0;
const tally=t=>({hours:int(t?.hours),flour:delta(t?.flour),timber:delta(t?.timber),ore:delta(t?.ore)});

// Version only the replay contract. Never persist generated maps, art or prose.
function packRun({seed,kind,kit,orders,hero,follow}){
  return {version:1,seed,kind,kit,orders,hero,follow};
}
export function packBoard(b){
  return {...b,run:packRun(b.run)};
}
function resume(r,finished=false){
  if(!r||r.version!==1||!kinds.includes(r.kind)||!r.kit||!Number.isInteger(r.seed)||
    !Array.isArray(r.orders)||r.orders.length>21)return null;
  const run=createRun(r.seed,r.kind,r.kit,true);
  if(!validRun(run))return null;
  for(const id of r.orders)if(typeof id!=='string'||!act(run,id))return null;
  return run.done===finished?run:null;
}
const validLeader=h=>isCrew(h)||Object.hasOwn(specialties,h);
const names=Object.keys(people);
const party=(s,h)=>isCrew(h)?seats(s,h):h==='patrol'?[]:[h];
function readParty(r){
  if(!r||!validLeader(r.hero)||!kinds.includes(r.kind))return null;
  return {hero:r.hero,kind:r.kind,members:list(r.members,names).slice(0,4)};
}
function readOrder(a){
  if(!a||!validLeader(a.hero)||!kinds.includes(a.kind)||!int(a.roll,100)||!int(a.odds,100))return null;
  const order={hero:a.hero,kind:a.kind,roll:int(a.roll,100),odds:int(a.odds,100),follow:!!a.follow};
  if(order.follow&&int(a.retry,100))order.retry=int(a.retry,100);
  const decision=isCrew(a.hero)&&readDecision(a.decision,a.kind,order.follow);
  if(decision)order.decision=decision;
  if(decision&&!order.follow&&a.supply===true)order.supply=true;
  const factors=readFactors(a.factors);
  if(factors)order.factors=factors;
  return order;
}
function readReview(raw){
  const team=readParty(raw);
  if(!team||!['flour','timber','ore'].includes(raw.stock))return null;
  const task=raw.version===1?resume(raw,true):readOrder(raw);
  if(!task)return null;
  const visit=raw.version===1?packRun({...task,hero:team.hero,follow:!!raw.follow}):task;
  const outcome=['tool','pattern','lunch','packed','second','duplicate'].includes(raw.outcome)?raw.outcome:null;
  const missed=visit.follow&&visit.roll>visit.odds&&!(visit.retry<=visit.odds);
  const training=missed?null:packTraining(readTraining(raw.training,team));
  const p=raw.support;
  if(!visit.follow&&isCrew(team.hero)&&names.includes(p?.member)&&kinds.includes(p.job)&&savedDailyJob(p.job,p.slip))
    visit.support={member:p.member,job:p.job,slip:p.slip};
  if(missed&&visit.decision?.action==='mark'&&raw.marked===true)visit.marked=true;
  return {...visit,...team,training,stock:raw.stock,stored:int(raw.stored,3),outcome,
    site:Number.isInteger(raw.site)&&sites[raw.site]?raw.site:null};
}
const note=(b,line)=>{b.log=[line,...b.log].slice(0,5)};
// Assemble the original receipt before revisiting any open seats.
export function reviewStaffing(s){
  const changed=refreshSquads(s);
  if(changed.length&&s.board)note(s.board,'Guild roster · '+changed.map(c=>
    crewName(c)+' · '+seats(s,c).map(h=>people[h].name).join(', ')).join(' / '));
  return changed;
}
export function readBoard(x={}){
  x=x||{};
  const b={day:null,week:null,built:{},xp:{},tools:list(x.tools,Object.keys(tools)),patterns:list(x.patterns,Object.keys(tools)),tool:null,
    lead:Number.isInteger(x.lead)&&sites[x.lead]?x.lead:null,away:null,run:null,
    seq:int(x.seq,0xffffffff),favor:!!x.favor,read:date(x.read),quiet:!!x.quiet,net:tally(x.net),last:tally(x.last),
    log:Array.isArray(x.log)?x.log.filter(v=>typeof v==='string').slice(0,5).map(v=>v.slice(0,300)):[]};
  b.service=readService(x.service);
  b.goals=readGoalPins(x.goals);
  b.activityPins=readGoalPins(x.activityPins);
  b.activityLeaders=readActivityLeaders(x.activityLeaders,b.activityPins);
  b.seenActivities=Array.isArray(x.seenActivities)?
    [...new Set(x.seenActivities.filter(key=>typeof key==='string'&&/^[a-z][a-z0-9-]{0,63}$/i.test(key)))].slice(-160):[];
  b.review=readReview(x.review);
  b.firstRun={};
  for(const age of [1,2,3]){
    const first=readParty(x.firstRun?.[age]);
    if(first)b.firstRun[age]=first;
  }
  b.best={};
  for(const age of [1,2,3])for(const k of kinds){
    const key=age+'-'+k,n=int(x.best?.[key],7);
    if(n)b.best[key]=n;
  }
  b.tip=x.tip===true;
  b.hint=b.lead!==null&&x.hint===true;
  b.source=site(b)&&typeof x.source==='string'?x.source.slice(0,60):'';
  if(b.tools.includes(x.tool))b.tool=x.tool;
  for(const h of Object.keys(specialties))b.xp[h]=list(x.xp?.[h],kinds).slice(0,3);
  for(const p of projects)if(p.choices.some(c=>c.id===x.built?.[p.id]))b.built[p.id]=x.built[p.id];
  const d=x.day,w=x.week,p=projects.find(p=>p.id===w?.id);
  const offers=list(d?.offers,kinds);
  if(date(d?.since)&&offers.length===3)b.day={since:d.since,offers,done:list(d.done,offers)};
  if(date(w?.since)&&p){
    const done=list(w.done,p.steps.map(step=>step.kind));
    b.week={since:w.since,id:p.id,done,closed:!!w.closed&&!!b.built[p.id]&&done.length===p.steps.length};
    restoreWeeklyHelp(b.week,w.help);
  }
  restoreContributions(b,d,w);
  restoreCivic(b,x);
  const a=x.away,r=x.run;
  restoreStanding(b,x,kinds);
  b.away=readOrder(a);
  if(b.away?.follow&&site(b)?.[0]!==a.kind){b.away.follow=false;delete b.away.retry}
  const run=resume(r);
  if(run&&(Object.hasOwn(specialties,r.hero)||isCrew(r.hero)))
    b.run={...run,hero:r.hero,follow:!!r.follow&&!b.away?.follow&&site(b)?.[0]===r.kind};
  return b;
}
export function production(b,before,s,hours){
  b.net.hours=int(b.net.hours+hours);
  for(const k of ['flour','timber','ore'])b.net[k]=delta(b.net[k]+s[k]-before[k]);
}
export function acknowledge(s,now=Date.now()){
  const b=s.board,{day}=homeCalendar(s.almanac.zone,now);
  if(day>b.read)b.read=day;
  if(b.net.hours){b.last=b.net;b.net=tally()}
}
function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
function seed(s){
  s.board.seq=(s.board.seq+1)>>>0;
  return mix(s.seed+s.board.seq+0x47321);
}
export function nextProject(s){
  const b=s.board,age=trailAge(s),open=projects.filter(p=>p.age<=age&&!b.built[p.id]);
  return open.find(p=>p.age===age)||open[0];
}
function startProject(s,week){
  const eligible=projects.filter(p=>p.age<=trailAge(s));
  const p=nextProject(s)||eligible[(eligible.indexOf(activeProject(s.board))+1)%eligible.length];
  s.board.week={id:p.id,since:week,done:[],closed:false};
  retirePin(s);
}
export function moreWork(s){
  const b=s.board;
  if(!b.week.closed||!nextProject(s))return false;
  startProject(s,b.week.since);
  return true;
}
// Take on one renewal before Monday if desired. Never replace an open
// project or make already-finished work a prerequisite for a new age.
export function beginRenewal(s,id){
  const b=s.board,p=nextRenewal(s);
  if(!p||id!==p.id)return false;
  b.week={id:p.id,since:b.week.since,done:[],closed:false};
  retirePin(s);
  return true;
}
// A first train can change the active project before its flour credit.
export function industryProject(s){
  const b=s.board;
  if(!s.car||!b.week||b.week.closed||b.built[b.week.id]||b.week.done.length||activeProject(b)?.age!==1||b.away||b.run)return null;
  const next=nextProject(s);
  return next?.age===2?next:null;
}
export function prepareBoard(s,now=Date.now(),rebase=false){
  const b=s.board??=readBoard(),{day,week}=homeCalendar(s.almanac.zone,now);
  let changed=false;
  if(rebase){
    if(b.day&&day>b.day.since)b.day.since=day;
    if(b.week&&week>b.week.since)b.week.since=week;
    if(b.read&&day>b.read)b.read=day;
    changed=true;
  }
  if(!b.day||day>b.day.since&&b.day.done.length){
    const roll=mix(Math.floor(Date.parse(day)/86400000)+s.seed);
    const offers=[roll&1?'repair':'flour',roll&2?'survey':'rescue',s.hauled&&roll&4?'ore':'timber'];
    b.day={since:day,offers,done:[]};
    changed=true;
  }
  if(!b.week||b.week.closed&&week>b.week.since){
    startProject(s,week);
    changed=true;
  }
  // Industry opens its own civic work. Keep any investment at the riverside.
  if(industryProject(s)){
    startProject(s,b.week.since);
    changed=true;
  }
  if(!b.away&&!b.run&&postSlips(s))changed=true;
  if(retirePin(s))changed=true;
  return runRoutine(s,now)||changed;
}
export const charted=(s,k)=>[1,2,3].some(n=>s.board.best[n+'-'+k]>=4);
export const mapped=(s,k)=>s.landing&&charted(s,k);
export function routeBenefit(s,k){
  const help={
    timber:'Carpenters can cover shortages for homes and workshop devices.',
    ore:s.car?'Smiths can help pay for the depot, workshop devices and Ironfall’s charter.':'Smiths can cover later building and workshop costs.',
    rescue:'Pilots can cover a shortfall on the Tide League charter.',
    survey:'Surveyors can help pay for the Orchard Keepers charter.',
    repair:s.car?'Fitters can help pay for the second pipe and the Larkspur charter.':'Fitters can cover later heating and trade costs.'
  };
  return (s.landing?'Assign':'After reopening the landing, assign')+' a crew to cover matching requests.'+
    (help[k]?' '+help[k]:'');
}
// Programmatic replacement of the first priority stays compatible with
// existing callers. The desk uses changeStanding to edit one squad at a time.
export function setRoutine(s,hero,kind,now=Date.now()){
  const others=standingOrders(s).slice(1);
  if(hero===null){writeStanding(s.board,others);return true}
  if(!isCrew(hero)||!canWork(s,hero)||!kinds.includes(kind)||!mapped(s,kind)||
     others.some(o=>o.kind===kind||o.hero===hero))return false;
  writeStanding(s.board,[{hero,kind},...others]);
  runRoutine(s,now);
  return true;
}
// A new order may be eligible straight away. Use the same priority list
// in the preview and at settlement, including relief and civic exchanges.
export function planStanding(s,hero,kind){
  if(!isCrew(hero)||!canWork(s,hero)||!kinds.includes(kind)||!mapped(s,kind))return null;
  const rows=standingOrders(s),prior=rows.findIndex(o=>o.hero===hero);
  if(rows.some(o=>o.kind===kind))return null;
  if(prior===-1){
    if(rows.length>=standingLimit(s))return null;
    rows.push({hero,kind});
  }else rows[prior]={hero,kind};
  if(standingQueue(s,rows).find(o=>o.hero===hero).parked)return null;
  return rows;
}
export function changeStanding(s,hero,action,now=Date.now()){
  const rows=standingOrders(s),pos=rows.findIndex(o=>o.hero===hero);
  if(action==='cancel'||action==='first'){
    if(pos<0||action==='first'&&pos===0)return false;
    const [o]=rows.splice(pos,1);
    if(action==='first')rows.unshift(o);
    writeStanding(s.board,rows);
  }else{
    const updated=planStanding(s,hero,action);
    if(!updated)return false;
    writeStanding(s.board,updated);
  }
  runRoutine(s,now);
  return true;
}
export function routineReady(s,hero,kind){
  const b=s.board;
  const target=dailyKind(s,kind);
  return !heldStanding(s)&&!standingReceipt(s)&&mapped(s,kind)&&canWork(s,hero)&&!!b.day?.offers.includes(target)&&!b.day.done.includes(target)&&
    ![b.run,b.away].some(t=>t&&dailyKind(s,t.kind)===target);
}
export function standingRows(s,orders=standingOrders(s)){
  const b=s.board,d=b.day,receipt=standingReceipt(s);
  let winner=false;
  return standingQueue(s,orders).map(o=>{
    const {hero,kind}=o,target=dailyKind(s,kind);
    const crew=o.parked?hero:reliefCrew(s,hero,kind)||hero;
    const row=(state,line)=>({...o,crew,state,line});
    if(o.parked)return row('waiting','No chapter slot. Move a squad, cancel an order or change priority.');
    if(receipt?.hero===hero&&receipt.kind===kind)return row('done',nameOf(receipt.crew)+' covered '+jobsText[receipt.request]+'.');
    if(receipt)return row('waiting','Next daily board.');
    if(heldStanding(s))return row('waiting','Saved route already covered. Resumes next board.');
    if(!mapped(s,kind))return row('waiting','Chart this route and reopen the landing.');
    if(!canWork(s,crew))return row('waiting','Needs two seated members and a free squad.');
    if(d?.done.includes(target))return row('waiting','Request already covered.');
    if([b.run,b.away].some(t=>t&&dailyKind(s,t.kind)===target))return row('waiting','A party is already on this job.');
    const cover=crew!==hero?nameOf(crew)+' can cover. ':'';
    if(!d?.offers.includes(target))return row('waiting',cover+'No matching request yet.');
    if(winner)return row('waiting','Another matching order has priority.');
    winner=true;
    return row('working',cover+'Ready for '+jobsText[target]+'.');
  });
}
// The pin comparison forecasts the next likely order. If none matches
// today, show the first staffed order as an explicit what-if.
export function nextStanding(s){
  const rows=standingRows(s);
  return rows.find(o=>o.state==='working')||rows.find(o=>!o.parked&&canWork(s,o.crew))||rows[0];
}
export const routineCrew=s=>nextStanding(s)?.crew||null;
function runRoutine(s,now){
  const b=s.board;
  if(!b.routine||standingReceipt(s))return false;
  const o=standingRows(s).find(row=>row.state==='working');
  if(!o)return false;
  const hero=o.crew,request=dailyKind(s,o.kind);
  const receipt=nameOf(hero)+(hero===o.hero?'':' covering '+nameOf(o.hero))+' · standing order'+credit(s,o.kind,now);
  b.day.standing={hero:o.hero,kind:o.kind,crew:hero,request};
  const lessons=standingLessons(s,o.kind,hero);
  const service=serve(s,'order',seats(s,hero),null,now,o.kind);
  teachRecruits(s,lessons);
  retirePin(s);
  reviewStaffing(s);
  note(b,receipt+(lessons.length?' · Mentoring · '+lessonNames(lessons):'')+service);
  return true;
}
// The planner and the award must agree even after another party has
// completed a request or the weekly project has rolled over.
export function requestMatch(s,k){
  const b=s.board,p=activeProject(b);
  const asked=dailyKind(s,k);
  const daily=b.day?.offers.includes(asked)&&!b.day.done.includes(asked)?
    request(s,asked)[0]+(asked===k?'':' · '+jobsText[asked]+' via '+jobsText[k]):null;
  const target=weeklyKind(s,k);
  const step=p&&!b.week.closed&&!b.week.done.includes(target)&&civicSteps(s,p).find(t=>t.kind===target);
  const via=k===target?'':' · '+jobsText[target]+' via '+jobsText[k];
  return {daily,weekly:step?p.name+' · '+step.title+via:null};
}
// Project the matching work first, then use the same home roster and priority
// rules as a return. Changing the party never spends the pin or earns credit.
export function homePreview(s,k,h,source='field'){
  if(!s.company?.enlisted?.length)return [];
  return homePlanner(s,k,h,source)().active;
}
export function homePlanner(s,k,h,source,now){
  const b=s.board,{daily,weekly}=requestMatch(s,k);
  let day=b.day;
  if(daily){
    day={...b.day,done:[...b.day.done]};
    // Pending trips can defer the new board's slips until credit().
    // Include those exact duties when previewing an immediate order.
    if(source==='order'){
      if(day.slips)day.slips={...day.slips};
      postSlips({...s,board:{...b,day}});
    }
    day.done.push(dailyKind(s,k));
  }
  const week=weekly?{...b.week,done:[...b.week.done,weeklyKind(s,k)]}:b.week;
  const projected={...s,board:{...b,day,week}};
  // Project the first load of ordinary Wisp cargo before looking for a
  // shortage. Extra cargo or a new chart can change the actual home work.
  if(source==='field'&&operations(s))deposit(projected,resource(s,k),1);
  return servicePlanner(projected,party(s,h),source,now);
}
export function purposes(s,k){
  const {daily,weekly}=requestMatch(s,k);
  return [daily,weekly].filter(Boolean);
}
const thanks={
  timber:['The nets are drying under a new roof.','The first car glides across the soft ground.'],
  flour:['The last loaf goes to the smallest passenger.','At midnight the station smells like a bakery.'],
  ore:['Mara listens. For once she can hear the birds over the wheel.','The spare car rolls out on its own wheels.'],
  rescue:['By dusk the weavers are selling baskets on the quay.','A porter hangs wet boots above the station stove.'],
  survey:['Nia draws the bend in permanent ink.','The walkers reach the station before the train.'],
  repair:['Tess and three children jump on the bridge. It holds.','The night watch fold their flags and go inside.']
};
export const outcome=(s,k)=>slipFor(s,k)?.outcome||thanks[k][ageOf(s)-1];
function credit(s,k,now){
  const b=s.board,{day,week}=homeCalendar(s.almanac.zone,now);
  const {daily,weekly}=requestMatch(s,k);
  const labels=[daily,weekly].filter(Boolean);
  if(daily){
    postSlips(s);
    if(!b.day.done.length)b.favor=true;
    const asked=dailyKind(s,k);
    bookExchange(s,k);
    b.day.done.push(asked);
    labels.push(outcome(s,asked));
    if(day>b.day.since)b.day.since=day;
  }
  if(weekly){
    const target=weeklyKind(s,k);
    if(target!==k)b.week.help.used=true;
    b.week.done.push(target);
    retirePin(s);
    if(week>b.week.since)b.week.since=week;
  }
  return labels.length?' ✓ '+labels.join(' · '):'';
}
export function dedicate(s,id,now=Date.now()){
  const b=s.board,p=activeProject(b),w=b.week;
  if(w.closed||w.done.length!==p.steps.length)return false;
  const {week}=homeCalendar(s.almanac.zone,now);
  if(b.built[p.id]){
    const since=week>w.since?week:w.since;
    if(!renew(s,id,since))return false;
    if(id==='renew'){
      note(b,p.name+' renewed. '+(b.civic?'The current service stays in place.':'Lunch packed.'));
    }else{
      const rule=civicRule(s);
      note(b,p.name+' · '+rule.title+'. '+rule.echo);
    }
    b.favor=true;
  }else{
    const c=p.choices.find(v=>v.id===id);
    if(!c)return false;
    b.built[p.id]=id;
    note(b,p.name+' · '+c.name+'. '+c.detail);
  }
  if(week>w.since)w.since=week;
  w.closed=true;
  return true;
}
const milestones={
  loaves:'flour',keeper:'rescue',lamp:'rescue',saw:'timber',winch:'timber',haul:'ore',marked:'survey',plain:'survey',power:'repair',
  mill:'repair',order:'timber',reedbank:'rescue',survey:'survey',forge:'ore',signal:'repair',departure:'flour',
  jobMara:'rescue',jobTess:'repair',jobPip:'survey',jobOrin:'rescue',
  seam:'ore',kiln:'rescue',gear:'repair',yard:'timber',apprentice:'repair',shift:'flour',pass:'survey',convoy:'rescue',trial:'timber',exchange:'flour'
};
export const deedKind=id=>milestones[id]||(id.startsWith('send-')?'survey':id.startsWith('copy')?'repair':null);
export function deed(s,id,now=Date.now(),job=null){
  if(s.borough)onMilestone(s,id);
  if(!s.board)return;
  const story=s.company&&onStory(s,id);
  if(story)note(s.board,story);
  if(Object.hasOwn(regionalWork,id)&&s.age.results[id])
    note(s.board,regionalWork[id]+' · Each founder +1 XP. Guild → XP & mastery.');
  const k=job||deedKind(id);
  if(!k&&!s.age?.results?.[id])return;
  prepareBoard(s,now);
  const result=k?credit(s,k,now):'';
  const service=serve(s,'chapter',[],null,now);
  if(result||service)note(s.board,'Campaign'+result+service);
  // These are optional discoveries in the original expeditions. The site
  // adds field equipment, never a substitute for a story relic or key.
  const r=s.age.results[id];
  const clue=id==='reedbank'&&r?.rescued>0?'A rescued pilot':
    id==='survey'&&r?.hamlet?'A map from Lowfern':
    (id==='marked'||id.startsWith('send-'))&&s.sign?'The station sign':
    id==='seam'&&r?.pages>0?'An old logbook':
    id==='yard'&&r?.stamp?'The potter’s stamp':
    id==='pass'&&r?.discoveries?.length?'Nia’s mountain notes':null;
  if(clue&&!site(s.board))s.board.source=clue;
  if(clue)note(s.board,clue+' · '+discover(s,k));
}


// Repeat ridge crossings share the valley salvage limit, with no duplicate
// expedition XP, personal tips, or extra crew-order dispatches.
export function ridgeDelivery(s,k,n,now=Date.now()){
  prepareBoard(s,now);
  const text=deposit(s,k,n)+credit(s,k,now)+serve(s,'ridge',[],null,now);
  note(s.board,'Wisp · '+text);
  return text;
}
export const resource=(s,k)=>work[k][1]==='ore'&&!s.hauled?'timber':work[k][1];
// The ferry carries larger town orders until the first train shares the run.
// A single delivery covers every matching request.
export const donationCost=s=>s.landing&&!s.car?3:2;
export function donation(s,k){
  if(!['flour','ore','timber'].includes(k)||!purposes(s,k).length)return false;
  const reserve=!s.landing?{flour:4,timber:8,ore:0}[k]:k==='ore'&&!s.third?2:0;
  return s[k]>=reserve+donationCost(s);
}
export function give(s,k,now=Date.now()){
  prepareBoard(s,now);
  if(!donation(s,k))return false;
  const cost=donationCost(s);
  s[k]-=cost;
  note(s.board,'Town stores · −'+cost+' '+k+credit(s,k,now));
  return true;
}

const tipName='Neighborhood tip',clueName='Second clue';
const perfectTrail='Perfect trail · 3/3 and a clue. Personal best for this job and age. No extra reward.';

// Read the same evidence before sending and in an old field report.
// Never apply today's equipment, points or banked tip to yesterday's roll.
export function searchAid({factors,odds}){
  const aid=factors?.find(([label])=>label===tipName||label===clueName);
  if(!aid)return null;
  const [name,points]=aid,total=factors.reduce((n,[,v])=>n+v,0);
  if(searchOdds(total)!==odds)return null;
  const before=searchOdds(total-points);
  return {name,tip:name===tipName,points,before,after:odds,
    change:before===odds?'Already at '+odds+'% · no gain':before+'% → '+odds+'%'};
}

export function plan(s,k,h,follow=false,now=Date.now(),atlas=false){
  const b=s.board,gear=outfit(s),hero=roster(s)[h];
  const team=crewPlan(s,h,k),career=heroPlan(s,h,k),matching=work[k][3];
  // Captains can pack an owned tool into the empty shared slot. Gear
  // selected by the player and treaty loans both take precedence.
  const issuedTool=b.tool||boroughTool(s,k);
  const packed=!issuedTool&&team&&staffing(s,h).mode==='auto'&&b.tools.includes(matching);
  const tool=packed?matching:issuedTool;
  const place=localSource(s,k);
  const trained=team?.specialty||hero?.skill||null,bonus=improved(b,k),field=gear.standard===work[k][2];
  const kit={age:ageOf(s),weather:forecast(s,now),standard:gear.standard,tool,specialty:trained,bonus,lunch:b.favor||!!lunchCost(s)};
  kit.combat=trailAge(s);
  if(kit.age===2)kit.duty=kit.combat;
  const lesson=!atlas&&trailTeacher(s,h,k);
  if(lesson)kit.veteran=lesson.founder;
  const order=!atlas&&trailPlan(s,k,kit);
  if(order)kit.trailOrder=order;
  const civic=civicRule(s);
  if(!atlas&&civic?.mode==='passage'&&civic.kind===k)kit.passage=true;
  const aidOnTrail=!atlas&&(trailHelp(s,k)||(restFor(s,k)?'shelter':null));
  if(aidOnTrail)kit.trailAid=aidOnTrail;
  if(s.research?.active==='optics'||!atlas&&teachingLight(s,k))kit.optics=true;
  if(team?.guide)kit.guide=team.guide;
  if(issuedTool&&!b.tool)kit.loan=true;
  const pattern=b.patterns.includes(matching);
  const aid=tool===matching?(packed?'Captain · ':b.tool?'':'Borrowed ')+tools[tool][0]:pattern?tools[matching][0]+' pattern':'';
  const training=members[h]?.paths.find(p=>p[0]===trained)?.[1];
  const role=team?[['Crew',team.odds]]:[
    ['Local knowledge',25],['Role',specialties[h]?.includes(k)?20:0],
    ['Luck',({mara:6,orin:9,tess:6,pip:12,patrol:4})[h]],
    ['Experience',hero?Math.min(12,hero.level*2):b.xp.patrol.length*8],
    [training||'Training',trained?6:0],[career.detail||'Path',career.odds]
  ];
  const factors=[...role,[place,place?5:0],[standards[gear.standard].name,field?10:0],
    [aid,aid?10:0],
    ['Civic project',bonus?10:0],['Nia’s lesson',familyLesson(s)===k?5:0]
  ].filter(([,v])=>v);
  const decision=team&&!atlas?judge(s,k,h,follow,factors.reduce((v,[,n])=>v+n,0),tool===matching):null;
  const extra=decisionBonus(decision);
  if(extra)factors.push(extra);
  if(!atlas&&(follow&&b.hint||b.tip&&!decision?.save))factors.push([follow&&b.hint?clueName:tipName,10]);
  // A chapter can help on a modest search. Keep the priority, caps and
  // value of a tip or a second clue and never reroll a saved departure.
  const base=factors.reduce((v,[,n])=>v+n,0);
  const notes=!atlas&&chartFor(s,k)&&!b.tip&&!(follow&&b.hint)&&base<100;
  if(notes)factors.push(['Chapter notes',Math.min(4,100-base)]);
  const points=factors.reduce((v,[,n])=>v+n,0);
  const evidence=team?[...team.factors,...factors.slice(1)]:factors;
  return {kit,factors,evidence,points,odds:searchOdds(points),...(notes?{notes:true}:{}),...(packed?{packed:true}:{}),...(decision?{decision}:{})};
}
export function scouts(s,kind){
  return leaders(s).map(id=>{
    const {odds,evidence}=plan(s,kind,id,false,Date.now(),true);
    return {id,name:nameOf(id),odds,factors:evidence};
  });
}
function recordField(s,h,k,found,priority){
  const b=s.board;
  const {story,training}=trainField(s,h,k,found,priority);
  const earned=[],news=[];
  for(const id of isCrew(h)?seats(s,h):[h]){
    if(!b.xp[id]||b.xp[id].includes(k)||b.xp[id].length>=3)continue;
    b.xp[id].push(k);
    earned.push(id);
  }
  if(h==='patrol')return {xp:earned.length?'Patrol experience +1.':'',story,training};
  if(earned.length)news.push('Field experience +1 XP · '+earned.map(nameOf).join(', ')+'.');
  if(s.car&&training?.learners.length){
    const heroes=roster(s);
    for(const id of training.learners){
      if(!heroes[id])continue;
      const move=veteranMoves[id],r=heroes[id];
      if(move.jobs.includes(k)&&practices(s,id).filter(j=>move.jobs.includes(j)).length===1)
        news.push(nameOf(id)+' · '+move.label+' trial complete'+(r.level<7?' · Unlocks at 31 XP.':'.'));
      if(earned.includes(id)&&[24,31,38,legacyXP].includes(r.xp))
        news.push(nameOf(id)+' · '+r.xp+' XP · See Guild → XP & mastery.');
    }
  }
  return {xp:news.join(' '),story,training};
}
// The scouting party returns immediately. Award practice now, before their
// captain can change seats while the player considers the permanent outcome.
export function atlasSearch(s,id,k){
  const {xp,story,training}=recordField(s,id,k,true);
  if(xp||story)note(s.board,'Atlas · '+nameOf(id)+' · '+[xp,story].filter(Boolean).join(' '));
  return training;
}
export function atlasField(s,id,k,found,now=Date.now()){
  prepareBoard(s,now);
  const credited=credit(s,k,now);
  const service=found?serve(s,'atlas',party(s,id||'mara'),k,now):'';
  const {xp,story}=!id&&canWork(s,'mara')?recordField(s,'mara',k,found):{};
  retirePin(s);
  if(found)reviewStaffing(s);
  note(s.board,'Atlas · '+(id?nameOf(id):'Led in person')+' · '+work[k][0]+credited+' '+[xp,story].filter(Boolean).join(' ')+service);
  return s.board.log[0];
}
function settle(s,task,count,found,now){
  const b=s.board,{kind:k,hero:h,follow}=task,stock=resource(s,k);
  const prior={lead:b.lead,hint:b.hint,shortcut:s.atlas?.notes?.includes(k)};
  const initial=s[stock],delivery=deposit(s,stock,count);
  prior.stored=s[stock]-initial;
  const supportKind=task.supply&&!follow&&isCrew(h)&&requestMatch(s,k).daily?k:null;
  const receipts=credit(s,k,now);
  const result=[nameOf(h)+' · '+delivery+receipts];
  if(task.kit){
    const age=task.kit.combat||task.kit.age;
    b.firstRun[age]??={kind:k,hero:h,members:party(s,h)};
    const key=age+'-'+k;
    // Follow-up sites guarantee a prize. Only a clue actually sought on
    // the trail counts as a find for the personal record.
    const score=task.load*2+Number(task.find);
    prior.charted=task.load>=2&&!charted(s,k);
    if(score>(b.best[key]||0)){
      b.best[key]=score;
      result.push(score===7?perfectTrail:'New trail best · '+task.load+'/3'+(task.find?' and a clue.':'.'));
    }
    if(task.load===3){
      result.push(b.tip?'One tip already saved. Full loads don’t stack.':'Neighborhood tip saved · +10 search points on one Wisp dispatch.');
      b.tip=true;
    }
  }
  const supplied=b.day.provision;
  const service=serve(s,'field',party(s,h),k,now,supportKind);
  if(b.day.provision&&b.day.provision!==supplied){
    const {member,job}=b.day.provision;
    prior.support={member,job,slip:b.day.slips[job]};
  }
  const {xp,story,training}=recordField(s,h,k,found,task.decision?.focus),shortcut=exploreCredit(s,k);
  retirePin(s);
  prior.training=training;
  if(xp)result.push(xp);
  // Story and discovery have their own sections on the field receipt.
  // Preserve both in the town log alongside any founder XP.
  if(service)result.push(service.trim());
  const deliveryText=result.join(' ');
  if(story)result.push(story);
  if(shortcut)result.push(shortcut);
  if(follow&&site(b)){
    const [,name,,tool]=site(b);
    if(found){
      prior.prize=prizeAt(b);
      prior.lunch=b.favor;
      result.push(name+' · '+prior.prize.name+'.');
      if(prior.prize.type==='tool'){
        b.tools.push(tool);
        if(!b.tool)b.tool=tool;
      }else if(prior.prize.type==='pattern')b.patterns.push(tool);
      else b.favor=true;
      b.lead=null;b.hint=false;b.source='';
    }
  }else if(found)result.push(discover(s,k));
  const text=result.join(' ');
  note(b,text);
  return {text,deliveryText,prior};
}
// A job can be open to Send before anyone has practiced it. Keep the
// reason and availability together so the training pages and actual
// departure honor the same board, including a pending trip or report.
export function outingAccess(s,k,follow=false){
  const b=s.board,{daily,weekly}=requestMatch(s,k);
  const unavailable=follow&&(site(b)?.[0]!==k||b.run?.follow||b.away?.follow);
  const call=!follow&&!daily&&!weekly&&matchesCall(s,k,true);
  const source=follow?'site':daily&&weekly?'both':daily?'daily':weekly?'weekly':call?'call':
    b.day?.done.includes(dailyKind(s,k))||b.week?.done.includes(k)||b.week?.help?.used&&weeklyHelp(s)?.from===k?'fulfilled':'free';
  const block=unavailable?'site':!follow&&b.run?.kind===k?'same':
    !follow&&!daily&&!weekly&&!call?'request':b.away?'report':null;
  return {lead:!b.run&&!unavailable,send:!block,source,block};
}
function legal(s,k,h,follow,send){
  if(!kinds.includes(k)||!leaders(s).includes(h))return false;
  const access=outingAccess(s,k,follow);
  return send?access.send:access.lead;
}
// Offer one real destination for the saved tip. The preview only opens the
// briefing. Prefer new recoveries, then jobs credited to both requests.
export function tipOffer(s,preferred){
  const b=s.board;
  if(!b.tip)return null;
  const title='Tip saved · +10 search points';
  if(b.away)return {title,detail:'Read the crew report first. The current roll is already fixed.'};
  const free=leaders(s),h=free.includes(preferred)?preferred:free[0];
  const mark=site(b);
  const choices=kinds.map(k=>({k,follow:false,rank:purposes(s,k).length}));
  if(mark&&!b.hint)choices.push({k:mark[0],follow:true,rank:prizeAt(b).type==='lunch'?0:3});
  const candidates=choices.filter(({k,follow})=>h&&legal(s,k,h,follow,true))
    .sort((a,b)=>b.rank-a.rank);
  let saved=false;
  for(const {k,follow} of candidates){
    const trip=plan(s,k,h,follow);
    if(trip.decision?.save)saved=true;
    const aid=searchAid(trip);
    if(!aid?.tip||aid.before===aid.after)continue;
    return {title,action:follow?'plan-site-'+h:'ask-'+k+'-'+h,
      detail:'Preview · '+(follow?mark[1]:work[k][0])+' · '+nameOf(h)+' · '+aid.change+' to '+(follow?'recover the find.':'find a clue.')};
  }
  if(saved)return {title,detail:nameOf(h)+' would keep this tip. Change captain orders or pick a different party.'};
  return {title,detail:candidates.length?'Search chance already at 95% with '+nameOf(h)+'. Pick another leader or lead to keep the tip.':
    mark&&b.hint?'The second clue covers this site. The tip waits for another dispatch.':
    'Send the guild on a new request, project step or marked site when available.'};
}
export function dispatch(s,k,h,follow=false,now=Date.now()){
  prepareBoard(s,now);
  if(!legal(s,k,h,follow,true))return false;
  if(outingAccess(s,k,follow).source==='call')s.board.day.callSent=true;
  const {odds,evidence,decision,notes}=plan(s,k,h,follow,now);
  if(notes)delete operations(s).notes;
  if(follow&&s.board.hint)s.board.hint=false;
  else if(!decision?.save)s.board.tip=false;
  bookExchange(s,k);
  s.board.away={kind:k,hero:h,follow,odds,factors:evidence,roll:1+Math.floor(seed(s)*100/4294967296)};
  if(decision)s.board.away.decision=decision;
  if(decision&&!follow&&!s.board.day.done.length&&requestMatch(s,k).daily&&provisionOffer(s,k,now)?.ready)
    s.board.away.supply=true;
  if(follow&&s.research?.active==='relay')s.board.away.retry=1+Math.floor(seed(s)*100/4294967296);
  return true;
}
export function report(s,now=Date.now()){
  const b=s.board,a=b.away;
  if(!a)return false;
  prepareBoard(s,now);
  b.away=null;
  const retry=a.roll>a.odds&&a.retry;
  const found=a.roll<=a.odds||!!retry&&retry<=a.odds;
  const missed=a.follow&&!found;
  const stock=resource(s,a.kind),mark=b.lead;
  const {text,deliveryText,prior}=missed?{text:'No way through. The site stays marked. Retry or lead the way for guaranteed recovery.'}:settle(s,a,1,found,now);
  if(missed&&a.decision?.action==='mark'&&!b.hint&&site(b)?.[0]===a.kind){
    a.marked=true;b.hint=true;
  }
  if(missed)note(b,nameOf(a.hero)+' · '+text+(a.marked?' Return marked · +10 search points.':''));
  const outcome=found?(a.follow?'Recovered the find.':'Found a clue.'):missed?'The crew turned back.':'The main job is safe. The search came up short.';
  const details=review(s,a,stock,prior?.stored||0,mark,found,prior);
  if(!missed)reviewStaffing(s);
  return {...details,title:nameOf(a.hero)+' returns',body:'Rolled '+a.roll+(retry?' · echo wire '+retry:'')+' against '+a.odds+'% · '+outcome,text,deliveryText,kind:a.kind};
}
// Coaching changes the specialty for one led trail. The regular settlement
// still owns all practice and XP. Nothing is learned just by buying lunch.
export function trainingOffer(s,k,h){
  if(!s.car||s.board.run||!isCrew(h))return null;
  const team=crewPlan(s,h,k);
  if(!team)return null;
  const trainees=seats(s,h).filter(id=>firstOuting(s,id,k)).map(id=>({id,skill:skillFor(s,id)}))
    .filter(t=>t.skill&&t.skill!==team.specialty);
  if(!trainees.length)return null;
  const meal=s.board.favor?0:mealPrice(s),cost=1+meal;
  return {trainees,meal,cost,ok:s.flour>=cost+3};
}
export function leave(s,k,h,follow=false,now=Date.now(),trainee=null){
  prepareBoard(s,now);
  if(!legal(s,k,h,follow,false))return false;
  const b=s.board,{kit}=plan(s,k,h,follow,now);
  let cost=lunchCost(s);
  if(trainee!==null){
    const offer=trainingOffer(s,k,h);
    const guide=offer?.trainees.find(t=>t.id===trainee);
    if(!guide||!offer.ok)return false;
    kit.guide=guide.id;
    kit.specialty=guide.skill;
    kit.lunch=true;
    cost=offer.cost;
  }
  bookExchange(s,k);
  b.run={...createRun(seed(s),k,kit),hero:h,follow};
  if(kit.trailAid==='shelter')delete operations(s).rest;
  s.flour-=cost;
  b.favor=false;
  return true;
}
export function step(s,id,now=Date.now()){
  const b=s.board,r=b.run;
  if(!r||!act(r,id))return false;
  if(!r.done)return true;
  prepareBoard(s,now);
  b.run=null;
  const {title,body}=summary(r);
  const stock=resource(s,r.kind),mark=b.lead,found=r.follow||r.find;
  const {text,deliveryText,prior}=settle(s,r,r.yield,found,now);
  const details=review(s,r,stock,prior.stored,mark,found,prior);
  reviewStaffing(s);
  return {...details,title,body,text,deliveryText,kind:r.kind};
}

// One immutable field receipt. Store the inputs, not a second generated map
// or a growing transcript. Only settle() can grant the reward.
function review(s,task,stock,stored,mark,found,prior){
  const {hero,follow}=task,members=party(s,hero);
  const visit=task.kit?packRun(task):task;
  const outcome=prior?.prize?(prior.prize.type==='lunch'&&prior.lunch?'packed':prior.prize.type):
    found&&prior?.lead!=null?(prior.hint?'duplicate':'second'):null;
  s.board.review={...visit,members,stock,stored,outcome,training:packTraining(prior?.training),site:follow?mark:found?s.board.lead:null};
  if(prior?.support)s.board.review.support=prior.support;
  const {insights,discovery,atlas,route,spent,training,captain}=fieldNotes(s,prior);
  return {hero,members,follow,found,stock,stored,load:task.kit?task.load:follow&&!found?0:1,insights,discovery,atlas,route,spent,training,captain};
}
export function lastField(s){
  return fieldNotes(s);
}
function fieldNotes(s,prior){
  const a=s.board?.review;
  if(!a)return null;
  const run=a.version===1?resume(a,true):null;
  const title=work[a.kind][0]+' · '+nameOf(a.hero);
  const found=run?run.find||a.follow:a.roll<=a.odds||a.retry&&a.retry<=a.odds;
  const count=run?run.yield:a.follow&&!found?0:1;
  const place=sites[a.site]?.[1];
  const result=place?(a.follow?(found?'Recovered · ':'Still marked · '):'Clue · ')+place:
    !run?'No discovery':'';
  const kept=a.stored?'+'+a.stored+' '+a.stock+' in store':'';
  const delivered=count-a.stored>0?count-a.stored+' '+a.stock+' for neighbors':'';
  const name=a.members.map(h=>people[h].name).join(', ');
  const lines=run?trailInsights({...run,follow:a.follow},people[run.kit.guide]?.name||members[a.hero]?.name):searchInsights(a);
  const support=run?[run.kit.loan?'Borrowed '+tools[run.kit.tool][0]:tools[run.kit.tool]?.[0],
    standards[run.kit.standard].name,run.kit.weather].filter(Boolean).join(' · '):'';
  if(run&&run.load===0)lines.push('The shore crew supplied one '+a.stock+' at the quay.');
  if(run&&a.follow&&!run.find)lines.unshift('Leading the marked route secured the find without a second clue.');
  if(run?.load===3&&run.find)lines.push(perfectTrail);
  const aid=!run&&searchAid(a);
  const spent=aid?{title:aid.name+' used · +'+aid.points+' search points',
    detail:aid.change+' per roll. '+(aid.tip?'Spent at dispatch, even on a miss.':'Only this site used the clue. No tip spent.')}:null;
  const take=[result,kept,delivered].filter(Boolean).join(' · ');
  const party=[isCrew(a.hero)?name:'',support].filter(Boolean).join(' · ');
  const discovery=clueResult(s,a,found,prior);
  const atlas=a.follow&&!found?null:atlasResult(s,a.kind,prior);
  const route=run?.load>=2&&(prior?.charted||!prior)?{
    title:(prior?'New route':'Charted route')+' · '+run.load+'/3 cargo',
    detail:routeBenefit(s,a.kind),action:'routes'
  }:null;
  const training=readTraining(a.training,a);
  const score=a.factors?.reduce((sum,[,n])=>sum+n,0);
  const captain=captainNote(a.decision,a.kind,{found,marked:a.marked,training,odds:a.odds,
    points:score&&searchOdds(score)===a.odds?score:null,die:a.roll>a.odds&&a.retry||a.roll});
  const p=a.support;
  if(p)lines.push(people[p.member].name+' covered “'+savedDailyJob(p.job,p.slip).title+'” with 1 '+provisionName(a.kind)+'.');
  return {title,insights:[...lines,take,party].filter(Boolean),discovery,atlas,route,spent,training,captain};
}
