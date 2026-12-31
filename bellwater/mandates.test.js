import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {connectionIds} from './connection.js';
import {route} from './industry.js';
import {crewIds,register,people,hire,seats,arrange,jobs} from './company.js';
const now=Date.UTC(2026,5,3,10);
function town(stop='cStation'){
  const s=fresh(now,25);
  s.almanac.zone='UTC';
  for(const k of 'oak loaves keeper saw work mill teach cast haul send-pip power ring people'.split(' '))
    assert.ok(move(s,k,now),k);
  for(const k of ['reedbank','forge','survey',...route,...connectionIds]){
    s.age.results[k]={};
    if(k===stop)break;
  }
  for(const id of Object.keys(people))hire(s,id);
  prepareBoard(s,now);
  const roster=register(s);
  for(const [i,team] of crewIds(s).entries()){
    for(const member of roster.slice(2*i,2*i+2))assert.ok(arrange(s,team,member,'add'));
    assert.equal(seats(s,team).length,2);
  }
  return s;
}
function storage(t){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),bank=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)
  }});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage});
  return s=>{assert.ok(saveTown(s));return loadTown(now)};
}
function staffed(){
  const s=town();
  for(const h of register(s))s.company.fields[h]=63;
  for(const k of jobs)s.board.best['1-'+k]=4;
  return s;
}
import {elapse} from './campaign.js';
import {prepareBoard,readBoard,packBoard,leave,dispatch,step,changeStanding} from './board.js';
import {actions} from './wisp.js';
import {operationShift} from './service.js';
import {operations,setOperation} from './operations.js';
import {writeStanding,standingReceipt,standingOrders} from './standing.js';
import {postSquad} from './guild-command.js';
import {teachMethod,signMethod} from './methods.js';
import {priorityPreview} from './mandate-ui.js';
import {schoolQuestion,schoolStop,toggleWatches,mandatePlan,heldSupport,releaseSupport,mandateScene,readMandates,commission,fitRig,aids} from './mandates.js';

const day=86400000;
const orders=['timber','ore','rescue','repair'].map((kind,i)=>({kind,hero:['crewRiver','crewRail','crewPost','crewRidge'][i]}));
function enable(s,offers=['flour','survey','timber'],rows=orders){
  writeStanding(s.board,rows);
  s.board.day={since:'2026-06-03',offers,done:[]};
  assert.ok(toggleWatches(s,true));
}
const reload=s=>s.board=readBoard(JSON.parse(JSON.stringify(s.board.run?packBoard(s.board):s.board)));
const goods=s=>[s.timber,s.ore,s.flour,s.works?.parts,s.works?.kits];
const boards=[['flour','repair'],['survey','rescue'],['timber','ore']].reduce((a,b)=>a.flatMap(row=>b.map(k=>[...row,k])),[[]]);
test('Eight boards, both priorities, before or after the real receipt. No second request or shared rewards',()=>{
  let held=0,remote=0;
  for(const offers of boards)for(const reversed of [false,true])for(const paid of [true,false]){
    const s=staffed();
    enable(s,offers,reversed?[orders[2],orders[3],orders[0],orders[1]]:orders);
    if(paid)prepareBoard(s,now);
    const b=s.board,snapshot=structuredClone(s);
    const {winner,work}=mandatePlan(s,[],now);
    priorityPreview(s,[...orders].reverse());
    assert.deepEqual(s,snapshot);
    assert.equal(new Set([winner.crew,...work.map(r=>r.team)]).size,work.length+1);
    assert.ok(operationShift(s,now));
    assert.deepEqual(goods(s),goods(snapshot));
    assert.deepEqual(s.company,snapshot.company);
    for(const k of ['day','week','xp','best','lead','tip','seq'])assert.deepEqual(b[k],snapshot.board[k]);
    assert.deepEqual(heldSupport(s).map(a=>a.kind),work.filter(r=>!r.service).map(a=>a.kind));
    assert.ok(!operationShift(s,now+3600000));
    if(!reversed&&!paid)held+=heldSupport(s).length;
    if(reversed&&!paid)remote+=heldSupport(s).filter(a=>['rescue','repair'].includes(a.kind)).length;
    prepareBoard(s,now);
    assert.equal(standingReceipt(s).crew,winner.crew);
    assert.ok(changeStanding(s,reversed?'crewRail':'crewPost','first',now));
    reload(s);
    assert.equal(s.board.day.done.length,1);
    assert.equal(standingReceipt(s).crew,winner.crew);
    assert.ok(!operationShift(s,now));
  }
  assert.deepEqual([held,remote],[24,10]);
});

