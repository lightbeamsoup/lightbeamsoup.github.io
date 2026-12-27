import test from 'node:test';
import assert from 'node:assert/strict';
import {answerBell,festivalAction,hang,observe,readAlmanac,refresh,visitStatus} from './almanac.js';
import {fresh} from './campaign.js';
import {readBoard} from './board.js';
import {memories,readChronicle,recordChronicle} from './chronicle.js';

const monday=Date.parse('2026-03-02T12:00:00Z'),day=86400000;
const first={mill:{},family:{},arch:{},towers:{}};
const quay={...first,landing:{},crossing:{}};

test('A full set of pennants leaves both new stories readable and checkable',()=>{
  const a=readAlmanac({zone:'UTC'});
  for(const id of Object.keys(first))observe(a,first,id,monday);
  assert.equal(visitStatus(a,'crossing'),'story');
  assert.ok(observe(a,quay,'landing',monday));
  assert.ok(hang(a,'ember'));
  assert.ok(observe(a,quay,'crossing',monday));
  const b=readAlmanac(JSON.parse(JSON.stringify(a)));
  for(const id of Object.keys(quay)){
    assert.equal(visitStatus(b,id),'visited');
    assert.equal(observe(b,quay,id,monday),false);
  }
  assert.deepEqual(b.weekly.seen,Object.keys(first));
  assert.deepEqual(b.weekly.extra,['landing','crossing']);
  assert.deepEqual([b.days,b.weeks,b.album],[1,1,[0]]);
  refresh(b,quay,monday+day);
  assert.equal(visitStatus(b,'arch'),'sketch');
  assert.equal(visitStatus(b,'landing'),'visited');
  refresh(b,quay,monday+day*7);
  assert.equal(visitStatus(b,'landing'),'story');
  assert.equal(visitStatus(b,'arch'),'sketch');
  assert.deepEqual(b.weekly.extra,[]);
});

test('Recover sketch stops for an older town only within the same pennant round',()=>{
  const a=readAlmanac({zone:'UTC'});
  for(const id of Object.keys(first))observe(a,first,id,monday);
  a.daily={since:'2026-03-03',targets:['landing','arch'],seen:['landing']};
  delete a.weekly.extra;
  assert.equal(visitStatus(readAlmanac(a),'landing'),'visited');
  a.weekly.since='2026-03-09';
  assert.equal(visitStatus(readAlmanac(a),'landing'),'story');
  a.weekly.extra=['landing','landing','towers','unknown','home'];
  assert.deepEqual(readAlmanac(a).weekly.extra,['landing','home']);
});

test('The first bell invites a visit and only the first reply gets a chronicle entry',()=>{
  const s=fresh(monday,11);
  s.board=readBoard();
  s.almanac=readAlmanac({zone:'UTC'});
  assert.equal(answerBell(s),false);
  s.ending='keeper';
  recordChronicle(s,monday);
  assert.match(festivalAction(s),/^Join/);
  assert.ok(!memories(s).some(m=>m.id==='answeringBell'));
  assert.ok(answerBell(s));
  assert.equal(recordChronicle(s,monday+day).title,'The Answering Bell');
  s.almanac=readAlmanac(s.almanac);
  s.chronicle=readChronicle(s.chronicle,s);
  assert.match(festivalAction(s),/^Replay/);
  assert.equal(answerBell(s),false);
  assert.equal(recordChronicle(s,monday+2*day),null);
  assert.deepEqual(memories(s).filter(m=>m.id==='answeringBell').map(m=>m.day),['2026-03-03']);
});
