// Run with node design/check-crossing.mjs from bellwater. No save or API access.
import assert from 'node:assert/strict';
import {hour, resourceLedger} from '../resource-ledger.js';
import {histories, offers, status, possible, undoCount, through, lessons, diversion} from './crossing.mjs';

// Check actual cargo independently of the hint and completion logic.
function manifest(orders){
  const items=orders.flatMap(s=>s.split('+'));
  const count=name=>items.filter(x=>x===name).length;
  const people=count('class')+count('relief'), pumps=count('pump')+count('guide');
  const iron=count('iron')+2*(count('heavy')+count('depot'));
  const bonus=count('fitters')+count('signal');
  assert.ok(people<=1 && pumps<=1 && iron<=2 && bonus<=1 && orders.length<=4);
  assert.ok(count('depot')+count('guide')+count('relief')<=1);
  if(count('heavy'))assert.ok(items.indexOf('fix')>=0&&items.indexOf('fix')<items.indexOf('heavy'));
  const met=(names,n)=>orders.slice(0,n).some(id=>id.split('+').some(x=>names.includes(x)));
  return iron===2&&met(['class','relief'],2)&&met(['pump','guide'],3);
}
for(const town of Object.keys(histories)){
  const results={drafts:0,complete:0,optional:0,blocked:0};
  const storm=new Set();
  function visit(orders,ancestors=[]){
    results.drafts++;
    const win=manifest(orders),s=status(orders);
    assert.equal(s.complete,win);
    const valid=possible(town,orders);
    let viable=win;
    if(win){
      results.complete++;
      if(s.extra)results.optional++;
      for(const policy of ['ask',...Object.keys(lessons(town,orders))]){
        let automatic=0;
        for(const line of Object.keys(through)){
          const {known,option}=diversion(line,town,orders,policy);
          assert.ok(option);
          if(known)automatic++;
          storm.add(line+'-'+known);
        }
        assert.equal(automatic,Number(policy!=='ask'));
      }
    }
    for(const id of offers(town,orders)){
      const parts=id.split('+');
      if(parts.length>1)assert.equal(parts[1],town);
      if(id==='depot')assert.equal(town,'depot');
      const child=visit([...orders,id],[...ancestors,valid]);
      viable=viable||child;
    }
    assert.equal(valid,viable);
    if(!valid){
      results.blocked++;
      assert.equal(undoCount(town,orders),orders.length-ancestors.lastIndexOf(true));
    }
    return viable;
  }
  assert.ok(visit([]));
  for(const plan of [['class','pump','iron','iron'],['fix','class','pump','heavy']]){
    plan.forEach((id,i)=>assert.ok(offers(town,plan.slice(0,i)).includes(id)));
    assert.ok(status(plan).complete);
  }
  assert.equal(results.optional>0,town!=='own');
  assert.equal(storm.size,town==='own'?2:4);
  console.log(town,results);
}

// A single outlay can switch on the winch next hour. Use the live production rules.
function simulate(pay){
  const s={at:0,age:{results:{gear:{},reedbank:{charter:'school'}}},
    wheel:'patch',landing:'quay',life:{priority:'mill'},flour:6,ore:8,timber:44-pay};
  const stock=()=>[s.flour,s.timber,s.ore],start=stock();
  const preview=resourceLedger(s,0).stock.map(r=>r.after);
  assert.deepEqual(stock(),start);
  hour(s);
  assert.deepEqual(stock(),preview);
  for(let i=1;i<6;i++)hour(s);
  return [start,preview,stock()];
}
assert.deepEqual(simulate(0),[[6,44,8],[7,46,11],[12,48,24]]);
assert.deepEqual(simulate(2),[[6,42,8],[5,48,11],[10,48,24]]);
console.log('Timetables and both hourly forecasts checked.');

// Future design examples. These contracts do not create currency or a calendar.
// Count the actual stops rather than adding duplicate visits to a score.
const schools=['Spindle','High Pine','Larkspur','Goat Hill'];
const hearths=['Kiln End','Ironfall'];
const riders=['Spindle','High Pine','Goat Hill','Kiln End'];
function post(train,bid){
  const [rail,river]=train==='pupils'?[schools,hearths]:[hearths,schools];
  const extra=bid==='riders'?riders:bid==='joint'?river:[];
  const reached=new Set([...rail,...extra]);
  const office=bid==='joint'?'joint':reached.size>river.length?'rail':'floating';
  return {office,railBid:reached.size,leagueBid:river.length};
}
const winners=new Set();
for(const train of ['freight','pupils']){
  for(const [bid,count] of [['solo',train==='freight'?2:4],['riders',5],['joint',6]]){
    const result=post(train,bid);
    assert.equal(result.railBid,count);
    assert.equal(result.leagueBid,train==='freight'?4:2);
    assert.equal(result.office,bid==='joint'?'joint':bid==='solo'&&train==='freight'?'floating':'rail');
    winners.add(result.office);
  }
}
assert.equal(winners.size,3);

// Each resource is available once per leg, including the spare berth shared
// by the office and station. A failed booking must leave the draft intact.
function reserve(taken,slots){
  const merged=new Set([...taken,...slots]);
  return merged.size===taken.size+slots.length?merged:null;
}
let flightCases=0;
for(const dedication of ['passage','freight'])for(const lane of ['ridge','river']){
  for(const transferUsed of [true,false])for(const storm of [true,false]){
    const taken=new Set(['bulk:rail','rescue:river']);
    if(transferUsed)taken.add('transfer:2');
    const direct=lane==='ridge'&&!storm;
    const request=direct?['urgent:ridge']:dedication==='passage'?
      ['urgent:river','crew:passenger']:['urgent:river','transfer:2'];
    const plan=reserve(taken,request);
    assert.equal(!plan,!direct&&dedication==='freight'&&transferUsed);
    const route=plan||reserve(taken,['porter:trail']);
    assert.ok(route.has('rescue:river')&&route.has('bulk:rail'));
    assert.equal(taken.size,2+Number(transferUsed));
    flightCases++;
  }
}

// Approve a change only after both the post and the public route still work.
const access={rail:'dry path',floating:'mooring',joint:'movable gangway'};
const proof={wetlands:'high freight path',terraces:'spillway crew'};
function substitute(contract,land,ready){
  const needs=[access[contract.office],proof[land],'safe homes','downstream flow','public crossing','consent'];
  if(!needs.every(x=>ready.has(x)))return contract;
  return {...contract,route:access[contract.office],land};
}
for(const office of winners)for(const land of Object.keys(proof)){
  const original=Object.freeze({office,route:'original',postmark:office+' · first letter'});
  const ready=new Set([access[office],proof[land],'safe homes','downstream flow','public crossing','consent']);
  for(const missing of ready){
    const partial=new Set(ready);
    partial.delete(missing);
    assert.equal(substitute(original,land,partial),original);
  }
  const updated=substitute(original,land,ready);
  assert.notEqual(updated.route,original.route);
  assert.equal(updated.postmark,original.postmark);
  assert.equal(updated.office,office);
}
console.log('Proposals checked · 6 post bids, '+flightCases+' flight combinations, 6 replacement routes and 36 incomplete plans.');
