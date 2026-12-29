import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {
  readBoard,prepareBoard,activeProject,nextProject,moreWork,dedicate,deed,purposes,
  institutions,improved,request,work
} from './board.js';
import {projects} from './projects.js';

const sunday=Date.parse('2026-03-08T23:59:59.999Z'),monday=sunday+1;
const day=86400000,week=day*7;
const milestones={timber:'saw',flour:'loaves',survey:'marked',ore:'haul',repair:'power',rescue:'keeper'};
const industry={timber:'yard',flour:'shift',survey:'pass',ore:'seam',repair:'gear',rescue:'convoy'};
function town(now=sunday,seed=3){
  const s=fresh(now,seed);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  return s;
}
function finish(s,now=sunday){
  const p=activeProject(s.board),jobs=s.car?industry:milestones;
  for(const step of p.steps)deed(s,jobs[step.kind],now);
  assert.deepEqual(s.board.week.done,p.steps.map(step=>step.kind));
}
const restore=b=>readBoard(JSON.parse(JSON.stringify(b)));

test('Old towns start clean. Loading retains only valid work, dedications and bounded history',()=>{
  const empty=readBoard();
  assert.deepEqual(readBoard(null),empty);
  const b=readBoard({
    day:{since:'2026-03-08',offers:['survey','bogus','survey','rescue','ore'],done:['survey','survey','repair']},
    week:{since:'2026-03-02',id:'road',done:['survey','ore','survey'],closed:true},
    built:{road:'merchants',garden:'patrol',unknown:'bread'},
    log:[null,'a'.repeat(500),'b','c','d','e','f'],lead:0,seq:-1
  });
  assert.deepEqual(b.day,{since:'2026-03-08',offers:['survey','rescue','ore'],done:['survey']});
  assert.deepEqual(b.week,{since:'2026-03-02',id:'road',done:['survey'],closed:false});
  assert.deepEqual(b.built,{road:'merchants'});
  assert.deepEqual(b.log,['a'.repeat(300),'b','c','d','e']);
  assert.equal(b.seq,0);
  assert.equal(b.lead,0);
  assert.deepEqual(restore(b),b);
  assert.deepEqual(readBoard({day:{since:'today'},week:{id:'unknown',since:'2026-03-02'}}),empty);
  assert.equal(readBoard({week:{...b.week,done:['survey','timber','rescue'],closed:true}}).week.closed,false);
});

test('Three daily offers are stable per town and date. Ore waits for the first haul',()=>{
  const seen=new Set();
  for(let seed=0;seed<32;seed++){
    const s=town(sunday,seed),b=s.board;
    assert.equal(b.day.since,'2026-03-08');
    assert.equal(new Set(b.day.offers).size,3);
    assert.ok(!b.day.offers.includes('ore'));
    assert.deepEqual(b.day,town(sunday,seed).board.day);
    s.hauled=true;
    assert.equal(prepareBoard(s,sunday),false);
    assert.ok(!b.day.offers.includes('ore'));
    deed(s,'saw',sunday);
    assert.equal(prepareBoard(s,monday),true);
    for(const k of b.day.offers)seen.add(k);
  }
  assert.deepEqual(seen,new Set(Object.keys(work)));
});

test('Campaign deeds credit each matching request and project step once, even across aliases',()=>{
  const s=town(),b=s.board;
  assert.equal(purposes(s,'timber').length,2);
  deed(s,'unknown',sunday);
  assert.equal(b.log.length,0);
  deed(s,'saw',sunday);
  assert.deepEqual(b.day.done,['timber']);
  assert.deepEqual(b.week.done,['timber']);
  assert.deepEqual(purposes(s,'timber'),[]);
  assert.equal(b.favor,true);
  b.favor=false;
  deed(s,'winch',sunday);
  assert.equal(b.log.length,1);
  for(const k of b.day.offers)deed(s,milestones[k],sunday);
  assert.equal(b.day.done.length,3);
  assert.equal(b.favor,false);
  const progress=[...b.week.done];
  assert.equal(prepareBoard(s,monday),true);
  assert.equal(prepareBoard(s,monday),false);
  assert.deepEqual(b.day.done,[]);
  assert.deepEqual(b.week.done,progress);
  assert.equal(b.day.since,'2026-03-09');
});

test('A long absence keeps untouched offers and an unfinished civic promise without a backlog',()=>{
  const s=town(),b=s.board,later=monday+12*week;
  const before=restore(b);
  assert.equal(prepareBoard(s,later),false);
  assert.deepEqual(b,before);
  deed(s,'saw',later);
  assert.equal(b.day.since,'2026-06-01');
  assert.equal(b.week.since,'2026-06-01');
  assert.deepEqual(b.week.done,['timber']);
  deed(s,'send-pip',later);
  deed(s,'lamp',later);
  assert.equal(prepareBoard(s,later+week),true);
  assert.equal(b.week.id,'road');
  assert.equal(b.week.done.length,3);
  assert.ok(dedicate(s,'public',later+week));
  assert.equal(prepareBoard(s,later+week),false);
  assert.equal(prepareBoard(s,later+7*week),true);
  assert.equal(b.week.id,'garden');
  assert.equal(b.week.since,'2026-07-20');
  assert.deepEqual(b.week.done,[]);
});

test('Home calendar follows local Monday after a 23-hour day',()=>{
  const now=Date.parse('2026-03-08T05:00:00Z'),s=town(now);
  s.almanac.zone='America/New_York';
  finish(s,now);
  assert.ok(dedicate(s,'merchants',now));
  const midnight=now+23*3600000;
  assert.equal(prepareBoard(s,midnight-1),false);
  assert.equal(prepareBoard(s,midnight),true);
  assert.equal(s.board.day.since,'2026-03-09');
  assert.equal(s.board.week.id,'garden');
});