test('Three held places, 42 services per post, one shift after a gap and no background payout',()=>{
  const s=staffed();
  enable(s);
  const saved=structuredClone(s),stock=goods(s);
  for(let i=0;i<43;i++){
    assert.ok(operationShift(s,now+i*day));
    assert.equal(heldSupport(s).length,3);
    assert.equal(operationShift(s,now+i*day),false);
    reload(s);
  }
  assert.deepEqual(stock,goods(s));
  assert.deepEqual(s.company,saved.company);
  assert.deepEqual(s.board.day.done,[]);
  assert.equal(s.board.service.watchLog.length,2);
  for(const h of ['home','crossing','high'])assert.ok(mandateScene(s,h));
  assert.ok(mandateScene(s,'crossing').letter);
  const unplayed=structuredClone(saved);
  delete unplayed.board.service.mandates;
  for(const t of [saved,unplayed])elapse(t,now+42*day);
  assert.deepEqual(goods(saved),goods(unplayed));
  assert.equal(saved.board.service.watchLog.length,1);
  assert.equal(saved.board.service.watchLog[0].day,'2026-07-15');
  assert.equal(heldSupport(saved).length,3);
  assert.equal(mandateScene(saved,'crossing'),null);
});

test('Each led preparation takes one stop and survives packing, even beside a town relay',()=>{
  for(const kind of jobs.filter(k=>k!=='survey')){
    const s=staffed();
    s.borough.valleyVote='relays';
    enable(s,['survey'],[{hero:'crewRiver',kind}]);
    assert.ok(operationShift(s,now));
    assert.ok(heldSupport(s).some(a=>a.kind===kind));
    const copy=structuredClone(s);
    assert.ok(leave(copy,kind,'mara',false,now));
    assert.equal(copy.board.run.kit.trailAid,'relays');
    assert.equal(heldSupport(copy).length,1);
    assert.ok(leave(s,kind,'mara',false,now,null,true));
    reload(s);
    assert.equal(heldSupport(s).length,0);
    const r=s.board.run;
    assert.equal(r.kit.trailAid,aids[kind][1]);
    const stop=actions(r).find(a=>r.nodes[a.node]?.type==='cargo');
    assert.ok(step(s,stop.id,now));
    assert.ok(step(s,'assist',now));
    reload(s);
    assert.equal(s.board.run.kit.trailAid,aids[kind][1]);
    assert.equal(s.board.run.load,kind==='flour'?0:1);
    assert.ok(!actions(s.board.run).some(a=>a.id==='assist'));
    assert.equal(operationShift(s,now),false);
  }
});
test('Survey uses the same notes, tip priority and single dispatch. Shelters can be released',()=>{
  const s=staffed();
  enable(s,['timber'],[{hero:'crewRiver',kind:'survey'},{hero:'crewPost',kind:'flour'}]);
  assert.ok(operationShift(s,now));
  assert.equal(operations(s).notes,'survey');
  assert.equal(operations(s).rest,'flour');
  assert.ok(releaseSupport(s,'crossing'));
  assert.equal(operations(s).rest,undefined);
  const copy=structuredClone(s);
  copy.board.tip=true;
  assert.ok(dispatch(copy,'survey','mara',false,now));
  assert.equal(heldSupport(copy).length,1);
  assert.ok(dispatch(s,'survey','mara',false,now));
  assert.equal(heldSupport(s).length,0);
  assert.ok(!dispatch(s,'survey','pip',false,now));
  assert.equal(operations(s).notes,undefined);
});

