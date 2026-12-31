import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {connectionIds} from './connection.js';
import {route} from './industry.js';
import {crewIds,crewName,seats,arrange,register,people,hire,busy,jobs,readCompany} from './company.js';
import {setDoctrine,setStoryCrew,storyCaptain} from './doctrines.js';
import {prepareBoard,leave,step,dispatch,report,lastField,setRoutine,plan,routineCrew,homePreview} from './board.js';
import {activityPlan,toggleActivity} from './activity-plan.js';
import {servicePlan} from './service.js';
import {pinPreview} from './pin-preview.js';
import {standingLessons} from './crew-orders.js';
import {lastClass} from './mentoring.js';
import {directChapter,postSquad,reliefCrew} from './guild-command.js';
import {manageSquad,refreshSquads,staffing} from './squad-management.js';
import {actions} from './wisp.js';
import {fieldStats,totals} from './playtime.js';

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
function finish(s){
  let receipt;
  for(let n=0;n<22&&s.board.run;n++){
    const choice=actions(s.board.run).find(a=>!a.disabled);
    receipt=step(s,choice.id,now);
    assert.ok(receipt);
  }
  assert.ok(!s.board.run);
  return receipt;
}

test('An older two-crew save opens earned charters without seating, enlisting or retasking anyone',t=>{
  const reload=storage(t);
  for(const [stop,size] of [['pass',3],['cStation',6]]){
    let s=town(stop);
    s.company=readCompany({
      enlisted:['rue','noll','sol','fen','ida','ivo','jo','vela'],
      teams:{crewRiver:['rue','mara','noll','orin'],crewRail:['jo','ida','tess','pip']},
      pins:['sol','mara'],fields:{rue:13,ida:24},doctrines:{crewRail:'instructive'},storyCrew:'crewRail'
    });
    const [lead,sent]=s.board.day.offers;
    const kind=jobs.find(k=>!s.board.day.offers.includes(k));
    s.board.best['1-'+kind]=4;
    assert.ok(setRoutine(s,'crewRail',kind,now));
    assert.ok(leave(s,lead,'crewRiver',false,now));
    assert.ok(dispatch(s,sent,'crewRail',false,now));
    const before=structuredClone(s);
    s=reload(s);
    assert.equal(crewIds(s).length,size);
    assert.deepEqual(s.company,before.company);
    assert.deepEqual(s.board.routine,before.board.routine);
    assert.deepEqual(s.board.away,before.board.away);
    assert.deepEqual(s.board.run.kit,before.board.run.kit);
    assert.deepEqual(refreshSquads(s),[]);
    assert.deepEqual(report(s,now).members,before.company.teams.crewRail);
    assert.deepEqual(finish(s).members,before.company.teams.crewRiver);
  }
});

test('Every new squad keeps pins, story orders, active travel and historical seats through a full town save',t=>{
  const reload=storage(t);
  for(const [stop,hero,age] of [['pass','crewWatch',2],['cJunction','crewPost',3],
    ['cSignature','crewRidge',3],['cStation','crewSky',3]]){
    let s=town(stop);
    const party=seats(s,hero);
    assert.equal(party.length,2);
    assert.ok(setDoctrine(s,hero,'protective'));
    assert.ok(setStoryCrew(s,hero));
    assert.ok(toggleActivity(s,'ask-timber',activityPlan(s,false,hero)));
    assert.ok(leave(s,'survey',hero,false,now));
    const saved=s.board.run;
    assert.equal(step(s,actions(saved).find(a=>!a.disabled).id,now),true);
    s=reload(s);
    assert.equal(storyCaptain(s).crew,hero);
    assert.equal(storyCaptain(s).doctrine,'protective');
    assert.equal(s.board.activityLeaders['ask-timber'],hero);
    assert.equal(s.board.run.hero,hero);
    assert.deepEqual(s.board.run.orders,saved.orders);
    assert.ok(busy(s,party[1]));
    assert.ok(!arrange(s,hero,party[1],'drop'));
    const trip=s.board.run,receipt=finish(s);
    assert.deepEqual(receipt.members,party);
    assert.deepEqual(receipt.training.members,party);
    fieldStats(s,trip,'trails',receipt.stored,receipt.found);
    assert.equal(activityPlan(s).pinned[0].party,hero);
    assert.ok(arrange(s,hero,party[1],'drop'));
    s=reload(s);
    assert.deepEqual(s.board.firstRun[age],{kind:'survey',hero,members:party});
    assert.equal(s.board.review.hero,hero);
    assert.deepEqual(s.board.review.members,party);
    assert.deepEqual(lastField(s).training.members,party);
    assert.ok(lastField(s).title.includes(crewName(hero)));
    assert.equal(totals(s,age===2?'rail':'ridge').leads[hero],1);
    assert.equal(totals(s,'both').trails,1);
  }
});

