import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './works.js';
import {valid,ready} from './works-yard.js';
import {lessons,path,adjustment} from './works-apprentice.js';
import {resolve,workload,nights} from './works-shift.js';

const town=(kit={},support={})=>({town:{car:'people'},results:{},kit,support});
function run(id,ctx){
  const m=episodes[id],s=m.initial(ctx),commands=[];
  const view=()=>m.view(s,ctx);
  const has=cmd=>[...view().actions,...view().spots].some(a=>a.id===cmd);
  function move(...ids){
    for(const cmd of ids){
      assert.ok(!s.done&&has(cmd),id+' · '+s.phase+' · '+cmd);
      assert.ok(view().actions.length<=4);
      m.act(s,cmd,ctx);commands.push(cmd);
    }
  }
  const replay=()=>{
    const copy=m.initial(ctx);
    for(const cmd of JSON.parse(JSON.stringify(commands)))m.act(copy,cmd,ctx);
    assert.deepEqual(copy,s);
    m.act(copy,'bogus',ctx);
    assert.deepEqual(copy,s);
    if(s.done)ctx.results[id]=structuredClone(s.result);
  };
  return {s,move,replay,has};
}

test('The yard survey, flood rewind, layout changes and warm opening replay for either civic choice',()=>{
  for(const civic of ['glass','baths']){
    const ctx=town(),{s,move,replay,has}=run('yard',ctx);
    move('walk','lot13','pledge','lot14','lot9','salvage','lot8','lot3','pledge','council',civic,'respond');
    const supplies=[s.parts,s.cover,s.water];
    move('all','undo');
    assert.deepEqual([s.parts,s.cover,s.water],supplies);
    for(let n=0;n<7;n++)move(n%2?'orin':'pump1');
    move('drain','annex');
    for(let n=0;n<8;n++)move('mara');
    move('drain','example','copy');
    assert.ok(ready(s));
    move('lot11','lot14');
    assert.equal(valid(s,'lift'),false);
    assert.equal(has('test'),false);
    move('lot14','lot11','select','pick6','lot5','lot0');
    assert.equal(ready(s),false);
    move('example','copy','test','open');
    for(let i=0;i<5;i++)move('save');
    assert.equal(has('finish'),false);
    move('retry');
    while(s.phase==='open')move(has('serve')?'serve':has('burn')?'burn':has('share')?'share':'save');
    move('finish');replay();
    assert.equal(s.result.civic,civic);
  }
});

test('Every practice route can be demonstrated with no cover, including the mail spur',()=>{
  for(const [lesson,l] of lessons.entries()){
    const s={lesson,goal:0,cover:0,pos:l.map.join('').indexOf('S'),block:-1};
    const trail=path(s);
    assert.ok(trail.length>0);
    assert.ok(trail.every(i=>l.map.join('')[i]!=='!'));
    assert.equal(l.map.join('')[trail.at(-1)],'E');
  }
});
test('Jo can repeat a recorded trip, handle blocked tracks and certify Fen without spare parts',()=>{
  const ctx=town(),{s,move,replay,has}=run('apprentice',ctx);
  move('mentor','pause');
  for(let j=0;j<4;j++){
    move('begin');
    const trail=path(s);
    move('go'+trail[0],'back');
    move(...trail.map(n=>'go'+n),'handoff');
    if(s.phase==='closure'){
      const closed=s.block;
      move('divert');
      const detour=path(s);
      assert.ok(!detour.includes(closed));
      move(...detour.map(n=>'go'+n));
    }
    move('examine');
    const start=structuredClone(s.dials);
    move('part','undo');
    assert.deepEqual(s.dials,start);
    while(!has('sign'))move('lever'+adjustment(s));
    move('sign',j<3?'another':'exam');
  }
  move('trial');
  while(!has('sign'))move('suggest','suggest');
  move('sign','finish');
  replay();
  assert.ok(s.result.mail&&s.result.certified);
  assert.equal(s.result.method,'pause');
});

test('A coached shift can miss a quota and recover. The independent shift uses the same production rules',()=>{
  const ctx=town(),{s,move,replay,has}=run('shift',ctx);
  move('lead','ivo','desk','request1','toggle','strategy','express');
  for(let turn=0;turn<4;turn++){
    if(s.rota.includes(3))move('post'+s.rota.indexOf(3));
    const forecast=resolve(s,s.rota);
    move('bell');
    assert.deepEqual(s.load,forecast.load);
  }
  assert.equal(has('accept'),false);
  assert.ok(s.load[1]<workload(s)[1]);
  move('review','next','return','relief','home','accept','another','drill');
  move('answer1','retry');
  for(let j=0;j<3;j++)move('answer'+j,'continue');
  move('strategy','steady','bell','auto');
  if(has('relief'))move('relief','dock');
  move('accept','another','desk','strategy','neighbors');
  assert.equal(has('bell'),false);
  const model=structuredClone(s);
  move('auto');
  assert.equal(s.log.length,nights[2].order.length);
  for(const rec of s.log){
    assert.ok(rec.auto);
    const p=resolve(model,rec.rota);
    assert.deepEqual(p.load,rec.load);
    assert.equal(p.wear,rec.wear);
    Object.assign(model,p);model.turn++;
  }
  if(has('relief'))move('relief','dock');
  move('accept','office','finish');
  replay();
  assert.equal(s.result.operator,'ivo');
  assert.equal(s.result.shifts[0].extra,'home');
  assert.equal(s.result.shifts[2].unattended,7);
  assert.ok(s.result.maintenance);
});

test('Every episode imports the three support budgets and equipped gear without changing the town',()=>{
  const ctx=town({gauge:true,seal:true,charm:true,standard:'rigging'},{parts:1,scouts:2,guards:1});
  const copy=structuredClone(ctx);
  for(const m of Object.values(episodes)){
    const equipped=m.initial(ctx),bare=m.initial(town());
    assert.equal(equipped.parts-bare.parts,3);
    assert.equal(equipped.cover-bare.cover,2);
    assert.equal(equipped.maps-bare.maps,3);
  }
  assert.deepEqual(copy,ctx);
});
