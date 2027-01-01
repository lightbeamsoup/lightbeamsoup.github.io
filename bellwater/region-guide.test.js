import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionIds,branches,tripInfo,branchIds,branchProgress,connectionReady,nextBranchUnlock} from './connection.js';
import {guideText,routeChoices,routeTime} from './region-guide.js';
import {readStats} from './playtime.js';

function town(n=1){
  const results={lineBell:{},exchange:{}};
  for(const id of connectionIds.slice(0,n))results[id]={};
  return {car:'people',age:{results,files:{}}};
}

test('Regional routes separately resumes the main line and an optional outing',()=>{
  const s=town(3),[lesson]=branches[2].ids;
  s.age.files[lesson]={};
  s.age.files.cSurvey={};
  const before=structuredClone(s);
  const {main,side}=routeChoices(s);
  assert.equal(main.id,'cSurvey');
  assert.equal(side.id,lesson);
  assert.match(main.title,/3\/21/);
  assert.match(main.detail,/Project 2\/5/);
  assert.match(side.title,/0\/32/);
  assert.match(main.action,/Resume/);
  assert.match(side.action,/Resume/);
  assert.match(guideText(s),/Resume/);
  assert.deepEqual(s,before);
});
test('At 1/21 and 2/32, the guide links to the next legal step and names the later unlock',()=>{
  const s=town(1);
  Object.assign(s.age.results,{cHearthDrift:{},cRidge1:{}});
  s.age.files.cCrossing={orders:['book']};
  const before=structuredClone(s);
  const {main,side,unlock}=routeChoices(s);
  assert.match(side.title,/Optional routes · 2\/32/);
  assert.equal(side.id,undefined);
  assert.equal(side.browse,true);
  assert.match(side.action,/See what opens next/);
  assert.match(side.detail,/2 main outings · One place to change/);
  assert.match(guideText(s),/One place to change/);
  assert.equal(main.id,'cCrossing');
  assert.match(main.action,/Resume · Four bells at Reedbank/);
  assert.deepEqual(unlock.steps,['cCrossing','cJunction']);
  assert.deepEqual(unlock.names,['The four councils','The day school','Wisp on the ridge']);
  assert.deepEqual(s,before);
  s.age.results.cCrossing={};
  delete s.age.files.cCrossing;
  assert.match(routeChoices(s).side.detail,/1 main outing · One place to change/);
  s.age.results.cJunction={};
  assert.ok(routeChoices(s).side.id);
  assert.equal(routeChoices(s).unlock,null);
});

test('Each main-line gap points at the first report that actually opens a new outing',()=>{
  const s=town(0),milestones=new Set();
  for(const id of connectionIds){
    s.age.results[id]={};
    while(branchProgress(s).ready.length){
      const {side}=routeChoices(s);
      assert.ok(side.id&&!side.browse);
      s.age.results[side.id]={};
    }
    const {side,unlock,main}=routeChoices(s);
    assert.ok(side.browse&&!side.id);
    if(!main.id){
      assert.equal(unlock,null);
      assert.equal(nextBranchUnlock(s),undefined);
      assert.match(side.action,/Browse replays/);
      continue;
    }
    const copy=structuredClone(s);
    assert.equal(unlock.steps[0],main.id);
    milestones.add(unlock.id);
    for(const step of unlock.steps){
      assert.ok(connectionReady(copy,step));
      assert.equal(branchProgress(copy).ready.length,0);
      copy.age.results[step]={};
    }
    const ready=branchProgress(copy).ready;
    assert.ok(ready.length);
    assert.deepEqual(unlock.names,ready.map(k=>tripInfo(k).name));
  }
  assert.deepEqual([...milestones],['cJunction','cRide','cCount','cSignature','cRelief','cStation']);
});

test('An unopened branch names the required report and offers only the next legal step',()=>{
  const s=town(2);
  const {gate,main,side,opened}=routeChoices(s,1);
  assert.equal(gate,'cCount');
  assert.equal(main.id,'cJunction');
  assert.ok(connectionReady(s,main.id));
  assert.equal(side.id,undefined);
  assert.ok(side.detail.includes(tripInfo(gate).title));
  assert.ok(opened.includes(branches[0].name));
  assert.ok(!opened.includes(branches[1].name));
  for(let n=1;n<=connectionIds.length;n++){
    const sample=town(n);
    for(const {branch} of branches){
      const f=routeChoices(sample,branch);
      if(f.main.id)assert.ok(connectionReady(sample,f.main.id));
      if(f.side.id)assert.ok(connectionReady(sample,f.side.id));
      if(f.gate)assert.ok(f.main.id&&!f.side.id);
    }
  }
});
test('Signing High Station still offers outstanding regional work until all 32 reports are signed',()=>{
  const s=town(21);
  const {main,side}=routeChoices(s);
  assert.equal(main.id,undefined);
  assert.match(main.action,/Complete/);
  assert.ok(connectionReady(s,side.id));
  for(const id of branchIds)s.age.results[id]={};
  const complete=routeChoices(s);
  assert.match(complete.side.title,/32\/32/);
  assert.match(complete.side.action,/Complete/);
  assert.ok(!complete.side.id);
  assert.match(guideText(s),/All four routes covered/);
});
test('The first-outing subtotal excludes other Age III time and handles older and paused records',()=>{
  const s=town(2);
  s.stats=readStats({ridge:{ms:7500000}});
  assert.equal(routeTime(s).first,'No time recorded');
  s.stats.firstTrips={main:3599500,hearth:500,trails:60000};
  const t=routeTime(s);
  assert.equal(t.age,'2h 5m');
  assert.equal(t.first,'1h 1m');
  assert.match(t.rows[4],/Wisp on the ridge · 1 min/);
  assert.match(t.rows[1],/No time recorded/);
  s.stats.paused=true;
  assert.equal(routeTime(s),null);
});
