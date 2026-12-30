import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,saveTown,loadTown} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {readBoard} from './board.js';
import {memories,recordChronicle} from './chronicle.js';
import {partyLane} from './works-yard.js';

const now=Date.parse('2026-09-04T11:15:00Z');
const first='walk lot13 pledge lot14 lot9 pledge lot8 lot3 pledge ';
const flood='council glass respond pump1 orin pump1 orin pump1 orin pump1 drain layout ';
const oldOrders=first+flood+'lot1 lot6 lot11 lot12 lot0 test open share burn';
const perfect=first+'lot2 lot1 lot0 pledge lot5 pledge '+flood+'lot0 lot1 lot6 lot11 lot5 lot7 lot10 lot12';
const build={intake:0,boiler:1,press:6,lift:11,hall:5,screen:7,garden:10,lamp:12};
function town(){
  const s=fresh(now,1);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',worked:true,landing:'quay',taught:true,second:true,hauled:true,leader:'self',tunnel:true,power:true,third:true,car:'people',board:readBoard(),ore:8,timber:10,flour:10});
  Object.assign(s.age.results,{firstBell:{choice:'parts'},seam:{vein:'spring'},kiln:{salvage:'flux'},gear:{drive:'torque'},ironBell:{choice:'parts'}});
  return s;
}
function oldFile(s,orders){
  s.age.files.yard={ctx:{town:{car:'people'},kit:{},support:{},results:{}},orders:orders.split(' ')};
  s.age.active='yard';
}
function run(s,episode,orders){
  assert.ok(episode);
  for(const cmd of orders.split(' '))assert.ok(play(s,episode,cmd),cmd+' during '+episode.state.phase);
}
function storage(t){
  const old=globalThis.localStorage,store=new Map();
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
}
const reload=s=>{assert.ok(saveTown(s));return loadTown(now)};
const parties=s=>memories(s).filter(m=>m.id==='yardParty');

test('Old fuel at the heat cap survives repeated loads, a new attempt uses the clear lane',t=>{
  storage(t);
  let s=town();
  oldFile(s,oldOrders);
  for(let i=0;i<2;i++){
    s=reload(s);
    const e=openEpisode(s,'yard');
    assert.ok(e);
    assert.deepEqual([e.state.heat,e.state.cover,e.state.parts],[7,0,2]);
    assert.equal(e.state.openingBonus,false);
  }
  const e=openEpisode(s,'yard');
  run(s,e,'save save save save save retry');
  assert.equal(e.state.heat,6);
  s=reload(s);
  assert.equal(openEpisode(s,'yard').state.heat,6);
});
test('Old planning save can finish with five petitions and only three deliveries',t=>{
  storage(t);
  let s=town();
  oldFile(s,perfect);
  s=reload(s);
  const e=openEpisode(s,'yard');
  run(s,e,'test open serve serve serve save save finish');
  assert.equal(s.age.results.yard.requests,5);
  assert.equal(s.age.results.yard.visits,5);
  assert.equal(s.age.results.yard.delivered.length,3);
  assert.equal(s.age.results.yard.laneParty,'D');
  recordChronicle(s,now);
  s=reload(s);
  assert.equal(parties(s).length,1);
  assert.match(parties(s)[0].story,/lane D/);
  assert.ok(memories(s).find(m=>m.id==='yard'));
});
test('Legacy four-request ward with a clear street receives a single memory without changing the receipt',t=>{
  storage(t);
  const receipt={requests:4,build,civic:'glass',delivered:[0,3,2],summary:'First opening'};
  const s=town();
  s.age.results.yard=structuredClone(receipt);
  s.chronicle=[['yard',20260203]];
  const loaded=reload(s);
  recordChronicle(loaded,now);
  const again=reload(loaded);
  recordChronicle(again,now);
  assert.equal(parties(again).length,1);
  assert.deepEqual(again.age.results.yard,receipt);
  assert.ok(again.chronicle.some(([id,date])=>id==='yard'&&date===20260203));
  assert.equal(partyLane({...receipt,visits:4}),undefined);
  assert.equal(partyLane({...receipt,requests:3}),undefined);
  assert.equal(partyLane({...receipt,build:{...build,lamp:13}}),undefined);
  assert.equal(partyLane({...receipt,build:{}}),undefined);
});
test('Replay earns the scene once and keeps the original plan, decisions and economy',t=>{
  storage(t);
  let s=town();
  const receipt={requests:3,civic:'baths',stamp:true,summary:'Original',build:{...build,lamp:13},delivered:[1,4,3]};
  s.age.results.yard=structuredClone(receipt);
  recordChronicle(s,now);
  assert.equal(parties(s).length,0);
  for(let i=0;i<2;i++){
    const stock=[s.timber,s.ore,s.flour];
    const e=openEpisode(s,'yard');
    run(s,e,perfect+' test open serve serve serve save save finish');
    assert.equal(s.age.notice,'yardParty');
    assert.deepEqual([s.timber,s.ore,s.flour],stock);
    assert.deepEqual(s.age.results.yard,{...receipt,laneParty:'D'});
    recordChronicle(s,now);
    s=reload(s);
    assert.equal(parties(s).length,1);
  }
});
