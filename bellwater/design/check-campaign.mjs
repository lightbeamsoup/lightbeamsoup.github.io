// Proposal only. No save, game clock or network. Use the actual hourly rules
// and the separate crossing rehearsal. Run with node design/check-campaign.mjs.
import assert from 'node:assert/strict';
import {hour,resourceLedger,FLOUR,TIMBER,ORE} from '../resource-ledger.js';
import {offers,status,through,diversion} from './crossing.mjs';

const full=[FLOUR,TIMBER,ORE],empty=[0,0,0],reserve=[3,2,2];
const stock=s=>[s.flour,s.timber,s.ore];
const same=(a,b)=>a.every((n,i)=>n===b[i]);
function town([flour,timber,ore],wheel='patch',landing='quay',charter='school',
              river=null,rail=null,priority='mill',active=null){
  return {at:0,flour,timber,ore,wheel,landing,life:{priority,river,rail},research:{active},
    age:{results:{gear:{},reedbank:{charter}}}};
}
function advance(s,hours){
  for(let i=0;i<hours;i++)hour(s);
  return stock(s);
}

// Deliberately cross independent switches. These are stress inputs, not a
// distribution of saves or a claim that every combination occurs in play.
const times=[];
for(const wheel of ['patch','oak'])for(const landing of ['quay','mill'])
for(const charter of ['school','orchard','freight'])for(const river of [null,'orchard','tide'])
for(const rail of [null,'ironfall','larkspur'])for(const order of ['mill','flour','timber','ore'])
for(const study of [null,'sluice']){
  const s=town(empty,wheel,landing,charter,river,rail,order,study);
  let elapsed=0;
  while(!same(stock(s),full)&&elapsed<168){hour(s);elapsed++;}
  assert.deepEqual(stock(s),full);
  times.push(elapsed);
  assert.deepEqual(advance(s,12),full);
}
const fills=[times.length,Math.min(...times),Math.max(...times),
  times.filter(t=>t<=12).length,times.filter(t=>t<=24).length];
assert.deepEqual(fills,[864,9,34,378,626]);
console.log('Production runs, earliest/latest full, full by 12/24 hours',fills);

// Optional, single-load jobs priced in flour / timber / ore. A floor applies
// only to goods being drawn. No standing reservation against future output.
const work=[
  ['walkway',[0,6,0]],['jig',[0,0,6]],['provisions',[4,0,0]],
  ['frame',[0,2,0]],['camp',[5,8,6]]
];
function load(s,id,paid,committed=empty){
  if(paid.has(id))return 'already loaded';
  const [,price]=work.find(([key])=>key===id);
  const balance=stock(s).map((n,i)=>n-price[i]);
  if(balance.some((n,i)=>price[i]&&n<reserve[i]+committed[i]))return 'field';
  [s.flour,s.timber,s.ore]=balance;
  paid.add(id);
  return 'loaded';
}
function budget(s,gap){
  const paid=new Set();
  for(const [i,[id]] of work.entries()){
    if(i)advance(s,gap);
    if(load(s,id,paid)==='loaded'){
      const before=stock(s);
      assert.equal(load(s,id,paid),'already loaded');
      assert.deepEqual(stock(s),before);
    }
  }
  return [[...paid],stock(s)];
}
const typical=[6,44,8];
const forecasts=[0,2].map(cost=>{
  const s=town(typical);
  if(cost)assert.equal(load(s,'frame',new Set()),'loaded');
  const before=stock(s),next=resourceLedger(s,0).stock.map(r=>r.after);
  assert.deepEqual(stock(s),before);
  assert.deepEqual(advance(s,1),next);
  return [next,advance(s,5)];
});
assert.deepEqual(forecasts,[[[7,46,11],[12,48,24]],[[5,48,11],[10,48,24]]]);
const tight=town([8,10,8]),paid=new Set();
assert.equal(load(tight,'camp',paid,[0,1,0]),'field');
assert.deepEqual(stock(tight),[8,10,8]);
assert.equal(load(tight,'camp',paid),'loaded');
assert.deepEqual(stock(tight),reserve);
assert.deepEqual(budget(town(empty),0),[[],empty]);
assert.deepEqual(budget(town(typical),0),[['walkway','jig','frame'],[6,36,2]]);
assert.deepEqual(budget(town(full),0),[work.map(([id])=>id),[15,32,12]]);
assert.deepEqual(budget(town(empty),6),[['jig','frame','camp'],[9,40,18]]);
assert.deepEqual(budget(town(typical),6),[work.map(([id])=>id),[19,40,18]]);
console.log('Five campaign budgets, forecasts, reserve and repeat load checks passed.');

