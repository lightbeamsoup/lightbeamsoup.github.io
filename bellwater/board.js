// All town, guild and outing work goes through credit(). The board never
// simulates a roster in the background or queues a job for each missed day.
import {homeCalendar} from './clock.js';
import {outfit} from './equipment.js';
import {roster,members} from './guild.js?v=9';
import {projects} from './projects.js';
import {createRun,act,validRun,summary} from './wisp.js';

export const work={
  timber:['Gather logs','timber','rigging','line'],
  flour:['Bring grain','flour','ward','shield'],
  ore:['Salvage iron','ore','rigging','line'],
  rescue:['Guide a rescue','flour','ward','shield'],
  survey:['Scout a trail','timber','field','lamp'],
  repair:['Mend a crossing','ore','field','lamp']
};
export const tools={
  line:['Hauling line','Save effort hauling heavy cargo.'],
  lamp:['Prism lamp','Open caches more easily and read the sentry’s core.'],
  shield:['Buckler','Catch the first blow from a sentry.']
};
const kinds=Object.keys(work);
const specialties={mara:['survey','flour'],orin:['rescue','timber'],tess:['repair','ore'],pip:['survey','rescue'],patrol:[]};
export const nameOf=h=>members[h]?.name||'River patrol';
export const leaders=s=>Object.keys(specialties).filter(h=>(h!=='orin'||s.orin)&&(h!=='pip'||s.second));
export const ageOf=s=>s.car?2:1;
const entries={
  timber:['Shore up the boat shed','Bring dry poles for the roof before the nets go back in.','Sleepers for the spur','The track crew needs oak where the rails cross the marsh.'],
  flour:['Bread for the ferry','The baker can spare an oven for the families waiting on the bank.','A meal for third shift','Send hot loaves to the crew who keep the station warm.'],
  ore:['Pins for the mill','Salvage metal to stop the wheel knocking the old nails loose.','A cracked coupler','Find iron for the spare car at the end of the line.'],
  rescue:['Stranded at the ford','Bring the last basket weavers through the shallows.','Lost above the snow line','Follow a porter’s tracks before the wind fills them in.'],
  survey:['A mark on the bank','Nia wants to know where the water ends and the old road begins.','Beyond the viaduct','Chart a way around the cut for passengers traveling on foot.'],
  repair:['The broken footbridge','Tess has a plan to brace the span with salvaged hinges.','A signal goes dark','The night crew are working by hand flag. Reconnect their lamp.']
};
export function request(s,k){
  const n=2*(ageOf(s)-1);
  return entries[k].slice(n,n+2);
}
const sites=[
  ['survey','The shuttered lens house','A line of mirrors still follows the sun through the weeds.','lamp'],
  ['timber','A sunken crane','One cable still runs from the riverbed to the winding shed.','line'],
  ['rescue','The watchman’s steps','A knocked shield answers every footfall on the stair.','shield'],
  ['repair','Relay shaft nine','A maintenance lift descends below the telegraph room.','lamp'],
  ['ore','The buried turntable','Loose cinders are sliding into a gap between the rails.','line'],
  ['rescue','The shelter at mile six','A station bell rings inside an abandoned avalanche shelter.','shield']
];
export const site=b=>sites[b.lead]||null;
export const activeProject=b=>projects.find(p=>p.id===b.week?.id);
export const institutions=b=>projects.flatMap(p=>p.choices.filter(c=>b.built[p.id]===c.id));
export const improved=(b,k)=>institutions(b).some(c=>c.bonus===k);
const int=(n,cap=99999)=>Number.isInteger(n)?Math.max(0,Math.min(n,cap)):0;
const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)?d:'';
const list=(a,allow)=>Array.isArray(a)?[...new Set(a.filter(k=>allow.includes(k)))]:[];
const delta=n=>Number.isInteger(n)?Math.max(-99999,Math.min(99999,n)):0;
const tally=t=>({hours:int(t?.hours),flour:delta(t?.flour),timber:delta(t?.timber),ore:delta(t?.ore)});