test('Moving home across midnight preserves the report, completed requests and closed project',()=>{
  const s=town(),b=s.board;
  finish(s);
  assert.ok(dedicate(s,'patrol',sunday));
  b.read=b.day.since;
  const completed=[...b.day.done];
  for(const zone of ['Asia/Tokyo','Pacific/Honolulu','UTC','Asia/Tokyo']){
    s.almanac.zone=zone;
    prepareBoard(s,sunday,true);
    assert.equal(prepareBoard(s,sunday),false);
    assert.equal(b.read,'2026-03-09');
    assert.equal(b.day.since,b.read);
    assert.deepEqual(b.day.done,completed);
    assert.equal(b.week.since,b.read);
    assert.equal(b.week.closed,true);
    assert.equal(dedicate(s,'patrol',sunday),false);
  }
  assert.equal(prepareBoard(s,sunday+day),true);
  assert.equal(b.week.closed,true);
  assert.equal(prepareBoard(s,sunday+week),true);
  assert.equal(b.week.id,'garden');
});

test('Industry prioritizes its new work while keeping invested projects and commitments',()=>{
  const s=town(),b=s.board,original=request(s,'timber');
  s.car='people';
  assert.equal(prepareBoard(s,sunday),true);
  assert.equal(b.week.id,'wire');
  assert.notDeepEqual(request(s,'timber'),original);
  for(const id of ['wire','launch','kite']){
    assert.equal(b.week.id,id);
    finish(s);
    assert.ok(dedicate(s,activeProject(b).choices[0].id,sunday));
    assert.ok(moreWork(s));
  }
  assert.equal(b.week.id,'road');
  const invested=town();
  deed(invested,'jobMara',sunday);
  invested.car='people';
  prepareBoard(invested,sunday);
  assert.deepEqual(invested.board.week.done,['rescue']);
  assert.equal(invested.board.week.id,'road');
  const sent=town();
  sent.board.away={hero:'mara',kind:'survey',roll:30,odds:70,follow:false};
  sent.car='people';
  assert.equal(prepareBoard(sent,sunday),false);
  assert.equal(sent.board.week.id,'road');
});

test('All nine projects offer three different kinds of work and three distinct dedications',()=>{
  assert.deepEqual(projects.map(p=>p.age),[1,1,1,2,2,2,3,3,3]);
  assert.equal(new Set(projects.map(p=>p.id)).size,projects.length);
  for(const p of projects){
    assert.ok(p.story&&p.name);
    assert.equal(p.steps.length,3);
    assert.equal(p.choices.length,3);
    assert.equal(new Set(p.steps.map(t=>t.kind)).size,3);
    assert.equal(new Set(p.choices.map(c=>c.id)).size,3);
    assert.equal(new Set(p.choices.map(c=>c.bonus)).size,3);
    for(const t of p.steps)assert.ok(work[t.kind]&&t.title&&t.detail);
    for(const c of p.choices)assert.ok(work[c.bonus]&&c.id&&c.name&&c.detail);
  }
  for(const k of Object.keys(work)){
    const valley=projects.filter(p=>p.age<3),regional=projects.filter(p=>p.age===3);
    assert.equal(valley.filter(p=>p.steps.some(t=>t.kind===k)).length,3);
    assert.equal(valley.filter(p=>p.choices.some(c=>c.bonus===k)).length,3);
    assert.ok(regional.some(p=>p.steps.some(t=>t.kind===k)));
    assert.ok(regional.some(p=>p.choices.some(c=>c.bonus===k)));
  }
});

test('All 27 dedications persist. Extra work stops at each age cap and renewals preserve choices',()=>{
  for(let i=0;i<3;i++){
    const s=town(),b=s.board,bonuses=new Set();
    for(const [j,p] of projects.entries()){
      if(j===3)s.car='people';
      if(j===6)s.age.results.exchange={};
      if(j)assert.ok(moreWork(s));
      assert.equal(b.week.id,p.id);
      assert.equal(moreWork(s),false);
      const choice=p.choices[i];
      assert.equal(dedicate(s,choice.id,sunday),false);
      finish(s);
      assert.equal(dedicate(s,'renew',sunday),false);
      assert.equal(dedicate(s,'bogus',sunday),false);
      assert.ok(dedicate(s,choice.id,sunday));
      assert.equal(dedicate(s,p.choices[(i+1)%3].id,sunday),false);
      assert.equal(b.built[p.id],choice.id);
      assert.deepEqual(restore(b),b);
      bonuses.add(choice.bonus);
      assert.equal(institutions(b).length,j+1);
      for(const k of Object.keys(work))assert.equal(improved(b,k),bonuses.has(k));
      if(j===2||j===5||j===8){
        assert.equal(nextProject(s),undefined);
        assert.equal(moreWork(s),false);
      }
    }
    const built={...b.built};
    for(let j=0;j<12;j++){
      const now=monday+j*week;
      assert.ok(prepareBoard(s,now));
      assert.equal(b.week.id,projects[j%projects.length].id);
      finish(s,now);
      b.favor=false;
      assert.equal(dedicate(s,built[b.week.id],now),false);
      assert.ok(dedicate(s,'renew',now));
      assert.equal(b.favor,true);
      assert.equal(moreWork(s),false);
      assert.deepEqual(b.built,built);
      assert.equal(b.log.length,5);
    }
  }
});
