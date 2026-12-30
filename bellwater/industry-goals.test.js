import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes as iron} from './iron.js';
import {episodes as works} from './works.js';
import {resources} from './iron-seam.js';
import {advice,pipes,stable} from './iron-kiln.js';
import {path,adjustment} from './works-apprentice.js';

// Each witness starts at the actual entrance and uses only enabled orders.
// Reaching a puzzle in isolation doesn't prove its optional rewards coexist.
function trip(id,ctx){
  const e=iron[id]||works[id],s=e.initial(ctx);
  const offers=cmd=>{
    const {actions,spots}=e.view(s,ctx);
    return [...actions,...spots].some(a=>a.id===cmd&&!a.disabled);
  };
  let count=0;
  function play(...commands){
    for(const cmd of commands){
      assert.ok(!s.done&&++count<400&&offers(cmd),id+' · '+s.phase+' · '+cmd);
      e.act(s,cmd,ctx);
    }
  }
  return {s,offers,play};
}

test('All three Last Lantern journals and the kiln patch coexist in either gallery order',()=>{
  // No wick, no bonus oil, and no spare braces from gear, sponsors or the winch.
  // The iron orchard and the lowest gallery can still both bring back oil.
  const cuts=[
    [14,0,1,2,21,15,16,17,24,10,11,4,5,6,13,20,25],
    [22,23,16,9,2,24,25,26,19,20,13,6],
    [7,1,2,9,3,4,14,16,17,24,18,19,20,13]
  ];
  for(const first of [0,1])for(const vein of ['spring','yield']){
    const {s,play,offers}=trip('seam',{town:{machine:'saw',ending:'lamp'},results:{reedbank:{charter:'school'}},
      kit:{standard:'field'},support:{scouts:1}});
    play('meet');
    for(const level of [first,1-first,2]){
      if(level!==2)play('level'+level);
      assert.equal(s.drills,level===2?2:1+Number(first===1&&level===0));
      if(level===2&&first===0)assert.match(s.note,/second brace/);
      play(...cuts[level].map(n=>'cut'+n),'climb');
      if(level!==2){
        while(!offers('dry')){play('show');play('square'+s.mark)}
        play('dry');
      }
    }
    play('lamp','agree',vein);
    assert.equal(s.result.pages,3);
    assert.ok(s.result.oil>=2);
    assert.equal(s.result.vein,vein);
  }
});

test('The loan only fills a missing brace on the last descent and never caps a prepared crew',()=>{
  const s=iron.seam.initial({town:{machine:'saw'},support:{parts:1},kit:{standard:'rigging'}});
  s.records=[{level:1},{level:0}];
  assert.equal(resources({...s,level:2}).drills,4);
  assert.equal(resources({...s,level:2,parts:0}).drills,2);
  assert.equal(resources({...s,level:0,parts:0,records:[]}).drills,1);
});

test('Both kiln channels allow a clean flush at the base limit and a rescue without dockhands',()=>{
  for(const [pipe,turns] of [8,7].entries())for(const rig of ['hook','shield']){
    const {s,play,offers}=trip('kiln',{pressure:true,town:{machine:'saw',ending:'lamp'},results:{seam:{vein:'spring',oil:2}}});
    function crossing(){
      while(!stable(s)){
        const next=advice(s);
        if(!offers(next))play('orders');
        play(next);
      }
      play('ashore');
    }
    play('launch');crossing();
    play('channel'+pipe);
    assert.equal(s.limit,8);
    while(!offers('flow')){
      play('hint');
      const i=[...pipes[pipe].join('')].findIndex((c,i)=>c===s.mark&&!s.wet.includes(i));
      play('valve'+i);
    }
    assert.equal(s.history.length,turns);
    play('flow',rig);crossing();
    play('boss');crossing();
    play('wax');
    assert.ok(s.result.sluice);
    assert.equal(s.result.helped,0);
  }
});

