import {test} from 'node:test';
import assert from 'node:assert/strict';
import {threshold} from './threshold.js';
import {solve} from './threshold-solutions.js';
import {route,samples,residual} from './threshold-gate.js';
import {cable,grid,nextHaul} from './threshold-service.js';

const context=(seed=0,standard='ward',facts={})=>({
  town:{seed,age:{gear:{standard,slots:{},pattern:null},results:{}}},facts,cart:'none'
});
function play(ep,t,ctx,cmds){
  for(const cmd of cmds){
    assert.ok(!t.done);
    const view=ep.view(t,ctx);
    assert.ok(view.actions.some(a=>a.id===cmd&&!a.disabled),ep.id+' · '+cmd+' · '+view.title);
    ep.act(t,cmd,ctx);
  }
}
test('A complete passage, both entrances, all readers, plates and services, with empty stores',()=>{
  for(let seed=0;seed<6;seed++){
    const read=seed%3;
    const ctx=context(seed,['ward','field','rigging'][read],{threshold:!!(seed%2)});
    if(seed===3)ctx.town.age.results={seam:{},jobTess:{},kiln:{},apprentice:{}};
    const hard=seed!==0,water=!!(seed%2),service=seed%2?'ridge':'river',plate=seed>2?'quick':'damped';
    for(const ep of threshold){
      const before=structuredClone(ctx);
      const path=solve(ep,ctx,{hard,water,service,plate,reader:read,extras:seed!==2});
      let t=ep.initial(ctx);
      // Reopen a serialized departure halfway and replay the unchanged order list.
      const mid=Math.floor(path.length/2);
      play(ep,t,ctx,path.slice(0,mid));
      const copy=JSON.parse(JSON.stringify(ctx)),u=ep.initial(copy);
      play(ep,u,copy,path.slice(0,mid));
      assert.deepEqual(t,u);
      play(ep,u,copy,path.slice(mid));
      assert.equal(u.done,true);
      const {summary,...facts}=ep.result(u,copy);
      assert.deepEqual(copy,before);
      assert.deepEqual(ctx,before);
      assert.ok(summary.length>10);
      for(const key of Object.keys(facts)){
        assert.ok(key.startsWith('brass'));
        assert.ok(!(key in ctx.facts));
      }
      Object.assign(ctx.facts,facts);
    }
    assert.equal(ctx.facts.brassService,service);
    assert.equal(ctx.facts.brassReader,['Pip','Tess','Eira'][read]);
    assert.equal(ctx.facts.brassPlate,plate);
    assert.equal(ctx.facts.brassPattern,true);
    assert.equal(ctx.facts.brassFirstShelter,hard);
    assert.equal(ctx.facts.brassRescue,true);
    assert.equal(ctx.facts.brassStorm,hard);
    assert.equal(ctx.facts.brassIntact,true);
    assert.equal(ctx.facts.brassShield,seed!==2);
    if(seed!==2){
      assert.equal(ctx.facts.brassFlute,true);
      assert.equal(ctx.facts.brassHelmet,true);
      assert.equal(ctx.facts.brassDistricts,3);
      assert.equal(ctx.facts.brassHouses,54);
    }
  }
});
test('Every tide, every set of filters and both starting points admit all discoveries',()=>{
  const ep=threshold[1];
  for(const brassPath of ['air','water'])for(let seed=0;seed<3;seed++){
    const ctx=context(seed,'rigging',{brassPath}),t=ep.initial(ctx);
    const path=route(t,true);
    assert.ok(path&&path.length);
    play(ep,t,ctx,path);
    assert.equal(t.bits,15);
    play(ep,t,ctx,['resurface']);
    assert.equal(t.bits,15);assert.equal(t.lamp,t.fuel);
    assert.ok(route(t));
  }
  for(let seed=0;seed<7;seed++)for(let i=0;i<3;i++){
    const a=samples(i,seed);
    const solutions=Array.from({length:1<<a.rows.length},(_,n)=>n).filter(n=>residual(a,n)===a.target);
    assert.deepEqual(solutions,[a.take]);
  }
});
test('Breaking the shell gives a real testing spring. Recovery does not consume a ward twice.',()=>{
  const ep=threshold[3],ctx=context(0,'ward',{brassReader:'Pip',brassHelmet:true});
  const t=ep.initial(ctx);
  play(ep,t,ctx,['hard']);
  for(let i=0;i<8&&t.phase==='fight';i++)play(ep,t,ctx,['go1',i%2?'arc':'ward']);
  assert.equal(t.phase,'return');
  play(ep,t,ctx,['again']);assert.equal(t.ward,1);assert.equal(t.turn,0);
  Object.assign(t,ep.initial(ctx));play(ep,t,ctx,['start','go1','arc','go0','copy','go1','arc','go1','copy','go2','arc','go2','copy','go1','arc','leave']);
  const outcome=ep.result(t,ctx);assert.equal(outcome.brassIntact,false);
  Object.assign(ctx.facts,outcome);
  const b=threshold[4],s=b.initial(ctx);
  play(b,s,ctx,['test','spring']);
  assert.ok(b.view(s,ctx).actions.find(a=>a.id==='spring').disabled);
});
test('A short cable is valid. Empty districts and either plate always admit three hard rescues.',()=>{
  const ep=threshold[6],ctx=context(1),t=ep.initial(ctx);
  play(ep,t,ctx,['river']);
  for(let i=0;i<3;i++){
    const path=cable(t,true);assert.equal(path.length,grid(t).length-1);
    if(!i){
      play(ep,t,ctx,['lay1','lay2','lay3','lay8','lay7','lay6','lay11','lay12','lay13','lay14']);
      play(ep,t,ctx,['back','reset']);
      play(ep,t,ctx,['lay1','lay2','lay3','lay8','lay7','lay6','lay11','lay12','lay13','lay14']);
    }else play(ep,t,ctx,path);
    play(ep,t,ctx,['seal']);
  }
  assert.equal(t.complete,2);assert.equal(t.houses,50);
  play(ep,t,ctx,['change','ridge']);assert.equal(t.complete,0);assert.equal(t.houses,0);
  for(const brassService of ['river','ridge'])for(const brassPlate of ['damped','quick']){
    const c=context(0,'field',{brassService,brassPlate,brassDistricts:0}),h=threshold[7],u=h.initial(c);
    play(h,u,c,['storm']);
    for(let k=0;k<3;k++){
      const path=nextHaul(u);
      assert.ok(path.length<=u.limit);
      assert.ok(path.length>=u.limit-1);
      play(h,u,c,[...path,'next']);
    }
    assert.ok(u.done);
  }
});

test('The storm allows both outcomes in eight orders with ordinary kit and no discoveries',()=>{
  const ep=threshold[3],ctx=context(0,'field',{brassReader:'Pip'});
  const t=ep.initial(ctx);
  play(ep,t,ctx,['hard','go0','arc','go1','copy','go2','arc','go1','echo','go2','arc','go2','copy','go1','arc','go0','copy','leave']);
  assert.equal(ep.result(t,ctx).brassIntact,false);
  const u=ep.initial(ctx);
  play(ep,u,ctx,solve(ep,ctx,{hard:true}));
  assert.equal(ep.result(u,ctx).brassIntact,true);
});