test('A full six-squad town shares one led trail, one sent party and one service budget',t=>{
  const reload=storage(t);
  let s=town();
  const ids=crewIds(s);
  assert.equal(ids.length,6);
  const lead=ids[5],sent=ids[4];
  const [first,second,third]=s.board.day.offers;
  assert.ok(directChapter(s,'high','focus','repair'));
  assert.ok(arrange(s,'crewWatch','aster','add'));
  s.company.fields.aster=63;
  const locked=seats(s,lead).slice(1);
  assert.ok(manageSquad(s,lead,'assisted',locked));
  assert.ok(manageSquad(s,sent,'auto'));
  const led=seats(s,lead),delegated=seats(s,sent),travelers=[...led,...delegated];
  assert.equal(new Set(travelers).size,travelers.length);
  assert.ok(leave(s,first,lead,false,now));
  assert.ok(dispatch(s,second,sent,false,now));
  const order=structuredClone(s.board.away);
  // A veteran becomes available while two crews are out. Freeze departure
  // rosters and rolls until each returns, even when the next captain changes.
  assert.ok(arrange(s,'crewWatch','aster','drop'));
  assert.deepEqual(refreshSquads(s),[]);
  s=reload(s);
  assert.deepEqual(staffing(s,lead),{mode:'assisted',locks:locked});
  assert.deepEqual(staffing(s,sent),{mode:'auto',locks:[]});
  assert.deepEqual(seats(s,lead),led);
  assert.deepEqual(seats(s,sent),delegated);
  assert.equal(directChapter(s,'high','focus','rescue'),false);
  for(const team of ids.slice(0,4)){
    assert.equal(busy(s,team),false);
    assert.equal(leave(s,third,team,false,now),false);
    assert.equal(dispatch(s,third,team,false,now),false);
  }
  assert.deepEqual(s.board.away,order);
  assert.ok(travelers.every(h=>busy(s,h)));
  const helpers=servicePlan(s).active.map(t=>t.member);
  assert.equal(helpers.length,3);
  assert.equal(new Set(helpers).size,3);
  assert.ok(helpers.every(h=>!travelers.includes(h)));
  const receipt=report(s,now);
  fieldStats(s,order,'orders',receipt.stored,receipt.found);
  assert.equal(seats(s,sent)[0],'aster');
  assert.deepEqual(receipt.members,delegated);
  assert.equal(receipt.load,1);
  assert.ok((receipt.training.lessons||[]).length<=3);
  assert.equal(report(s,now),false);
  assert.ok(busy(s,lead));
  assert.equal(busy(s,sent),false);
  s=reload(s);
  assert.equal(s.board.review.hero,sent);
  assert.deepEqual(s.board.review.members,delegated);
  assert.deepEqual(s.board.review.decision,order.decision);
  assert.deepEqual(lastField(s).training,receipt.training);
  assert.equal(s.stats.ridge.leads[sent],1);
  assert.deepEqual(finish(s).members,led);
});

