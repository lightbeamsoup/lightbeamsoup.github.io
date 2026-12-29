import test from 'node:test';
import assert from 'node:assert/strict';
import {waterfront,newStories,ironfallArrival,arrivalPending,acknowledgeArrival,storyStop,latestArrival,rememberArrival} from './waterfront.js';
import {answerBell,festivalAction,hang,observe,readAlmanac,refresh,placeStatus,explainVisits,selectStudy,pages} from './almanac.js';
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
  assert.equal(read('towers',true),'new');
  assert.equal(read('towers',true),'read');
  r.cCount={keeper:'watch'};
  assert.equal(read('towers',true),'new');
  assert.match(waterfront(s,morning,true).towers.line,/Eira’s watchtower/);
  assert.equal(read('towers',true),'read');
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

test('A first train without a departure record keeps earlier drawings reachable without filling in choices',()=>{
  for(const car of ['people','freight']){
    const s=Object.assign(fresh(monday,11),{wheel:'patch',car,third:true,second:true,orin:true,taught:true,ending:'lamp',landing:'mill'});
    const a=readAlmanac({zone:'UTC',daily:{since:'2026-02-01',targets:['timetable','landing'],seen:['landing']}});
    const r=s.age.results;
    Object.assign(r,{firstBell:{choice:'scouts'},gear:{drive:'speed'},yard:{civic:'glass'},
      convoy:{freed:false},trial:{link:'ironfall'},exchange:{local:[2],office:'Shared dispatch office'}});
    const before=structuredClone(s),map=waterfront(s,morning);
    assert.equal(map.traveling.line,'Names on the rim · River pilots');
    assert.match(map.timetable.line,/Orin/);
    for(const p of Object.values(map)){
      assert.ok(p.line);
      assert.match(p.story,/^[a-z0-9-]+$/);
    }
    refresh(a,map,monday);
    assert.deepEqual(a.daily.seen,['landing']);
    observe(a,map,'timetable',monday);
    assert.equal(a.days,1);
    refresh(a,map,monday);
    for(const [i,page] of pages.entries()){
      if(i===7)continue;
      assert.ok(selectStudy(a,map,i),'unreachable page '+i);
      for(const id of page.slice(0,2))observe(a,map,id,monday);
      assert.equal(a.study,undefined);
    }
    assert.equal(a.album.length,pages.length);
    assert.equal(a.days,2); // The carried timetable and Monday's own sketch.
    assert.deepEqual(s,before);
    r.departure={stamp:'wheel',delivered:[],ina:'seat'};
    const updated=waterfront(s,morning);
    assert.match(updated.timetable.line,/ticket/);
    assert.match(updated.drawing.line,/fish/);
    assert.equal(status(a,'drawing',updated).story,'new');
    assert.equal(status(a,'timetable',updated).story,'new');
  }
});

test('Each new regional landmark can be opened at a checked stop and earns no extra pennant',()=>{
  const s=fresh(monday,11);
  let a=readAlmanac({zone:'UTC'});
  const projects=['cJunction','cRide','cCount','cSignature','cStation'];
  for(const [i,key] of projects.entries()){
    s.age.results[key]={summary:'Edition '+i};
    const map=waterfront(s,morning);
    refresh(a,map,monday);
    assert.equal(map.regional.line,'Edition '+i);
    const p=status(a,'regional',map);
    assert.equal(p.story,'new');
    assert.equal(p.credit,i===0);
    assert.ok(observe(a,map,'regional',monday));
    a=readAlmanac(JSON.parse(JSON.stringify(a)));
    assert.equal(status(a,'regional',map).story,'read');
    assert.deepEqual(a.weekly.seen,['regional']);
  }
  assert.equal(a.stories.regional.length,5);
  delete s.age.results.cCount;
  assert.equal(status(a,'regional',waterfront(s,morning)).story,'read');
});

test('A retired or off-shift story does not raise the older reading tip over unrelated places',()=>{
  const a=readAlmanac({zone:'UTC',stories:{mill:['?oak','spell'],arch:['morning','?night'],landing:['?loaf']}});
  assert.equal(explainVisits(a,first),false);
  assert.equal(a.readingTipSeen,false);
  assert.ok(explainVisits(a,waterfront(fresh(monday),{phase:'night'})));
  assert.equal(explainVisits(a,quay),false);
});

