// A tabletop rehearsal. The only state that advances here belongs to the
// open desk. Preserve all live bookings, inventory and signed choices.
import {busy,assignment,crewIds,crewName,canWork,seats,jobsText,person} from './company.js?v=54';
import {houseIds} from './guild-charters.js?v=51';
import {chapterOf,chapterSquads,houseName,reliefCrew} from './guild-command.js?v=54';
import {standingQueue,standingReceipt} from './standing.js?v=52';
import {mandatePlan,heldSupport} from './mandates.js?v=54';
import {methodCover,graduateCover} from './methods.js?v=54';
import {agreementKey} from './agreement.js?v=54';

export const flightOpen=s=>!!s.age?.results?.cSignature||!!s.age?.results?.cStation;
export const titles={passage:'Public passage',freight:'Common freight'};
export const airName=c=>crewName(c)||'Model airship';
export const flyable=s=>crewIds(s).filter(c=>canWork(s,c));
export function startFlight(s){
  const free=flyable(s),r=s.age.results;
  return {team:free.at(-1)||null,lane:'ridge',line:'saved',storm:true,guideBusy:true,
    transferUsed:false,callOffice:false,
    path:r.cStation?.dedication==='freight'?'freight':'passage'};
}

// Each service keeps its existing booking. The post answers a question.
// A graduate can take one practiced job. Both leave the landing to you.
export function timetable({lane,storm,guideBusy,transferUsed},path,signal,cover=null){
  const direct=lane==='ridge'&&!storm,passage=path==='passage',orders=[];
  if(direct)return {direct,orders,cover:null};
  if(signal!=='both'&&signal!==(passage?'school':'yard'))orders.push('runner');
  const duty=passage?guideBusy&&'watch':transferUsed&&'porter';
  if(duty&&!cover)orders.push(duty);
  return {direct,orders,cover:duty?cover:null};
}
const members=(s,c)=>c?seats(s,c):[];
const host=(s,r)=>r.team||assignment(s,r.member);
// Resolve deputies and held help first. The agreement may supply one
// outstanding job, never a signal line, new booking or replacement landing.
function officeJob(agreement,orders){
  if(agreement==='seasonal')return orders.length===2?orders[1]:null;
  const job={ironfall:'porter',larkspur:'watch',shared:'runner'}[agreement];
  return orders.includes(job)?job:null;
}
function deputy(s,path,away,held){
  const kinds=path==='passage'?['rescue','survey']:['repair'];
  for(const r of held){
    if(away.includes(host(s,r))||busy(s,r.member)||r.kind==='survey'||
        s.board.service.operations?.squads?.[r.team]==='reserve')continue;
    if(r.team&&(!canWork(s,r.team)||!members(s,r.team).includes(r.member)))continue;
    if(kinds.includes(r.kind))return r;
  }
  const blocked=away.concat(held.map(r=>host(s,r)||r.member));
  const ok=r=>r&&!blocked.includes(r.team)&&!busy(s,r.member)&&
    !blocked.some(c=>members(s,c).includes(r.member));
  for(const method of [graduateCover,methodCover])for(const kind of kinds)for(const h of houseIds(s)){
    const r=method(s,h,kind,blocked);
    if(ok(r))return r;
  }
  return null;
}

// Do not replace a pending ground party or a saved Wisp report. An
// unavailable squad is excluded separately for this rehearsal only.
function atHome(s,team){
  const absent=team?[team]:[],held=heldSupport(s);
  const plan=mandatePlan(s,absent);
  const ledger=standingReceipt(s);
  const winner=ledger||plan.winner;
  const blocked=winner?.crew?[...absent,winner.crew]:absent;
  const impacts=[];
  if(team){
    const home=chapterOf(s,team);
    const free=chapterSquads(s,home).filter(id=>id!==team&&canWork(s,id));
    impacts.push(houseName(s,home)+' · '+(free.length?free.map(crewName).join(', ')+(free.length>1?' remain':' remains')+' at home.':
      'No free squad here. A local party can take the long road.'));
    const before=mandatePlan(s);
    if(before.winner?.crew===team&&!ledger&&before.winner.kind!==winner?.kind){
      impacts.push(jobsText[before.winner.kind]+' loses the priority crew. The request stays open.');
    }
    for(const job of before.work.filter(r=>host(s,r)===team)){
      const after=plan.work.find(r=>r.house===job.house);
      impacts.push(job.title+' → '+(after?(after.team?crewName(after.team):person(after.member))+' · '+after.title:'waits for cover.'));
    }
    for(const row of held.filter(r=>host(s,r)===team))impacts.push('Left behind · '+row.title+' needs its crew.');
    const order=standingQueue(s).find(o=>!o.parked&&o.hero===team);
    if(order){
      // Check standing cover even on a board which has already paid.
      const cover=reliefCrew(s,team,order.kind,absent);
      impacts.push(jobsText[order.kind]+' route · '+(cover&&!busy(s,cover)?
        crewName(cover)+' can cover the next request.':'No automatic substitute while away.'));
    }
  }
  if(winner)impacts.push((ledger?'Already covered':'Daily priority')+' · '+crewName(winner.crew)+' · '+jobsText[winner.kind]+'.');
  return {blocked,held,impacts,work:plan.work};
}
export function flightPlan(s,f){
  const {cContract,cHandoff,cStation,exchange}=s.age.results;
  const agreement=agreementKey(exchange?.office);
  const {blocked,held,impacts,work}=atHome(s,f.team);
  const stored=cHandoff?.line||'runner';
  const signal=f.line&&f.line!=='saved'?f.line:stored;
  const schedule=path=>{
    const duty=timetable(f,path,signal,deputy(s,path,blocked,held));
    duty.offer=officeJob(agreement,duty.orders);
    if(f.callOffice&&duty.offer){
      duty.assisted=duty.offer;
      duty.orders=duty.orders.filter(id=>id!==duty.assisted);
    }
    if(duty.cover){
      const c=duty.cover;
      const post=host(s,c);
      const displaced=work.find(w=>(w.member===c.member||post&&host(s,w)===post)&&w.title!==c.title);
      if(displaced)duty.paused=displaced.title;
    }
    return duty;
  };
  return {...f,signal,stored,impacts,agreement,office:agreement?exchange.office:null,train:cContract?.train,signed:cStation?.dedication,
    names:members(s,f.team).map(person),passage:schedule('passage'),freight:schedule('freight')};
}

