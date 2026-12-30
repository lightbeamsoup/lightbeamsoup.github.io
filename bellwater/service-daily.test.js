import test from 'node:test';
import assert from 'node:assert/strict';
import {jobs} from './company.js';
import {dailyJob,savedDailyJob} from './service-daily.js';

function town(age,full=false){
  const s={seed:89371,age:{results:{}},board:{day:{since:'2026-12-29'}},life:{},borough:{},timber:7,ore:3,flour:6};
  if(age>1)s.car='people';
  if(age===3)s.age.results.exchange={};
  if(full){
    Object.assign(s.age.results,{seam:{},apprentice:{},yard:{civic:'glass'},shift:{},pass:{},
      cJunction:{},cRide:{},cCount:{},cSignature:{},cStation:{dedication:'passage'},cBrassNetwork:{}});
    s.board.service={stories:{book:{sleepers:[],whistle:[],shelf:[],shoe:[],island:[],wheel:[]}}};
    s.life.family={atlas:'survey'};
    s.borough.accords={larkspur:'gear',tide:'gear',orchard:'freight'};
  }
  return s;
}
function draw(s,k){
  const set=new Map();
  const state=structuredClone(s);
  for(let d=0;d<12;d++){
    state.board.day.since=new Date(Date.UTC(2026,11,27+d)).toISOString().slice(0,10);
    const before=structuredClone(state);
    const job=dailyJob(state,k);
    assert.deepEqual(state,before);
    assert.equal(dailyJob(state,k),job);
    assert.equal(savedDailyJob(k,job.id),job);
    set.set(job.id,job);
  }
  return [...set.values()];
}
test('Rediscovery keeps its slips. Industry and Connection each open with two distinct, safe offers per skill',()=>{
  for(const kind of jobs){
    assert.equal(dailyJob(town(1),kind),null);
    const initial=draw(town(2),kind),next=draw(town(3),kind);
    assert.equal(initial.length,2);
    assert.equal(next.length,2);
    assert.ok(initial.every(r=>r.age===2));
    assert.ok(next.every(r=>r.age===3));
    assert.doesNotMatch(JSON.stringify(initial),/Mirror Tarn|high pass|Jo’s|Hallow|Ironfall landing|High Station/);
    assert.doesNotMatch(JSON.stringify(next),/chapter desk|listening posts|High Station|Eira|model lift|junction/);
  }
});
test('All 48 requests and their follow-throughs are distinct, bounded and take a second guild skill',()=>{
  const rows=[];
  for(const age of [2,3])for(const kind of jobs){
    const s=town(age,true);
    if(kind==='ore')s.age.results.cStation.dedication='freight';
    const available=draw(s,kind);
    assert.equal(available.length,4,age+' '+kind);
    for(const job of available){
      assert.equal(job.age,age);assert.equal(job.kind,kind);
      assert.match(job.id,/^[a-z]{1,10}$/);
      assert.ok(jobs.includes(job.support)&&job.support!==kind);
      assert.ok(job.title.length<=32&&job.line.length<=100&&job.outcome.length<=90);
      assert.ok(job.task.length<=48&&job.result.length<=90);
      rows.push(job);
    }
  }
  for(const key of ['id','title','line','outcome','task','result']){
    assert.equal(new Set(rows.map(row=>row[key])).size,48,key);
  }
});
test('A posted request keeps the same signature, story and companion after the board date, household and age change',()=>{
  const s=town(2);
  const request=dailyJob(s,'flour');
  Object.assign(s,town(3,true));
  s.board.day.since='2037-04-01';
  const id=JSON.parse(JSON.stringify(request.id));
  assert.deepEqual(dailyJob(s,'flour',id),request);
  assert.equal(dailyJob(s,'ore',id),null);
  assert.equal(savedDailyJob('ore',id),null);
  assert.equal(dailyJob(town(1),'flour',id),null);
  assert.equal(dailyJob(town(2),'flour',dailyJob(s,'flour').id),null);
  for(const bad of [null,'','broken','constructor','<script>',{},['flour']]){
    assert.equal(dailyJob(s,'flour',bad),null);
    assert.equal(dailyJob(s,bad),null);
  }
});

test('Every enacted motion unlocks its own daily story per age without replacing a posted slip',()=>{
  const ids=new Set();
  for(const [key,choices,first] of [
    ['quayVote',{yard:'timber',pilots:'survey'},1],
    ['shift',{evening:'rescue',trial:'ore',pipe:'repair'},2],
    ['valleyVote',{kitchens:'flour',relays:'survey'},3]
  ])for(const [choice,kind] of Object.entries(choices))for(let age=first;age<=3;age++){
    const s=town(age);
    s.wheel='oak';
    if(key==='shift')s.borough.pipe=true;
    const original=draw(s,kind);
    s.borough[key]=choice;
    const extra=draw(s,kind).filter(job=>!original.includes(job));
    assert.equal(extra.length,1,choice+' in Age '+age);
    const [job]=extra;
    assert.ok(!ids.has(job.id));
    ids.add(job.id);
    assert.match(job.id,/^[a-z]{1,10}$/);
    assert.ok(job.title.length<=32&&job.line.length<=100&&job.outcome.length<=90);
    if(age===1)assert.equal(job.support,undefined);
    else{
      assert.ok(jobs.includes(job.support)&&job.support!==kind);
      assert.ok(job.task.length<=48&&job.result.length<=90);
    }
    assert.equal(dailyJob(s,kind,original[0].id),original[0]);
    delete s.borough[key];
    assert.equal(dailyJob(s,kind,job.id),job);
  }
  assert.equal(ids.size,14);
});
test('Charters, family and service memories open their own requests. High Station sides never get each other’s slip',()=>{
  const s=town(2);
  const has=(k,id)=>draw(s,k).some(job=>job.id===id);
  assert.equal(has('flour','schoolboat'),false);
  s.life.river='tide';assert.ok(has('flour','schoolboat'));
  assert.equal(has('survey','cord'),false);
  s.life.family={atlas:'survey'};assert.ok(has('survey','cord'));
  assert.equal(has('ore','brake'),false);
  s.board.service={stories:{book:{shoe:['tess','repair',0,1]}}};assert.ok(has('ore','brake'));
  s.age.results.exchange={};
  s.age.results.cStation={dedication:'passage'};
  assert.ok(has('rescue','passage'));
  assert.equal(has('ore','plate'),false);
  s.age.results.cStation.dedication='freight';
  assert.ok(has('ore','plate'));
  assert.equal(has('rescue','passage'),false);
});
