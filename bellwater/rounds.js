// One invitation at a time. The person at home has already done their share.
// A field follow-up changes the scene and guild record, never the economy.
import {currentAge} from './campaign-age.js?v=32';
import {jobs,people,recorded,jobsText} from './company.js?v=54';
import {hallTradition,isTradition,traditions} from './traditions.js?v=54';
import {forecast,skies} from './weather.js';
import {peoples,relations} from './neighbors.js?v=54';

export const quarters={mill:'Mill Row',quay:'Bellwater Quay',foundry:'Foundry Bank',station:'Station Quarter',exchange:'Exchange'};
const sheet=(id,age,place,tradition,kinds,kind,title,line,ask,ending,guest='',when)=>({
  id,age,place,tradition,kinds,kind,title,line,ask,ending,guest,when
});
export const rounds=[
  sheet('beach',1,'quay','lantern',['survey','rescue'],'rescue','Footprints at low water',
    'A line of tiny footprints stops at the old ferry chain. The children are safe on the bank.',
    'Guide their little model ferry home before the current takes it.','One plank is signed by every child on the quay.'),
  sheet('willow',1,'mill','compass',['timber','survey'],'survey','The willow walk',
    'Fresh stakes mark the path Nia takes to the water.','Follow the tracks past the fishing stone.',
    'The map now shows where a child can see the first bend.'),
  sheet('pitch',1,'quay','anvil',['repair','timber'],'repair','A hinge that sings',
    'Someone found a way to tune the boat shed hinge.','Carry the tune to the other door.',
    'The two doors sing the first notes of the ferry call.'),
  sheet('loaves',1,'mill','table',['flour','timber'],'flour','One more place',
    'There is a spare stool beside the bakehouse oven.','Bring meal for the first visitor.',
    'The new stool is still warm when the next family comes in.'),
  sheet('lamp',1,'quay','lantern',['rescue','repair'],'timber','The pilot’s low light',
    'Sella has shown the children how far below the fog to hang a lamp.','Put a low bracket at the ferry steps.',
    'From a skiff the lantern appears to float on the mist.','tide'),
  sheet('seeds',1,'mill','table',['flour','survey'],'survey','An orchard in a pocket',
    'Osa has folded six seeds into a scrap of Nia’s map.','Choose a sunny bend for a trial row.',
    'A brass tag names both towns in the same hand.','orchard'),
  sheet('spare',1,'foundry','anvil',['ore','repair'],'ore','The apprentice’s mould',
    'Fen has shown the late shift how to make the smallest hinge.','Find iron for its matching half.',
    'The hinge goes on a box of tools for the next apprentice.','',s=>s.taught),
  sheet('prints',1,'quay','compass',['survey','rescue'],'timber','Claw marks on the dock',
    'Pipkin has scratched a ladder of tide marks on the post.','Find a board long enough to copy them.',
    'A child adds the height of Pipkin’s hat.','',s=>s.ending==='keeper'),
  sheet('platform',2,'station','lantern',['rescue','survey'],'rescue','The last connection',
    'The porter has counted the passengers twice. One violin is still on the mountain.','Escort the instrument down in a dry case.',
    'The whole platform hears the first rehearsal.'),
  sheet('warm',2,'foundry','table',['timber','flour'],'flour','A warm bench at midnight',
    'The night watch has found a warm patch by the pipe.','Bring flour for a batch of hand pies.',
    'The kitchen puts the night crew’s names on the first tray.'),
  sheet('relay',2,'foundry','anvil',['repair','ore'],'repair','A governor for the handcart',
    'Brin has lent the apprentices a brake the size of an apple.','Fit it on the steep approach.',
    'The cart stops beside a chalk line without spilling a drop.','ironfall'),
  sheet('cliff',2,'station','compass',['survey','timber'],'survey','A lesson in the window',
    'Iven has marked the shape of a peak on the carriage glass.','Find a second sight line from the ridge.',
    'The two drawings line up just as the train leaves the platform.','larkspur'),
  sheet('glass',2,'foundry','table',['repair','flour'],'timber','The warm seed room',
    'The first seedlings are leaning toward the same pane.','Bring wood for a turning shelf.',
    'There are small leaves in every row now.','',s=>s.age.results.yard?.civic==='glass'),
  sheet('bath',2,'foundry','lantern',['repair','ore'],'ore','The late whistle',
    'The bath attendants need a call the night crew can hear over the works.','Find a narrow strip of brass for the whistle.',
    'A soft note crosses the works as the water warms.','',s=>s.age.results.yard?.civic==='baths'),
  sheet('hands',3,'exchange','lantern',['rescue','repair'],'rescue','A boat with two flags',
    'Sella and the quay watch disagree about the hand signal for a safe landing.','Run a drill with both crews aboard.',
    'Both flags drop together on the first try.','tide'),
  sheet('brass',3,'exchange','anvil',['ore','repair'],'ore','A vise for both gauges',
    'Brin has left two tools on the table, each threaded the other way.','Find a sleeve that fits both.',
    'The same apprentice now signs for both workshops.','ironfall'),
  sheet('stamp',3,'exchange','compass',['survey','rescue'],'survey','Two towns called Home',
    'Iven’s pupils have each sent a letter addressed only to “Home.”','Trace each route from the stamp on the back.',
    'Both replies arrive on the same train.','larkspur'),
  sheet('pears',3,'exchange','table',['timber','flour'],'flour','An exchange of recipes',
    'Osa’s pear tart has earned a place in both station kitchens.','Carry the flour that makes the crust hold on a moving train.',
    'The cooks split the first slice across the timetable.','orchard'),
  sheet('seat',3,'exchange','lantern',['rescue','survey'],'repair','A traveler’s first transfer',
    'A blind passenger has shown the station agent where the handrail ends.','Extend it to the passenger shelter.',
    'A tap on the new rail carries all the way to the waiting room.','',s=>s.age.results.cStation?.dedication==='passage'),
  sheet('seals',3,'exchange','anvil',['timber','ore'],'timber','The crate with two seals',
    'Both freight offices have signed a load of tools for the uplands.','Cut a cradle that will fit either wagon.',
    'The crate changes trains unopened for the first time.','',s=>s.age.results.cStation?.dedication==='freight')
];
const find=id=>rounds.find(row=>row.id===id);
export const isRound=id=>!!find(id);
export const roundTitle=id=>find(id)?.title;
const get=s=>s.board?.service?.rounds;
const validMember=h=>typeof h==='string'&&Object.hasOwn(people,h);
const stamp=k=>1<<jobs.indexOf(k);
export const marked=(s,job,k)=>!!(get(s)?.marks?.[job.tradition]&stamp(k));
export function readRounds(raw){
  if(!raw||!Array.isArray(raw.log))return;
  const log=[];
  for(const row of raw.log.slice(0,4)){
    const t=find(row?.id);
    if(!t||!validMember(row.member)||!t.kinds.includes(row.skill)||typeof row.sky!=='string'||!Object.hasOwn(skies,row.sky))continue;
    const entry={id:t.id,member:row.member,skill:row.skill,sky:row.sky};
    if(row.master===true)entry.master=true;
    if(row.answer===t.kind||isTradition(row.via)&&traditions[row.via].jobs.includes(row.answer)){
      entry.answer=row.answer;
      if(isTradition(row.via)&&traditions[row.via].jobs.includes(row.answer))entry.via=row.via;
    }else if(row.passed===true)entry.passed=true;
    log.push(entry);
  }
  if(!log.length)return;
  const marks={};
  for(const key in traditions)if(Number.isInteger(raw.marks?.[key])&&raw.marks[key]>0)marks[key]=raw.marks[key]&63;
  const record={log,marks,turn:Number.isInteger(raw.turn)&&raw.turn>=0?raw.turn%4096:0};
  const current=log.find(r=>r.id===raw.open&&!r.answer&&!r.passed);
  if(current)record.open=current.id;
  return record;
}
const skiesAtWork={
  sun:'In clear weather the guild takes the long way past the docks.',
  mist:'In the mist the watch passes its message by bell.',
  rain:'The work moves under a striped awning out of the rain.',
  snow:'The first footprints in the snow lead straight to the hearth.'
};
function describe(e){
  if(!e)return null;
  const t=find(e.id);
  if(!t)return null;
  const visitor=t.guest?peoples[t.guest].voice:'';
  return {...t,...e,guest:visitor,kind:t.kind,weather:skiesAtWork[e.sky],
    line:e.answer?(e.via?traditions[e.via].approach+' ':'')+t.ending:t.line,role:jobsText[e.skill]+(e.master?' · Practiced':' · Trade')};
}
export const latestRound=s=>describe(get(s)?.log[0]);
export const roundHistory=s=>(get(s)?.log||[]).map(describe);
export const openCall=s=>{
  const r=get(s);
  return r?.open?describe(r.log.find(e=>e.id===r.open&&!e.answer&&!e.passed)):null;
};
// The banner changes the approach, never the reward. Always leave the
// original kind available. A party in the field holds the current banner.
export function callOptions(s){
  const call=openCall(s);
  if(!call)return [];
  const t=hallTradition(s);
  const alt=t?.jobs.find(k=>k!==call.kind&&(k!=='ore'||s.hauled));
  return [call.kind,...(alt?[alt]:[])];
}
export function matchesCall(s,k,send=false){
  return (!send||!s.board?.day?.callSent)&&callOptions(s).includes(k);
}
export function roundOffers(s,now){
  const v=s.board.service,ledger=v.rounds,count=ledger?.turn||0,age=currentAge(s);
  if(!s.wheel||!s.company?.enlisted?.length||
    !(Object.keys(s.board.built||{}).length||Object.keys(v.stories?.book||{}).length||v.finds?.length))return [];
  const date=s.board.day?.since,sky=forecast(s,now);
  const list=rounds.filter(t=>t.age<=age&&(!t.guest||relations(s,t.guest).known)&&(!t.when||t.when(s))&&
    (t.kind!=='ore'||s.hauled)&&t.id!==ledger?.open);
  const old=ledger?.log.slice(0,3)||[],dateNo=Math.floor(Date.parse(date)/86400000)||0;
  // A regular guest gains a place in the rotation without monopolizing
  // the hall. Every fourth round also draws from the older districts.
  const returnVisit=age>1&&count%4===3;
  const preference={neighbor:t=>!!t.guest,discovery:t=>t.tradition==='compass',
    town:t=>!t.guest,school:t=>t.tradition==='anvil'}[v.policy];
  const rank=(t,i)=>Number(old.some(e=>e.id===t.id))*1000+Number(old[0]?.id===t.id)*500+
    (preference&&!preference(t)?90:0)+(returnVisit?t.age===age:t.age!==age)*20+
    (t.guest&&relations(s,t.guest).familiar?-2:0)+((i+dateNo+s.seed+count*7)>>>0)%list.length;
  return list.map((t,i)=>({...t,sky,rank:rank(t,i)})).sort((a,b)=>a.rank-b.rank);
}
export function takeRound(s,{job,member,kind},invite=true){
  const v=s.board.service,ledger=v.rounds??={log:[],marks:{},turn:0};
  const row={id:job.id,member,skill:kind,sky:job.sky};
  if(recorded(s.company.fields[member]).includes(kind))row.master=true;
  ledger.turn=(ledger.turn+1)%4096;
  ledger.marks[job.tradition]=(ledger.marks[job.tradition]||0)|stamp(kind);
  // An unclaimed invitation is kept indefinitely. Subsequent local work
  // continues in the background without adding a queue of new calls.
  ledger.log.splice(invite?0:1,0,row);
  if(!ledger.open&&invite)ledger.open=row.id;
  if(ledger.log.length>4){
    const last=ledger.log[4];
    ledger.log.splice(last.id===ledger.open&&!last.answer&&!last.passed?3:4,1);
  }
  return true;
}
export function finishCall(s,k){
  const r=get(s),call=openCall(s);
  if(!call||!matchesCall(s,k))return '';
  const [e]=r.log.splice(r.log.findIndex(item=>item.id===r.open&&!item.answer&&!item.passed),1);
  // A long-pending invitation may have reached the last line. Put the
  // answer at the front before another service can displace it.
  r.log.unshift(e);
  e.answer=k;
  const t=hallTradition(s);
  if(k!==call.kind&&t)e.via=t.id;
  delete r.open;
  return 'Guild call · '+call.title+' · '+(e.via?t.approach+' ':'')+call.ending;
}
export function passCall(s){
  const call=openCall(s);
  if(!call||[s.board.away,s.board.run].some(trip=>trip&&matchesCall(s,trip.kind)))return false;
  const r=get(s);
  r.log.find(e=>e.id===call.id&&!e.answer&&!e.passed).passed=true;
  delete r.open;
  return true;
}