// Same history, different contract. A lesson or permission alone can't
// resolve an exception. The carrier covers just one of the two storm needs.
const firstDay=['depot','class','pump','signal'];
for(const [history,orders] of [['depot',firstDay],['own',['class','pump','iron','iron']]]){
  orders.forEach((id,i)=>assert.ok(offers(history,orders.slice(0,i)).includes(id)));
  assert.ok(status(orders).complete);
}
const contracts=Object.keys(through);
assert.deepEqual(contracts.sort(),['freight','pupils']);
for(const train of contracts){
  const need=train==='freight'?'road':'shelter';
  for(const extra of ['signal','fitters',null])for(const policy of ['road','shelter','ask']){
    const orders=extra?[...firstDay.slice(0,3),extra]:['class','pump','iron','iron'];
    const plan=diversion(train,extra?'depot':'own',orders,policy);
    const learned=extra===(need==='road'?'signal':'fitters');
    assert.equal(plan.known,learned&&policy===need);
    assert.equal(plan.option,learned?through[train].plan:through[train].manual);
  }
}

// Age IV project four. Count ONLY extra ground orders before the same urgent
// flight. Compare the same timetable in pairs, never conjure a second crew.
function flight({train,lane,storm,signal,guideBusy,transferUsed},dedication){
  const taken=new Set(['bulk:rail','rescue:river',through[train].boat]);
  if(guideBusy)taken.add('guide');
  if(transferUsed)taken.add('transfer');
  const orders=[];
  function book(slot){
    assert.ok(!taken.has(slot),'double booking '+slot);
    taken.add(slot);
  }
  if(lane==='ridge'&&!storm)book('urgent:ridge');
  else{
    const people=dedication==='passage';
    if(people){
      if(guideBusy){orders.push('cover watch');book('deputy');}
      else book('guide');
    }
    if(signal!=='both'&&signal!==(people?'school':'yard'))orders.push('runner');
    if(people){
      book('passenger');
    }else if(transferUsed){
      orders.push('porter');book('trail');
    }else book('transfer');
    book('urgent:river');
  }
  return {orders,taken};
}
const counts={passage:0,freight:0,tie:0};
const flags=[false,true];
for(const train of contracts)for(const lane of ['ridge','river'])for(const storm of flags)
for(const signal of ['none','school','yard','both'])for(const guideBusy of flags)
for(const transferUsed of flags){
  const job={train,lane,storm,signal,guideBusy,transferUsed};
  const a=flight(job,'passage'),b=flight(job,'freight');
  const direct=lane==='ridge'&&!storm;
  for(const {orders,taken} of [a,b]){
    assert.ok(taken.has('bulk:rail')&&taken.has('rescue:river')&&taken.has(through[train].boat));
    assert.equal(taken.has('urgent:ridge'),direct);
    assert.equal(taken.has('urgent:river'),!direct);
    assert.ok(orders.length<=(direct?0:2));
  }
  assert.equal(a.taken.has('passenger'),!direct);
  assert.equal(b.taken.has('trail'),!direct&&transferUsed);
  assert.deepEqual(a.orders,direct?[]:[
    ...(guideBusy?['cover watch']:[]),
    ...(['none','yard'].includes(signal)?['runner']:[])
  ]);
  assert.deepEqual(b.orders,direct?[]:[
    ...(['none','school'].includes(signal)?['runner']:[]),
    ...(transferUsed?['porter']:[])
  ]);
  const delta=a.orders.length-b.orders.length;
  counts[delta<0?'passage':delta>0?'freight':'tie']++;
}
assert.deepEqual(counts,{passage:30,freight:30,tie:68});
console.log('Paired relief flights by fewer extra ground orders',counts);
