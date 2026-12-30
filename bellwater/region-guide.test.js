import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionIds,branches,tripInfo,branchIds,connectionReady} from './connection.js';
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