test('Extra seats preserve existing search odds. Replacing a standing order cannot repeat one request',t=>{
  const reload=storage(t);
  let s=town();
  const sparse=structuredClone(s);
  for(const id of crewIds(s).slice(2))delete sparse.company.teams[id];
  for(const id of register(s)){
    s.company.fields[id]=63;
    sparse.company.fields[id]=63;
  }
  for(const k of jobs)for(const hero of ['crewRiver','crewRail']){
    const original=plan(sparse,k,hero,false,now);
    const full=plan(s,k,hero,false,now);
    assert.equal(full.odds,original.odds);
    assert.deepEqual(full.evidence,original.evidence);
  }
  const k=s.board.day.offers[0];
  assert.equal(setRoutine(s,'crewSky',k,now),false);
  s.board.best['3-'+k]=4;
  const funds=()=>[s.timber,s.ore,s.flour,s.board.xp,s.board.lead,s.company.bonds];
  const before=structuredClone(funds());
  assert.ok(setRoutine(s,'crewSky',k,now));
  assert.deepEqual(s.board.day.done,[k]);
  const paid=structuredClone([s.board.week.done,s.board.service,s.board.log]);
  for(const id of crewIds(s)){
    assert.ok(setRoutine(s,id,k,now));
    s=reload(s);
    prepareBoard(s,now);
    assert.deepEqual(s.board.routine,{hero:id,kind:k});
    assert.deepEqual(s.board.day.done,[k]);
    assert.deepEqual([s.board.week.done,s.board.service,s.board.log],paid);
    assert.deepEqual(funds(),before);
  }
});

test('Only an available Auto crew in the same chapter and focus can provide relief',()=>{
  const s=town(),primary='crewRidge',cover='crewSky',k=s.board.day.offers[0];
  assert.ok(directChapter(s,'high','focus',k));
  assert.ok(directChapter(s,'crossing','focus',k));
  const short=seats(s,primary)[1];
  assert.ok(arrange(s,primary,short,'drop'));
  const relief=()=>reliefCrew(s,primary,k);
  assert.equal(relief(),null);
  assert.ok(manageSquad(s,cover,'assisted'));
  assert.equal(relief(),null);
  assert.ok(manageSquad(s,cover,'auto'));
  assert.equal(relief(),cover);
  assert.equal(reliefCrew(s,primary,s.board.day.offers[1]),null);
  assert.ok(postSquad(s,cover,'crossing'));
  assert.equal(relief(),null);
  assert.ok(postSquad(s,cover,'high'));
  assert.ok(leave(s,k,cover,false,now));
  assert.equal(relief(),null);
});

test('A relief order uses one class and the predicted home workers, retains the order and respects in-flight work',t=>{
  const reload=storage(t),primary='crewRidge',cover='crewSky';
  let s=town();
  const [k,other]=s.board.day.offers;
  assert.ok(directChapter(s,'high','focus',k));
  assert.ok(manageSquad(s,cover,'auto'));
  s.company.fields[seats(s,cover)[0]]=63;
  s.board.best['3-'+k]=4;
  // Assign on a day when this request is already complete.
  s.board.day.done=[k];
  assert.ok(setRoutine(s,primary,k,now));
  assert.equal(routineCrew(s),primary);
  for(const kind of [k,other]){
    let trip=structuredClone(s);
    assert.ok(leave(trip,kind,primary,false,now));
    trip.board.day.done=[];
    trip=reload(trip);
    assert.equal(routineCrew(trip),cover);
    const projection=pinPreview(trip,now);
    assert.equal(projection.compare('local-basket').order,crewName(cover));
    const toTask=({key,member,kind})=>({key,member,kind});
    const home=projection.plan('order').active.map(toTask);
    assert.deepEqual(home,homePreview(trip,k,cover,'order').map(toTask));
    assert.ok(home.every(t=>!seats(trip,cover).includes(t.member)&&!busy(trip,t.member)));
    const lessons=standingLessons(trip,k,cover);
    assert.equal(lessons.length,3);
    prepareBoard(trip,now);
    assert.deepEqual(trip.board.routine,{kind:k,hero:primary});
    if(kind===k){
      assert.deepEqual(trip.board.day.done,[]);
      assert.deepEqual(lastClass(trip),[]);
      continue;
    }
    assert.deepEqual(trip.board.day.done,[k]);
    assert.deepEqual(lastClass(trip),lessons);
    assert.deepEqual(trip.board.service.last,home);
    assert.ok(trip.board.log[0].includes(crewName(cover)+' covering '+crewName(primary)));
    const after=structuredClone([trip.board.service,trip.company.fields]);
    trip=reload(trip);
    prepareBoard(trip,now);
    assert.deepEqual([trip.board.service,trip.company.fields],after);
    finish(trip);
    assert.equal(routineCrew(trip),primary);
  }
});
