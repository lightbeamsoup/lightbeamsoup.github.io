import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,saveTown,loadTown} from './campaign.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {readBoard} from './board.js';
import {route} from './industry.js';
import {branches,connectionIds,history} from './connection.js';
import {memories,recordChronicle} from './chronicle.js';
import {celebration,replayCelebration} from './celebrations.js';
import {crossingHint} from './ridge-runs.js';
import {threshold} from './threshold.js';
import {solve} from './threshold-solutions.js';

const now=Date.parse('2026-09-04T11:15:00Z');
function town(t){
  const old=globalThis.localStorage,store=new Map();
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  const s=Object.assign(fresh(now,1),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',worked:true,
    landing:'quay',taught:true,second:true,hauled:true,leader:'self',tunnel:true,power:true,
    third:true,car:'people',board:readBoard(),ore:8,timber:10,flour:10});
  const r=s.age.results;
  for(const id of route)r[id]={choice:'parts',summary:'Done'};
  r.exchange={office:'Shared dispatch office',points:[2,2],local:[]};
  for(const id of [...connectionIds,...branches[1].ids.slice(0,6),...branches[3].ids.slice(0,5)])r[id]={summary:'Done'};
  r.cStation={dedication:'passage',summary:'Public passage.'};
  return s;
}
const reload=s=>{assert.ok(saveTown(s));return loadTown(now)};
const parties=s=>memories(s).filter(m=>m.celebrates);
const outings=[
  ['apprentice','apronParty',{marks:7,mail:true},{marks:8,mail:true}],
  ['shift','marketParty',{service:11},{service:12}],
  ['cBrassNetwork','relayParty',{brassDistricts:2,brassHouses:52},{brassDistricts:3,brassHouses:54}],
  ['cRidge6','parcelParty',{ridgeParcels5:2},{ridgeParcels5:3}]
];

test('A single complete outing earns each scene. Replays never pool scores or alter first choices',()=>{
  for(const [id,page,partial,complete] of outings){
    const r={...partial,summary:'First choice'};
    assert.equal(replayCelebration(id,r,partial),undefined);
    assert.equal(celebration(id,r),undefined);
    for(let i=0;i<2;i++)assert.equal(replayCelebration(id,r,complete),page);
    assert.deepEqual(r,{...partial,summary:'First choice',celebrated:true});
    assert.equal(celebration(id,r).id,page);
  }
  assert.equal(celebration('apprentice',{marks:8,mail:false}),undefined);
  assert.equal(celebration('cBrassNetwork',{brassDistricts:2,brassHouses:54}),undefined);
  assert.equal(celebration('cRidge6',{ridgeParcels4:3,ridgeParcels5:2}),undefined);
});
test('Existing perfect reports recover four complete illustrated scenes once and keep old dates',t=>{
  let s=town(t);
  for(const [id,,,complete] of outings)s.age.results[id]={summary:'First choice',...complete};
  const before=structuredClone(s.age.results);
  s.chronicle=[['apprentice',20260203]];
  for(let i=0;i<2;i++){
    s=reload(s);
    recordChronicle(s,now);
    assert.equal(parties(s).length,4);
    for(const [id,page] of outings){
      const memory=parties(s).find(m=>m.id===page);
      assert.equal(memory.celebrates,id);
      assert.equal(memory.art,'industry-'+page);
      assert.ok(memory.story.endsWith(celebration(id,before[id]).quote));
      assert.deepEqual(s.age.results[id],before[id]);
    }
    assert.ok(s.chronicle.some(([id,date])=>id==='apprentice'&&date===20260203));
    assert.equal(parties(s).find(m=>m.id==='apronParty').day,'2026-02-03');
    assert.equal(parties(s).find(m=>m.id==='relayParty').day,'');
  }
});
for(const [id,page,partial] of outings.slice(2))test(id+' · a resumed replay can add a keepsake without rewriting regional history',t=>{
  let s=town(t);
  const first={...partial,summary:'First signature',...(id==='cBrassNetwork'?{brassService:'ridge'}:{})};
  s.age.results[id]=structuredClone(first);
  recordChronicle(s,now);
  assert.equal(parties(s).length,0);
  const facts=history(s),stock=[s.flour,s.timber,s.ore];
  let e=openEpisode(s,id);
  assert.ok(e);
  const go=cmd=>assert.ok(play(s,e,cmd),id+' '+cmd);
  const resume=()=>{
    const prior=structuredClone(e.state);
    s=reload(s);
    e=openEpisode(s,id);
    assert.deepEqual(e.state,prior);
  };
  if(id==='cBrassNetwork'){
    const steps=solve(threshold[6],e.ctx,{extras:true,service:'river'});
    steps.splice(0,8).forEach(go);
    resume();
    steps.forEach(go);
  }else{
    for(let i=0;i<3;i++){
      if(i)go('cross');
      crossingHint(e.state,true).forEach(go);
      if(i===1)resume();
    }
  }
  assert.equal(s.age.notice,page);
  recordChronicle(s,now);
  s=reload(s);
  assert.equal(parties(s).length,1);
  assert.deepEqual(s.age.results[id],{...first,celebrated:true});
  assert.deepEqual(history(s),facts);
  assert.deepEqual([s.flour,s.timber,s.ore],stock);
});

test('The last snow leg warns before losing a parcel. Undo can still rescue the whole survey',t=>{
  const s=town(t);
  let e=openEpisode(s,'cRidge6');
  const go=cmd=>assert.ok(play(s,e,cmd),cmd);
  const view=()=>e.module.view(e.state,e.ctx);
  for(let i=0;i<2;i++){
    crossingHint(e.state,true).forEach(go);
    go('cross');
  }
  assert.match(view().hint,/parcel and both flags/);
  const skip=view().actions.find(a=>a.tile==='grass'&&!a.disabled)||view().actions.find(a=>a.tile&&a.tile!=='cache'&&!a.disabled);
  assert.match(skip.detail,/Pass the parcel/);
  go(skip.id);
  assert.match(view().quote,/Parcel out of reach/);
  const path=crossingHint(e.state);
  path.slice(0,-1).forEach(go);
  assert.match(view().actions.find(a=>a.id===path.at(-1)).confirm,/without this parcel/);
  for(const step of path)e=undoTrip(s,e);
  crossingHint(e.state,true).forEach(go);
  assert.equal(s.age.results.cRidge6.ridgeParcels5,3);
  assert.equal(s.age.notice,'cRidge6');
});