test('An old town retains trips, roster, standing priority and a completed shift when opting in',t=>{
  const restore=storage(t);
  const s=staffed();
  assert.ok(setOperation(s,'home','balanced'));
  assert.ok(setOperation(s,'crewRail','reserve'));
  assert.ok(operationShift(s,now));
  assert.ok(leave(s,'timber','mara',false,now));
  assert.ok(dispatch(s,'repair','crewRidge',false,now));
  writeStanding(s.board,orders);
  const old=restore(s);
  assert.equal(old.board.service.mandates,undefined);
  assert.ok(toggleWatches(old,true));
  assert.equal(operationShift(old,now),false);
  const loaded=restore(old);
  assert.deepEqual(standingOrders(loaded),orders);
  assert.deepEqual(loaded.company.teams,old.company.teams);
  assert.deepEqual(loaded.board.run,old.board.run);
  assert.deepEqual(loaded.board.away,old.board.away);
  assert.ok(loaded.board.run&&loaded.board.away);
  assert.deepEqual(operations(loaded).posts,{home:'balanced'});
  assert.equal(operations(loaded).squads.crewRail,'reserve');
  assert.ok(loaded.board.service.mandates.enabled);
  assert.equal(toggleWatches(town('pass'),true),false);
});
test('A proven second squad can take over a familiar assignment. An untrained replacement cannot',()=>{
  const s=staffed();
  enable(s);
  assert.ok(teachMethod(s,'crossing','rescue','crewPost',seats(s,'crewPost')[0]));
  assert.ok(signMethod(s,'crossing','rescue','crewWatch',seats(s,'crewWatch')[0],now));
  assert.ok(postSquad(s,'crewWatch','crossing'));
  const cover=()=>mandatePlan(s,['crewPost'],now).work.find(a=>a.house==='crossing');
  const r=cover();
  assert.ok(r.method&&!r.service);
  assert.equal(r.team,'crewWatch');
  assert.equal(r.kind,'rescue');
  for(const id of seats(s,'crewWatch'))s.company.fields[id]=0;
  assert.ok(!cover()?.method);
  assert.ok(setOperation(s,'crewWatch','reserve'));
  assert.equal(cover(),undefined);
});
test('A workshop commission consumes exactly one confirmed fitting across the guild',()=>{
  for(const [h,kind,stock] of [['home','timber','kits'],['high','repair','parts']]){
    const s=staffed();
    enable(s);
    s.works={parts:2,kits:2};
    assert.equal(commission(s,h).stock,stock);
    assert.ok(!fitRig(s,h,'ore',now));
    assert.equal(s.works[stock],2);
    assert.ok(fitRig(s,h,kind,now));
    reload(s);
    assert.equal(s.works[stock],1);
    assert.ok(heldSupport(s)[0].rig);
    assert.ok(!fitRig(s,h==='home'?'high':'home',h==='home'?'repair':'timber',now));
    assert.ok(releaseSupport(s,h));
    assert.equal(s.works[stock],1);
    assert.equal(heldSupport(s).length,0);
  }
});
test('Invalid house, duplicate aid, unknown member and bad date cannot supply a trip',()=>{
  const a={team:'crewRiver',member:'rue',day:'2026-06-03',kind:'timber'};
  const v=readMandates({enabled:true,held:{home:a,crossing:a,high:{...a,member:'x'},phantom:a},scenes:{home:{...a,day:'bad'}}});
  assert.deepEqual(Object.keys(v.held),['home']);
  assert.deepEqual(v.scenes,{});
});

test('The school invitation waits for a decision and the chosen landing persists with the letter',()=>{
  const s=staffed();
  enable(s,['flour','rescue','timber'],[]);
  assert.ok(!schoolQuestion(s));
  operationShift(s,now);
  reload(s);
  assert.ok(schoolQuestion(s));
  operationShift(s,now+42*day);
  assert.ok(schoolQuestion(s));
  assert.ok(schoolStop(s,'boatyard'));
  assert.ok(!schoolStop(s,'steps'));
  reload(s);
  assert.equal(mandateScene(s,'crossing').stop,'boatyard');
  assert.ok(!schoolQuestion(s));
});
test('An earlier, unrelated shelter or set of notes cannot consume the new fitting',()=>{
  for(const mode of ['notes','rest']){
    const s=staffed();
    enable(s,['flour','survey','timber']);
    Object.assign(operations(s),{[mode]:'ore',camp:'2026-06-02',chart:'2026-06-02'});
    assert.ok(operationShift(s,now));
    s.board.day.offers=['timber','rescue','ore'];
    if(mode==='notes')assert.ok(dispatch(s,'ore','mara',false,now));
    else assert.ok(leave(s,'ore','mara',false,now));
    assert.equal(heldSupport(s).find(r=>r.kind==='ore').title,'Trolley brake shoe');
  }
});