test('Both salvage choices allow spare pinions and an exact pour without spending flux',()=>{
  for(const salvage of ['wax','flux'])for(const drive of ['speed','torque']){
    const {s,play,offers}=trip('gear',{results:{kiln:{salvage},seam:{vein:'spring'}}});
    play('begin');
    while(s.phase==='pattern'){
      if(offers('lift'))play('lift');
      else{play('aim');play('seat'+s.mark)}
    }
    const flux=s.flux;
    play('pour');
    for(const bars of [[0,2,4,6],[1,3,5,6],[0,3,4,7]]){
      play(...bars.map(n=>'bar'+n));
      play(offers('spare')?'spare':'cool');
    }
    assert.equal(s.flux,flux);
    play('fit');
    while(s.phase==='fit'){
      if(offers('next'))play('next');
      else{play('hint');play('cog'+s.mark)}
    }
    play(drive);
    assert.equal(s.result.drive,drive);
    assert.ok(s.result.spares);
  }
});

test('Jo can collect all eight cards, reopen the post and certify with either lesson rule',()=>{
  // Each route gathers both stars before the handoff and avoids red rails.
  const trails=[
    [12,6,7,6,12,18,19,20,21,22,16,10,9,3,4,5,4,10,16,17,23],
    [11,5,4,10,9,15,14,13,12,13,14,15,21,22,23,22,21,15,14,13,12,6,0,6,12,18],
    [6,12,18,19,20,19,18,12,6,0,1,2,8,9,15,16,17,11,5,11,17,16,15,9,8,2,1,0,6,12,18],
    [11,5,4,3,2,1,0,6,7,1,2,3,4,5,4,3,2,1,0,6,12,18,19,20,19,18,12,6,7,1,2,3]
  ];
  for(const method of ['pause','adapt']){
    const {s,play,offers}=trip('apprentice',{});
    function tune(){
      while(!offers('sign'))play('lever'+adjustment(s));
      play('sign');
    }
    play('mentor',method);
    for(const [j,trail] of trails.entries()){
      play('begin',...trail.map(n=>'go'+n));
      assert.equal(s.stars.length,2);
      play('handoff');
      if(s.phase==='closure'){
        play('divert');
        play(...path(s).map(n=>'go'+n));
      }
      play('examine');
      tune();
      assert.equal(s.marks,2*(j+1));
      play(j===3?'exam':'another');
    }
    play('trial');tune();play('finish');
    assert.equal(s.result.marks,8);
    assert.ok(s.result.mail&&s.result.certified);
  }
});

test('Every crew can keep all twelve night promises without relief or imported supplies',()=>{
  for(const car of ['people','freight'])for(const operator of ['fen','ivo'])
  for(const civic of ['glass','baths'])for(const drive of ['speed','torque'])for(const method of ['pause','adapt']){
    const {s,play}=trip('shift',{town:{car},results:{yard:{civic},gear:{drive},apprentice:{method}}});
    play('lead',operator);
    for(let j=0;j<4;j++){
      if(j===1)play('drill','answer0','continue','answer1','continue','answer2','continue');
      else play('desk');
      for(let i=0;i<3;i++)play('request'+i,'toggle');
      play('strategy','steady');
      if(j<2)play('bell');
      play('auto','accept',j===3?'office':'another');
    }
    play('finish');
    assert.equal(s.result.shifts.length,4);
    assert.ok(s.result.shifts.every(shift=>!shift.extra&&shift.requests.length===3));
    assert.equal(s.result.service,12);
  }
});

test('After Jo takes a shortcut Fen can still retry this lesson for both cards with the same supplies',()=>{
  const {s,play,offers}=trip('apprentice',{});
  play('mentor','adapt','begin');
  const start=structuredClone(s.store);
  play(...path(s).map(n=>'go'+n),'handoff');
  if(s.phase==='closure'){
    play('divert');
    play(...path(s).map(n=>'go'+n));
  }
  assert.equal(s.phase,'complete');
  assert.ok(s.stars.length<2&&offers('restart'));
  play('restart');
  assert.deepEqual(s.store,start);
  assert.equal(s.marks,0);
  assert.equal(s.lesson,0);
  assert.equal(s.repeat,false);
  assert.deepEqual(s.stars,[]);
});