test('A first mine receipt offers one persistent arrival even on a town with an old check or completed reading',()=>{
  for(const vein of ['spring','yield']){
    const s=fresh(monday,11),a=s.almanac;
    s.orin=true;
    assert.equal(ironfallArrival(s),null);
    assert.equal(acknowledgeArrival(s),false);
    observe(a,waterfront(s,morning),'landing',monday);
    s.age.results.seam={vein};
    const first=ironfallArrival(s),map=waterfront(s,morning);
    assert.equal(map.landing.story,first.story);
    assert.match(first.line,vein==='spring'?/cistern/:/casting bar/);
    assert.equal(newStories(s,map)[0],'landing');
    assert.ok(arrivalPending(s));
    assert.ok(status(a,'landing',map).visited);
    const dismissed={...s,almanac:readAlmanac(a)};
    assert.ok(acknowledgeArrival(dismissed));
    assert.equal(status(dismissed.almanac,'landing',map).story,'new');
    assert.equal(arrivalPending({...dismissed,almanac:readAlmanac(dismissed.almanac)}),false);
    // Previous versions of the game marked a reading but had no banner.
    observe(a,map,'landing',monday);
    s.almanac=readAlmanac(a);
    assert.ok(arrivalPending(s));
    assert.equal(newStories(s,map).includes('landing'),false);
    assert.ok(acknowledgeArrival(s));
    assert.equal(acknowledgeArrival(s),false);
    assert.equal(arrivalPending({...s,almanac:readAlmanac(s.almanac)}),false);
    assert.deepEqual(s.almanac.weekly.seen,['landing']);
  }
});

test('A first exchange brings the same ferry back with new cargo and keeps the earlier choice readable',()=>{
  for(const vein of ['spring','yield']){
    const s=fresh(monday,11),a=s.almanac;
    s.orin=true;
    s.age.results.seam={vein};
    s.age.results.exchange={office:'Seasonal agreement'};
    const map=waterfront(s,morning),first=ironfallArrival(s);
    refresh(a,map,monday);
    assert.match(map.landing.line,vein==='spring'?/letters/:/hinges/);
    assert.notEqual(map.landing.story,first.story);
    assert.equal(map.landing.source,'exchange');
    assert.ok(observe(a,{...map,landing:first},'landing',monday));
    assert.equal(status(a,'landing',map).story,'new');
    assert.ok(observe(a,map,'landing',monday));
    assert.deepEqual(a.stories.landing,[first.story,map.landing.story]);
    assert.deepEqual(a.weekly.seen,['landing']);
  }
});

test('Visit prioritizes the active report, then the most recent named arrival before ambient changes',()=>{
  const s=fresh(monday,11);
  const r=s.age.results;
  r.seam={vein:'spring'};
  r.kiln={salvage:'wax'};
  r.cJunction={summary:'A clock'};
  r.cStation={summary:'A school'};
  r.cHearthKey={hearthHeir:'nia'};
  const map=waterfront(s,morning);
  refresh(s.almanac,map,monday);
  assert.equal(storyStop('cStation'),'regional');
  assert.equal(storyStop('cHearthKey'),'school');
  assert.equal(map.regional.source,'cStation');
  assert.equal(map.school.source,'cHearthKey');
  assert.equal(map.mill.source,'kiln');
  assert.deepEqual(newStories(s,map).slice(0,4),['school','regional','mill','landing']);
  s.age.notice='kiln';
  assert.equal(newStories(s,map)[0],'mill');
  observe(s.almanac,map,'mill',monday);
  assert.equal(newStories(s,map)[0],'school');
});

test('A later arrival replaces the latest notice, never the underlying story or a missing Ironfall invitation',()=>{
  const s=fresh(monday,11);
  s.wheel='oak';
  s.age.notice='mill';
  s.age.results.mill={wheel:'oak'};
  rememberArrival(s);
  function latest(){
    const map=waterfront(s,morning);
    refresh(s.almanac,map,monday);
    return latestArrival(s,map,newStories(s,map));
  }
  assert.equal(latest(),'mill');
  s.age.notice='kiln';
  s.age.results.kiln={salvage:'wax'};
  rememberArrival(s);
  s.almanac=readAlmanac(s.almanac);
  assert.equal(latest(),'kiln');
  s.age.results.seam={vein:'yield'};
  assert.equal(latest(),'seam');
  assert.ok(acknowledgeArrival(s,'seam'));
  assert.equal(latest(),'kiln');
  assert.ok(acknowledgeArrival(s,'kiln'));
  assert.equal(latest(),null);
  assert.equal(newStories(s,waterfront(s,morning)).includes('mill'),true);
  s.age.notice='replay';
  rememberArrival(s);
  assert.equal(latest(),null);
  s.age.notice='cStation';
  s.age.results.cStation={summary:'A school'};
  rememberArrival(s);
  assert.equal(latest(),'cStation');
  observe(s.almanac,waterfront(s,morning),'regional',monday);
  assert.equal(latest(),null);
});
