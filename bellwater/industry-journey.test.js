import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {equip,outfit} from './equipment.js';
import {roster} from './guild.js';
import {nextOrder} from './industry.js';

function station(){
  const s=fresh(0,25);
  for(const order of ['oak','loaves','keeper','saw','work','mill','teach','cast','haul','send-pip','power','ring','freight']){
    assert.ok(move(s,order,0),order);
  }
  assert.equal(nextOrder(s),'firstBell');
  assert.equal(openEpisode(s,'seam'),null);
  assert.equal(openEpisode(s,'firstBell','parts'),null);
  const bell=openEpisode(s,'firstBell');
  assert.equal(play(s,bell,'ring'),false);
  for(const command of ['listen','guards','back','parts','ring'])assert.ok(play(s,bell,command));
  return s;
}

function mine(s,c,vein){
  for(let i=0;i<300&&!c.state.done;i++){
    const t=c.state,v=c.module.view(t,c.ctx);
    const has=id=>v.actions.some(a=>!a.disabled&&a.id===id);
    let order=v.actions[0]?.id;
    if(t.phase==='mine')order=has('climb')?'climb':t.mark==null?'suggest':'cut'+t.mark;
    if(t.phase==='assay')order=has('dry')?'dry':t.mark==null?'show':'square'+t.mark;
    if(t.phase==='terms')order=vein;
    assert.ok(play(s,c,order),t.phase+' '+order);
  }
  assert.ok(c.state.done);
}

test('An Age I freight train and the first dedication pay once. Practice cannot rewrite them',()=>{
  const s=station();
  assert.equal(s.ore,0);
  const c=openEpisode(s,'seam','guards');
  assert.deepEqual(c.ctx.support,{parts:1,guards:1,scouts:0});
  mine(s,c,'spring');
  assert.equal(s.ore,1);
  assert.equal(nextOrder(s),'kiln');
  assert.equal(outfit(s).lantern,true);
  const first=structuredClone(s.age.results);
  const xp=roster(s).pip.xp;
  const bell=openEpisode(s,'firstBell');
  for(const command of ['listen','scouts','ring'])assert.ok(play(s,bell,command));
  mine(s,openEpisode(s,'seam','parts'),'yield');
  assert.deepEqual(s.age.results,first);
  assert.equal(s.ore,1);
  assert.equal(roster(s).pip.xp,xp);
  assert.equal(s.age.results.seam.dispatch.order,'guards');
  assert.equal(s.age.results.seam.dispatch.kit.lantern,false);
});

test('An unaffordable dispatch is atomic. Loading the paid one restores the original equipment and orders',t=>{
  const storage=new Map();
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)
  }});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage});
  const s=station();
  mine(s,openEpisode(s,'seam'),'yield');
  const before=structuredClone(s);
  for(const extra of ['parts','double','__proto__'])assert.equal(openEpisode(s,'kiln',extra),null);
  assert.deepEqual(s,before);
  s.ore=6;
  s.age.skills.mara='arc';
  const c=openEpisode(s,'kiln','parts');
  assert.equal(c.ctx.cost,4);
  assert.equal(s.ore,2);
  assert.ok(play(s,c,c.module.view(c.state,c.ctx).spots[0].id));
  assert.ok(equip(s,'ward'));
  s.age.skills.mara='mend';
  assert.ok(saveTown(s));
  const town=loadTown(0),resumed=openEpisode(town,'kiln','scouts');
  assert.equal(town.ore,2);
  assert.deepEqual(resumed.state,c.state);
  assert.deepEqual(resumed.ctx,c.ctx);
  assert.equal(resumed.ctx.crew.mara.skill,'arc');
  assert.equal(roster(town).mara.skill,'mend');
  assert.equal(resumed.ctx.kit.standard,'field');
  assert.equal(outfit(town).standard,'ward');
  assert.equal(play(town,c,'net'),false);
  // An earlier version charged 3. Resume the exact order, with no surcharge.
  resumed.ctx.cost=3;
  town.ore=3;
  assert.ok(saveTown(town));
  const legacy=loadTown(0);
  assert.equal(openEpisode(legacy,'kiln','guards').ctx.cost,3);
  assert.equal(legacy.ore,3);
});

test('Experience can replace a copying lesson. The original stays equipped and a full support type declines a third unit',()=>{
  const s=station();
  mine(s,openEpisode(s,'seam'),'spring');
  assert.equal(play(s,openEpisode(s,'copyLantern'),'mentor'),false);
  // A lesson already started stays at the original experience level.
  Object.assign(s.age.results,{reedbank:{charter:'school'},forge:{},survey:{hamlet:true},kiln:{},gear:{},yard:{},apprentice:{},shift:{}});
  assert.ok(roster(s).pip.level>=6);
  const prior=openEpisode(s,'copyLantern');
  assert.equal(play(s,prior,'mentor'),false);
  for(const cmd of ['begin','part0','part0','part1','teach'])assert.ok(play(s,prior,cmd));
  Object.assign(s.age.results,{ironBell:{choice:'scouts'},crewBell:{choice:'parts'},pass:{road:'gallery'}});
  s.timber=12;
  assert.equal(openEpisode(s,'convoy','scouts'),null);
  assert.equal(s.timber,12);
  assert.equal(openEpisode(s,'convoy').ctx.support.scouts,2);
  const again=openEpisode(s,'copyLantern');
  assert.ok(play(s,again,'mentor'));
  assert.equal(outfit(s).pattern,'lantern');
  assert.ok(outfit(s).lantern);
  const replay=openEpisode(s,'kiln');
  assert.equal(replay.ctx.support.scouts,2);
  assert.equal(openEpisode(s,'kiln','scouts').ctx.order,null);
});
