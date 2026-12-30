import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './works.js';
import {count,households,pleased,ready,valid,works} from './works-yard.js';

function ward(civic='glass',drive='torque'){
  const s=episodes.yard.initial({results:{gear:{drive}}});
  return {...s,civic,phase:'plan',found:Object.keys(households).map(Number)};
}

// Every piece depends only on earlier pieces. Skip optional buildings or
// place them on a free lot that satisfies their connection rule.
function eachLayout(visit){
  const s=ward();
  function place(i){
    if(i===works.length)return visit(s);
    const piece=works[i];
    if(i>=5)place(i+1);
    const used=Object.values(s.build);
    for(let lot=0;lot<15;lot++){
      if(used.includes(lot))continue;
      s.build[piece]=lot;
      if(valid(s,piece))place(i+1);
    }
    delete s.build[piece];
  }
  place(0);
}

test('The twins need one whole inner column, including both ends of the lane',()=>{
  const s=ward();
  for(const column of [1,2,3]){
    const [first,second]=[1,2,3].filter(n=>n!==column);
    s.build={intake:first,boiler:second+5};
    assert.ok(pleased(s,13));
    for(const offset of [0,5,10]){
      s.build.lamp=column+offset;
      assert.equal(pleased(s,13),false,'Neither outer street counts as a lane');
    }
  }
});

test('All 50 perfect Cinder Lots plans can be placed with either hall and drive without gear',()=>{
  const scores=[0,0,0,0,0,0],lanes={B:0,C:0,D:0};
  eachLayout(s=>{
    const lots=Object.values(s.build);
    const lane=[1,2,3].find(n=>[n,n+5,n+10].every(lot=>!lots.includes(lot)));
    assert.equal(pleased(s,13),lane!==undefined);
    const requests=count(s);
    scores[requests]++;
    if(requests!==5)return;
    lanes['ABCDE'[lane]]++;
    for(const drive of ['torque','speed'])for(const civic of ['glass','baths']){
      const plan=ward(civic,drive);
      for(const lot of lots)episodes.yard.act(plan,'lot'+lot);
      assert.deepEqual(plan.build,s.build);
      assert.ok(ready(plan));
      assert.equal(count(plan),5);
      const unvisited=plan.found.pop();
      assert.equal(count(plan),4,'An unvisited home cannot contribute a request');
      plan.found.push(unvisited);
      // Bank heat between calls. None of the 200 variants requires five deliveries.
      for(const cmd of ['test','open','serve','save','serve','save','serve','finish'])episodes.yard.act(plan,cmd);
      assert.equal(plan.result?.laneParty,'ABCDE'[lane]);
      assert.equal(plan.result.delivered.length,3);
    }
  });
  assert.deepEqual(scores,[0,2,74,246,232,50]);
  assert.deepEqual(lanes,{B:25,C:0,D:25});
});

test('Cinder Lots still grants one heat at two requests and one night shift part at three',()=>{
  const sampled=new Set();
  eachLayout(s=>{
    const requests=count(s);
    if(sampled.has(requests))return;
    sampled.add(requests);
    for(const drive of ['torque','speed'])for(const civic of ['glass','baths']){
      const plan={...ward(civic,drive),build:{...s.build}};
      episodes.yard.act(plan,'test');
      const open=episodes.yard.view(plan).actions.find(a=>a.primary);
      episodes.yard.act(plan,open.id);
      assert.equal(plan.phase,'open');
      assert.equal(plan.heat,(drive==='torque'?5:4)+Number(requests>=2));
      const shift=episodes.shift.initial({results:{yard:{requests,civic}}});
      assert.equal(shift.bonus,Number(requests>=3));
      assert.equal(shift.resource.parts,1+Number(civic==='glass')+Number(requests>=3));
    }
  });
  assert.equal(sampled.size,5);
});