export const orders={
  runner:['Send a runner','Carry the signed list up the steps.'],
  watch:['Change the watch','A local keeper relieves the guide. The guide can board.'],
  porter:['Send a porter','Carry the dismantled winch up the trail. Leave the lift booked.']
};
export const coverName=r=>(r.team?crewName(r.team)+' · ':'')+person(r.member)+(r.founder?' (for '+person(r.founder)+')':'');
export function launch(p){
  return {...p,stage:p[p.path].orders.length?'ground':'approach',pending:p[p.path].orders.slice(),
    landed:false,attempts:0,note:'',safe:false};
}
export const approach=f=>f[f.path].direct?'ridge':f.path==='passage'?'flags':'anchor';
export function landing(f){
  const type=approach(f),sign=f.storm?1:-1;
  const options=(labels,right)=>labels.map((label,i)=>({id:'mark'+i,label,correct:i===right}));
  if(type==='flags'){
    const middle=f.train==='freight'?2:4;
    return {title:'Read the landing flags',type,
      line:'Flags stand at '+(middle-1)+' and '+(middle+1)+'. Touch down halfway between them. The wind will push you one mark '+(sign>0?'right':'left')+'.',
      ask:'Where should the pilot aim?',choices:options(['1','2','3','4','5'],middle-sign-1),
      miss:'The basket swings wide. Aim one mark upwind of the midpoint.'};
  }
  if(type==='ridge'){
    const low=f.train==='freight'?3:2;
    return {title:'The quiet layer',type,line:'Cable tips reach band '+low+'. Cloud starts at band '+(low+2)+'. Keep clear of both.',
      ask:'Pick an altitude for the crossing.',choices:options(['1','2','3','4','5'],low),
      miss:'The lookout calls a halt. Fly above the cables and below the cloud.'};
  }
  const load=f.storm?7:4;
  if(f.anchor)return {title:'Test the brake',type,line:'Pull reads '+(load+3)+'. Release until it reads '+load+'. Below that, the cable slips.',
    ask:'How many teeth do you release?',choices:options(['1','2','3','4','5'],2),
    miss:'The safety catch holds. Subtract the required load from the reading.'};
  return {title:'Set the storm winch',type,line:'The cable pulls '+load+' tons. The split post is cracked. Leave the stronger sound anchor for the rescue boat if you can.',
    ask:'Choose the lightest safe anchor.',choices:options(['Jetty · 5 t','Pier · 8 t','Split post · 9 t'],f.storm?1:0),
    miss:f.storm?'The jetty buckles under seven tons. The split post cannot take a load.':'Leave the pier available for the rescue boat. The jetty can take this load.'};
}
export function closeOptions(f){
  if(approach(f)==='ridge')return [
    ['rail','Return by rail','The airship stays at the refuge for the next launch.'],
    ['fly','Fly the crew home','Pack the sail at High Station. Keep the railway free.']
  ];
  if(f.path==='passage')return [
    ['guide','Bring the guide home','A keeper takes the flags until the next crossing.'],
    ['relieve','Change at the refuge','The guide volunteers for one shift. A relief party takes the return run.']
  ];
  return [
    ['crane','Book the winch home','The return load takes the dismantled rig back to the yard.'],
    ['replace','Lend it to the refuge','The refuge accepts the loan. The yard agrees to send a replacement.']
  ];
}
export function advanceFlight(f,action){
  if(f.stage==='ground'&&f.pending.includes(action)){
    f.note=orders[action][1];
    f.pending=f.pending.filter(id=>id!==action);
    if(!f.pending.length)f.stage='approach';
    return true;
  }
  if(f.stage==='approach'){
    if(action==='escort'&&f.attempts&&!f.safe){
      f.safe=true;f.note='The escort delivered the medicine safely by trail. Finish the landing drill with an empty basket.';
      return true;
    }
    const target=landing(f),choice=target.choices.find(c=>c.id===action);
    if(!choice)return false;
    if(!choice.correct){f.note=target.miss;f.attempts++;return true}
    f.note='';
    if(target.type==='anchor'&&!f.anchor)f.anchor=true;
    else {f.stage='return';f.landed=true}
    return true;
  }
  if(f.stage==='return'){
    const end=closeOptions(f).find(([id])=>id===action);
    if(end){f.note=end[2];f.stage='complete';return true}
  }
  return false;
}
