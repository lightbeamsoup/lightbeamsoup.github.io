import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {connectionIds} from './connection.js';
import {route} from './industry.js';
import {crewIds,register,people,hire,seats,arrange,jobs} from './company.js';
import {prepareBoard,readBoard,dispatch} from './board.js';
import {houseIds} from './guild-charters.js';
import {serve,servicePlan,occupation,pinService,operationShift} from './service.js';
import {setOperation,operations,roles} from './operations.js';
import {operationPages,proposedOrders} from './operations-ui.js';
import {dutyBoard,operationsSummary} from './operation-status.js';
import {openDiscovery} from './service-discoveries.js';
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
function approve(s){
  for(const [i,h] of houseIds(s).entries())assert.ok(setOperation(s,h,['maintenance','diplomacy','exploration'][i]));
}

test('An older save enters with operations off. Preview and cancel never change orders, draws or a trip in progress',t=>{
  const reload=storage(t);
  let s=staffed();
  assert.ok(dispatch(s,s.board.day.offers[0],'crewRiver',false,now));
  s=reload(s);
  assert.equal(operations(s),undefined);
  const before=structuredClone(s),pages=operationPages({btn:String,tag:String,heading:String,esc:String,cols:(a,b)=>a+b,para:String,small:String});
  assert.equal(pages.select(s,'operations'),'operations');
  assert.match(pages.views.operations(s),/Put chapters on rotation|ops-start/);
  for(const h of houseIds(s)){
    assert.equal(pages.select(s,'ops-house-'+h),'operationHouse');
    for(const role of roles){
      pages.select(s,'ops-draft-'+role);
      assert.match(pages.views.operationHouse(s),/Preview/);
      assert.equal(operations(proposedOrders(s,h,role)).posts[h],role);
    }
    pages.select(s,'ops-reset');
  }
  assert.deepEqual(s,before);
  pages.select(s,'ops-start');
  assert.equal(pages.select(s,'ops-squad-crewRail'),'operationSquad');
  pages.select(s,'ops-draft-reserve');
  assert.deepEqual(operations(s).squads,{});
  pages.select(s,'ops-apply');
  const posted=structuredClone(operations(s));
  s=reload(s);
  assert.equal(operations(s).squads.crewRail,'reserve');
  assert.deepEqual(operations(s),posted);
  assert.deepEqual(s.board.away,before.board.away);
  assert.deepEqual(s.company.teams,before.company.teams);
  for(const row of dutyBoard(s).tasks)assert.ok(!['crewRail','crewRiver'].includes(row.team));
  assert.equal(setOperation(s,'home','reserve'),false);
  assert.equal(setOperation(s,'sky','training'),false);
  assert.equal(setOperation(s,'crewRiver','off'),false);
});

test('All three chapters can serve together. Each whole squad is committed only once. Leads wait for the player',t=>{
  const reload=storage(t);
  let s=staffed();
  approve(s);
  const {active}=servicePlan(s,[],'field',now);
  assert.deepEqual(active.map(a=>a.house).sort(),houseIds(s).sort());
  const travelers=active.flatMap(a=>a.group);
  assert.equal(travelers.length,new Set(travelers).size);
  const discover=active.find(t=>t.type==='discovery');
  assert.ok(discover);
  for(const row of active){
    const mate=row.group.find(h=>h!==row.member);
    assert.match(occupation(s,mate,{active}),/Assist/);
  }
  assert.equal(openDiscovery(s),null);
  assert.ok(serve(s,'field',[],null,now));
  const before=structuredClone(operations(s));
  assert.equal(Object.keys(before.last).length,3);
  s=reload(s);
  assert.deepEqual(operations(s),before);
  const decision=openDiscovery(s);
  assert.equal(decision.id,discover.id);
  assert.equal(operationsSummary(s).decisions[0].id,'discoveries');
  assert.equal(operationsSummary(s).completed.length,3);
  for(let i=0;i<6;i++)serve(s,'field',[],null,now);
  assert.ok(operationShift(s,now+86400000));
  assert.deepEqual(openDiscovery(s),decision);
  assert.equal(operationsSummary(s).decisions.length,1);
});

test('A pin wins a shared place, and a returning squad never serves at home',()=>{
  const s=staffed();
  approve(s);
  const target=servicePlan(s,[],'field',now).options.find(o=>o.type==='local');
  assert.ok(pinService(s,target.key));
  const away=seats(s,'crewPost');
  const {active}=servicePlan(s,away,'field',now);
  assert.equal(active[0].key,target.key);
  assert.equal(active[0].team,undefined);
  assert.equal(active.length,3);
  assert.ok(!active.some(a=>(a.group||[a.member]).some(h=>away.includes(h))));
  const pin=s.board.service.pin;
  operationShift(s,now);
  assert.equal(s.board.service.pin,pin);
  assert.ok(serve(s,'field',away,null,now));
  assert.equal(s.board.service.pin,undefined);
  const before=structuredClone(operations(s));
  for(const h of houseIds(s))assert.ok(setOperation(s,h,'off'));
  assert.equal(operationsSummary(s).enabled,false);
  assert.equal(servicePlan(s).active.some(t=>t.team),false);
  assert.deepEqual(operations(s).last,before.last);
});

test('Reopening a malformed duty ledger drops unknown choices and receipts',()=>{
  const s=staffed();
  s.board.service.operations={posts:{home:'reserve',crossing:'training',high:'bogus'},squads:{crewSky:'toString',crewRail:'maintenance',fake:'reserve'},
    rest:'timber',notes:'flour',chart:'tomorrow',last:{home:{key:'op-watch',member:'missing'}}};
  s.board=readBoard(s.board);
  assert.deepEqual(operations(s),{posts:{crossing:'training'},squads:{crewRail:'maintenance'},last:{}});
});