// Version only the replay contract. Never persist generated maps, art or prose.
export function packBoard(b){
  const {seed,kind,kit,orders,hero,follow}=b.run;
  return {...b,run:{version:1,seed,kind,kit,orders,hero,follow}};
}
function resume(r){
  if(!r||r.version!==1||!kinds.includes(r.kind)||!r.kit||!Number.isInteger(r.seed)||
    !Array.isArray(r.orders)||r.orders.length>21)return null;
  const run=createRun(r.seed,r.kind,r.kit);
  if(!validRun(run))return null;
  for(const id of r.orders)if(typeof id!=='string'||!act(run,id))return null;
  return run.done?null:run;
}
const note=(b,line)=>{b.log=[line,...b.log].slice(0,5)};
export function readBoard(x={}){
  x=x||{};
  const b={day:null,week:null,built:{},xp:{},tools:list(x.tools,Object.keys(tools)),patterns:list(x.patterns,Object.keys(tools)),tool:null,
    lead:Number.isInteger(x.lead)&&sites[x.lead]?x.lead:null,away:null,run:null,
    seq:int(x.seq,0xffffffff),favor:!!x.favor,read:date(x.read),quiet:!!x.quiet,net:tally(x.net),last:tally(x.last),
    log:Array.isArray(x.log)?x.log.filter(v=>typeof v==='string').slice(0,5).map(v=>v.slice(0,300)):[]};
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
  }
  const a=x.away,r=x.run;
  if(a&&Object.hasOwn(specialties,a.hero)&&kinds.includes(a.kind)&&int(a.roll,100)&&int(a.odds,100))
    b.away={hero:a.hero,kind:a.kind,roll:int(a.roll,100),odds:int(a.odds,100),follow:!!a.follow&&site(b)?.[0]===a.kind};
  const run=resume(r);
  if(run&&Object.hasOwn(specialties,r.hero))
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
  const b=s.board,open=projects.filter(p=>p.age<=ageOf(s)&&!b.built[p.id]);
  return open.find(p=>p.age===ageOf(s))||open[0];
}
function startProject(s,week){
  const eligible=projects.filter(p=>p.age<=ageOf(s));
  const p=nextProject(s)||eligible[(eligible.indexOf(activeProject(s.board))+1)%eligible.length];
  s.board.week={id:p.id,since:week,done:[],closed:false};
}
export function moreWork(s){
  const b=s.board;
  if(!b.week.closed||!nextProject(s))return false;
  startProject(s,b.week.since);
  return true;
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
  if(s.car&&!b.week.closed&&!b.week.done.length&&activeProject(b).age===1&&nextProject(s)?.age===2&&!b.away&&!b.run){
    startProject(s,b.week.since);
    changed=true;
  }
  return changed;
}
export function purposes(s,k){
  const b=s.board,labels=[];
  if(b.day.offers.includes(k)&&!b.day.done.includes(k))labels.push(request(s,k)[0]);
  const p=activeProject(b),step=p.steps.find(t=>t.kind===k);
  if(step&&!b.week.done.includes(k))labels.push(p.name+' · '+step.title);
  return labels;
}
const thanks={
  timber:['The nets are drying under a new roof.','The first car glides across the soft ground.'],
  flour:['The last loaf goes to the smallest passenger.','At midnight the station smells like a bakery.'],
  ore:['Mara listens. For once she can hear the birds over the wheel.','The spare car rolls out on its own wheels.'],
  rescue:['By dusk the weavers are selling baskets on the quay.','A porter hangs wet boots above the station stove.'],
  survey:['Nia draws the bend in permanent ink.','The walkers reach the station before the train.'],
  repair:['Tess and three children jump on the bridge. It holds.','The night watch fold their flags and go inside.']
};
export const outcome=(s,k)=>thanks[k][ageOf(s)-1];
function credit(s,k,now){
  const b=s.board,{day,week}=homeCalendar(s.almanac.zone,now);
  const labels=purposes(s,k);
  if(b.day.offers.includes(k)&&!b.day.done.includes(k)){
    if(!b.day.done.length)b.favor=true;
    b.day.done.push(k);
    labels.push(outcome(s,k));
    if(day>b.day.since)b.day.since=day;
  }
  if(activeProject(b).steps.some(t=>t.kind===k)&&!b.week.done.includes(k)){
    b.week.done.push(k);
    if(week>b.week.since)b.week.since=week;
  }
  return labels.length?' ✓ '+labels.join(' · '):'';
}
export function dedicate(s,id,now=Date.now()){
  const b=s.board,p=activeProject(b),w=b.week;
  if(w.closed||w.done.length!==p.steps.length)return false;
  if(b.built[p.id]){
    if(id!=='renew')return false;
    b.favor=true;
    note(b,p.name+' renewed. The guild packs a lunch for your next outing.');
  }else{
    const c=p.choices.find(v=>v.id===id);
    if(!c)return false;
    b.built[p.id]=id;
    note(b,p.name+' · '+c.name+'. '+c.detail);
  }
  const {week}=homeCalendar(s.almanac.zone,now);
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
export function deed(s,id,now=Date.now()){
  if(!s.board)return;
  const k=milestones[id]||(id.startsWith('send-')?'survey':id.startsWith('copy')?'repair':null);
  if(!k)return;
  prepareBoard(s,now);
  const result=credit(s,k,now);
  if(result)note(s.board,'Campaign'+result);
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

const stockLimit={flour:24,timber:48,ore:24};
export const resource=(s,k)=>work[k][1]==='ore'&&!s.hauled?'timber':work[k][1];
export function donation(s,k){
  const stock=work[k][1];
  if(!['flour','ore','timber'].includes(k)||!purposes(s,k).length)return false;
  const reserve=!s.landing?{flour:4,timber:8,ore:0}[stock]:stock==='ore'&&!s.third?2:0;
  return s[stock]>=reserve+2;
}
export function give(s,k,now=Date.now()){
  prepareBoard(s,now);
  if(!donation(s,k))return false;
  s[k]-=2;
  note(s.board,'Town stores · −2 '+k+credit(s,k,now));
  return true;
}

export function plan(s,k,h,follow=false){
  const b=s.board,gear=outfit(s),hero=roster(s)[h];
  const trained=hero?.skill||null,bonus=improved(b,k),field=gear.standard===work[k][2];
  const kit={age:ageOf(s),standard:gear.standard,tool:b.tool,specialty:trained,bonus,lunch:b.favor};
  const factors=[
    ['Local knowledge',25],['Role',specialties[h].includes(k)?20:0],
    ['Luck',({mara:6,orin:9,tess:6,pip:12,patrol:4})[h]],
    ['Experience',hero?Math.min(12,hero.level*2):b.xp.patrol.length*8],
    ['Training',trained?6:0],['Standard',field?10:0],
    ['Tool',b.tool===work[k][3]||b.patterns.includes(work[k][3])?10:0],
    ['Civic project',bonus?10:0],['Second clue',follow&&b.hint?10:0]
  ].filter(([,v])=>v);
  return {kit,factors,odds:Math.min(95,factors.reduce((v,[,n])=>v+n,0))};
}
export function reward(b){
  const [,,,tool]=site(b);
  if(!b.tools.includes(tool))return tools[tool][0];
  if(b.lead>=3&&!b.patterns.includes(tool))return tools[tool][0]+' · patrol pattern';
  return 'Packed lunch for your next outing';
}
function discover(s,k){
  const b=s.board;
  if(site(b)){
    b.hint=true;
    return 'Another approach to '+site(b)[1]+' · +10 on the next site search.';
  }
  const order=[0,1,2].map(i=>3*(ageOf(s)-1)+(i+kinds.indexOf(k)+b.seq)%3);
  b.lead=order.find(i=>!b.tools.includes(sites[i][3]))??
    order.find(i=>i>=3&&!b.patterns.includes(sites[i][3]))??order[0];
  return 'A new lead · '+site(b)[1]+'.';
}
function settle(s,task,count,found,now){
  const b=s.board,{kind:k,hero:h,follow}=task,stock=resource(s,k);
  const amount=Math.min(count,stockLimit[stock]-s[stock]);
  s[stock]+=amount;
  const receipts=credit(s,k,now);
  const result=[nameOf(h)+' · '+(amount?'+'+amount+' '+stock:stock+' stores full')+receipts];
  if(!b.xp[h].includes(k)&&b.xp[h].length<3){
    b.xp[h].push(k);
    result.push(h==='patrol'?'Patrol experience +1.':'Field experience +1 XP.');
  }
  if(follow&&site(b)){
    const [,name,,tool]=site(b);
    if(found){
      result.push(name+' · '+reward(b)+'.');
      if(!b.tools.includes(tool)){
        b.tools.push(tool);
        if(!b.tool)b.tool=tool;
      }else if(b.lead>=3&&!b.patterns.includes(tool))b.patterns.push(tool);
      else b.favor=true;
      b.lead=null;b.hint=false;b.source='';
    }
  }else if(found)result.push(discover(s,k));
  const text=result.join(' ');
  note(b,text);
  return text;
}
function legal(s,k,h,follow,send){
  const b=s.board;
  if(!kinds.includes(k)||!leaders(s).includes(h)||(send?b.away:b.run))return false;
  if(b.run?.hero===h||b.away?.hero===h)return false;
  if(follow)return site(b)?.[0]===k&&!b.run?.follow&&!b.away?.follow;
  if(send&&(!purposes(s,k).length||b.run?.kind===k))return false;
  return true;
}
export function dispatch(s,k,h,follow=false,now=Date.now()){
  prepareBoard(s,now);
  if(!legal(s,k,h,follow,true))return false;
  const odds=plan(s,k,h,follow).odds;
  if(follow)s.board.hint=false;
  s.board.away={kind:k,hero:h,follow,odds,roll:1+Math.floor(seed(s)*100/4294967296)};
  return true;
}
export function report(s,now=Date.now()){
  const b=s.board,a=b.away;
  if(!a)return false;
  prepareBoard(s,now);
  b.away=null;
  const found=a.roll<=a.odds;
  const missed=a.follow&&!found;
  const text=missed?'No way through. The site stays marked. Retry or lead the way for guaranteed recovery.':settle(s,a,1,found,now);
  if(missed)note(b,nameOf(a)+' · '+text);
  const outcome=found?'Found the trail.':missed?'The crew turned back.':'The main job is safe. The search came up short.';
  return {title:nameOf(a)+' returns',body:'Rolled '+a.roll+' against '+a.odds+'% · '+outcome,text,kind:a.kind};
}
export function leave(s,k,h,follow=false,now=Date.now()){
  prepareBoard(s,now);
  if(!legal(s,k,h,follow,false))return false;
  const b=s.board,{kit}=plan(s,k,h);
  b.run={...createRun(seed(s),k,kit),hero:h,follow};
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
  return {title,body,text:settle(s,r,r.yield,r.follow||r.find,now),kind:r.kind};
}
