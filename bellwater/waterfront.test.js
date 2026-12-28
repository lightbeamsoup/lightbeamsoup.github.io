import test from 'node:test';
import assert from 'node:assert/strict';
import {waterfront} from './waterfront.js';
import {answerBell,festivalAction,hang,observe,readAlmanac,refresh,placeStatus} from './almanac.js';
import {fresh} from './campaign.js';
import {readBoard} from './board.js';
import {memories,readChronicle,recordChronicle} from './chronicle.js';

const monday=Date.parse('2026-03-02T12:00:00Z'),day=86400000;
const morning={phase:'morning',weather:'clear'};
const first=waterfront(fresh(monday,11),morning);
const quay={...first,landing:{story:'loaf'},crossing:{story:'keeper'}};
const status=(a,id,places=quay)=>placeStatus(a,id,places[id]);

test('A full set of pennants leaves both new stories readable and checkable',()=>{
  const a=readAlmanac({zone:'UTC'});
  for(const id of Object.keys(first))observe(a,first,id,monday);
  assert.deepEqual(status(a,'crossing'),{story:'new',credit:false,visited:false,sketch:false});
  assert.ok(observe(a,quay,'landing',monday));
  assert.ok(hang(a,'ember'));
  assert.ok(observe(a,quay,'crossing',monday));
  const b=readAlmanac(JSON.parse(JSON.stringify(a)));
  for(const id of Object.keys(quay)){
    assert.deepEqual(status(b,id),{story:'read',credit:false,visited:true,sketch:false});
    assert.equal(observe(b,quay,id,monday),false);
  }
  assert.deepEqual(b.weekly.seen,Object.keys(first));
  assert.deepEqual(b.weekly.extra,['landing','crossing']);
  assert.deepEqual([b.days,b.weeks,b.album],[1,1,[0]]);
  refresh(b,quay,monday+day);
  assert.deepEqual(status(b,'arch'),{story:'read',sketch:true,visited:true,credit:false});
  assert.ok(status(b,'landing').visited);
  refresh(b,quay,monday+day*7);
  assert.deepEqual(status(b,'landing'),{story:'read',sketch:false,visited:false,credit:true});
  assert.deepEqual(status(b,'arch'),{story:'read',sketch:true,visited:false,credit:true});
  assert.deepEqual(b.weekly.extra,[]);
});

test('Recover sketch stops for an older town only within the same pennant round',()=>{
  const a=readAlmanac({zone:'UTC'});
  for(const id of Object.keys(first))observe(a,first,id,monday);
  a.daily={since:'2026-03-03',targets:['landing','arch'],seen:['landing']};
  delete a.weekly.extra;
  assert.ok(status(readAlmanac(a),'landing').visited);
  a.weekly.since='2026-03-09';
  assert.equal(status(readAlmanac(a),'landing').visited,false);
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

test('A new story at a checked stop survives reload and earns no second credit',()=>{
  const s=fresh(monday,11),a=readAlmanac({zone:'UTC'});
  observe(a,first,'mill',monday);
  s.wheel='oak';
  const changed=waterfront(s,morning);
  assert.deepEqual(status(a,'mill',changed),{story:'new',credit:false,sketch:false,visited:true});
  assert.ok(observe(a,changed,'mill',monday));
  assert.equal(observe(a,changed,'mill',monday),false);
  assert.deepEqual(a.weekly.seen,['mill']);
  assert.deepEqual(a.daily.seen,['mill']);
  const saved=readAlmanac(JSON.parse(JSON.stringify(a)));
  assert.equal(status(saved,'mill',changed).story,'read');
  assert.equal(status(saved,'mill',first).story,'read');
  refresh(s.almanac,changed,monday);
  assert.equal(status(s.almanac,'mill',changed).story,'new');
});

test('Distinct scenes in the same place stay read when a shift or local hour returns',()=>{
  const s=fresh(monday,11),a=readAlmanac({zone:'UTC'});
  refresh(a,first,monday);
  const read=(id,light=morning)=>{
    const scenes=waterfront(s,light);
    const before=status(a,id,scenes).story;
    observe(a,scenes,id,monday);
    return before;
  };
  assert.equal(read('arch'),'new');
  assert.equal(read('arch',{phase:'night'}),'new');
  assert.equal(read('arch'),'read');
  assert.equal(read('family'),'new');
  assert.equal(read('family',{phase:'night',weather:'rain'}),'read');
  s.board={away:{hero:'mara'}};
  assert.equal(read('family'),'new');
  s.board=null;
  assert.equal(read('family'),'read');
  s.wheel='patch';
  s.life.family.bank='bread';
  assert.equal(read('family'),'new');
  s.age.results.pass={};
  s.life.family.atlas='rescue';
  assert.equal(read('family'),'new');
  assert.deepEqual(a.weekly.seen,['arch','family']);
});

test('Festival replies, ordinary bells and Age II additions keep separate readings',()=>{
  const s=fresh(monday,11),a=readAlmanac({zone:'UTC'});
  s.ending='keeper';
  refresh(a,first,monday);
  const read=(id,festival=false)=>{
    const map=waterfront(s,morning,festival);
    const state=status(a,id,map).story;
    observe(a,map,id,monday);
    return state;
  };
  assert.equal(read('towers',true),'new');
  assert.equal(read('towers'),'new');
  assert.equal(read('towers',true),'read');
  s.second=true;
  assert.equal(read('towers',true),'new');
  assert.equal(read('towers'),'new');
  s.car='people';
  const r=s.age.results;
  r.firstBell={summary:'Pilots · first'};
  r.trial={link:'ironfall'};
  assert.equal(read('traveling'),'new');
  assert.equal(read('station'),'new');
  r.lineBell={summary:'Guards · fourth',choice:'guards'};
  assert.equal(read('traveling'),'new');
  assert.equal(read('station'),'new');
  assert.equal(read('station'),'read');
  assert.deepEqual(a.weekly.seen,['towers','traveling','station']);
});

test('Old visits preserve credit and mark uncertain readings until tapped, even across rollover',()=>{
  const old=readAlmanac({zone:'UTC'});
  observe(old,first,'mill',monday);
  delete old.stories;
  const a=readAlmanac(readAlmanac(old));
  assert.ok(refresh(a,first,monday));
  assert.deepEqual(status(a,'mill'),{story:'unknown',sketch:false,visited:true,credit:false});
  assert.equal(status(a,'arch').story,'new');
  assert.equal(status(a,'mill',{mill:{story:'oak'}}).story,'new');
  assert.ok(observe(a,first,'mill',monday));
  assert.equal(status(readAlmanac(a),'mill').story,'read');
  for(const id of Object.keys(first))observe(a,first,id,monday);
  assert.ok(hang(a,'iris'));
  delete a.stories;
  const migrated=readAlmanac(a);
  refresh(migrated,quay,monday+7*day);
  assert.deepEqual(status(migrated,'mill'),{story:'unknown',sketch:false,visited:false,credit:true});
  assert.equal(migrated.weeks,1);
  assert.equal(migrated.colors,'iris');
  assert.deepEqual(migrated.album,[0]);
});

test('Only bounded edition IDs for real locations are restored',()=>{
  const raw={mill:['oak','oak','?spell',null,5,'','bad text','?'],other:['test'],arch:Array.from({length:24},(_,i)=>'v'+i)};
  const {stories}=readAlmanac({stories:raw});
  assert.deepEqual(stories.mill,['oak','?spell']);
  assert.equal(stories.other,undefined);
  assert.equal(stories.arch.length,16);
  assert.equal(stories.arch.at(-1),'v23');
});
