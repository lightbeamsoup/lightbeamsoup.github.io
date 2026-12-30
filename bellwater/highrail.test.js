import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './highrail.js';
import {forecast,open,incoming,braced} from './highrail-convoy.js';
import {issue,grades,predict,supply} from './highrail-trial.js';

const profile=(full=false)=>({
  convoyRules:2,
  town:{car:full?'freight':'people'},
  kit:full?{standard:'rigging',gauge:true,hook:true,lantern:true,reed:true}:{},
  results:{gear:{drive:full?'torque':'speed'},yard:{civic:full?'glass':'baths'},shift:{operator:full?'fen':'ivo'}},
  support:full?{scouts:2,guards:2,parts:2}:{}
});
const {pass,convoy,trial}=episodes;
const clone=s=>JSON.parse(JSON.stringify(s));
function valid(v){
  const n=v.actions.length;
  assert.ok(n>0&&n<=4&&v.actions.some(x=>!x.disabled));
  for(const [key,max] of Object.entries({title:26,place:22,kicker:32,body:n===4?92:n===3?90:125,quote:106})){
    assert.ok(v[key].length<=max,v[key]);
    assert.doesNotMatch(v[key],/undefined|NaN/);
  }
  for(const b of v.actions){
    assert.ok(b.label.length<=28,b.label);
    assert.ok(b.detail.length<=(n===4?0:n===3?34:48),b.detail);
  }
}
function move(e,s,c,id){
  const v=e.view(s,c);valid(v);
  assert.ok([...v.actions,...v.spots||[]].some(b=>b.id===id&&!b.disabled),s.phase+' → '+id);
  e.act(s,id,c);assert.deepEqual(s,clone(s));
}
function play(e,c,order,s=e.initial(c)){
  for(const cmd of order.split(' '))move(e,s,c,cmd);
  return s;
}
const trail='plan tea 0 1 1 1 1 0 brake slip back 1 1 2 2 3 3 2 3 3 1 0 1 1 1 advance 0 0 1 inner inner outer outer back 2 1 2 0 1 0 0 3 1 1 1 1 advance 0 0 0 stamp-0 stamp-1 stamp-2 back 1 1 2 1 1 0 1 1 advance'.split(' ').map(x=>x.length===1?'walk-'+x:x).join(' ');
test('Three hikes save alongside the crew. The cub, lens, name and route change the convoy',()=>{
  for(const full of [false,true])for(const road of ['gallery','shelf']){
    const ctx=profile(full),snapshot=clone(ctx);
    const s=play(pass,ctx,trail+' '+road+' file');
    assert.deepEqual(ctx,snapshot);assert.ok(s.done);
    assert.deepEqual(s.result.discoveries,[0,1,2]);
    const again=play(pass,ctx,trail+' '+road+' file');
    assert.deepEqual(again,s);
    const plain=play(convoy,ctx,'begin');
    ctx.results.pass=s.result;
    const escorted=play(convoy,ctx,'review begin');
    assert.equal(escorted.foes[1],0);
    assert.equal(escorted.foes[2],plain.foes[2]-3);
    assert.equal(escorted.name,2);
    if(road==='shelf')assert.equal(escorted.steam,plain.steam+2);
  }
});
test('The pass respects blocked moves, reveals tracks and keeps survey marks after rescue',()=>{
  const ctx=profile(false),s=play(pass,ctx,'plan scope walk-0 walk-0 walk-1');
  assert.equal(s.fixes.length,1);
  const before=clone(s);
  for(const id of ['file','walk-0','walk-2.5','__proto__'])pass.act(s,id,ctx);
  assert.deepEqual(s,before);
  s.hp=1;
  play(pass,ctx,'walk-2 warm',s);
  assert.equal(s.fixes.length,1);
  assert.equal(s.retries,1);assert.equal(s.hp,s.max);
  assert.ok(s.cleared.length);
  const fully=play(pass,profile(true),'plan tea');
  assert.ok(fully.seen.includes(4));
});
test('Hero orders, telegraphs and attacks obey turn boundaries and item effects',()=>{
  const ctx=profile(true),s=play(convoy,ctx,'begin hero-1 sweep');
  assert.deepEqual(incoming(s),[0,0,0]);
  const before=clone(s);
  for(const id of ['on-0','hero-1','call','report'])convoy.act(s,id,ctx);
  assert.deepEqual(before,s);
  play(convoy,ctx,'hero-3 paint on-0',s);
  assert.equal(s.round,2);
  assert.equal(s.mark[0],2);
  assert.equal(forecast(s,0).power,3);
  assert.deepEqual(s.hull,[s.max,s.max,s.max]);
  play(convoy,ctx,'hero-0 arc on-0',s);
  assert.equal(s.foes[0],0);
});
// Alternate lift turns with defense, and spend stored steam between Cranks.
function escortOrder(c,s,free){
  const rescue=s.leg===3&&free;
  if(s.phase==='orders'){
    if(rescue&&(open(s)||s.name<2)&&!s.crew.includes(3))return 'hero-3';
    if(!s.crew.includes(2)&&s.lastCrank!==s.round-1)return 'hero-2';
    if(s.leg===2)return s.crew.includes(3)?'hero-1':'hero-3';
    if(!s.crew.includes(0)&&s.steam)return 'hero-0';
    return s.crew.includes(1)?'hero-3':'hero-1';
  }
  if(s.phase==='skill'){
    if(s.actor===3)return rescue?(s.name<2?'learn':'call'):'blind';
    if(s.actor===2)return 'crank';
    if(s.actor===1)return s.leg===2&&s.steam>=2?'sweep':'pull';
    return s.steam>=3&&s.foes.filter(Boolean).length>=2?'storm':'arc';
  }
  if(s.phase==='target')return convoy.view(s,c).actions.find(a=>!a.disabled).id;
  return {brief:'begin',rest:['armor','rescue','read'][s.leg],lost:'reinforce',end:'report'}[s.phase];
}
function fight(c,free){
  const s=convoy.initial(c),orders=[];
  while(!s.done&&orders.length<220){
    if(s.phase==='brief'&&s.leg===3){
      const v=convoy.view(s,c);
      assert.match(v.body,/Pip.*rescue/);
      assert.doesNotMatch(v.body,/trial sight|safety stop/);
      assert.match(v.effects,/1 sight.*1 safety stop/);
    }
    const cmd=escortOrder(c,s,free);
    move(convoy,s,c,cmd);orders.push(cmd);
  }
  assert.ok(s.done);
  assert.equal(s.result.freed,free);
  assert.deepEqual(s,play(convoy,c,orders.join(' ')));
  return s;
}
test('All four escort encounters work with and without clues, rescue or a disabled core',()=>{
  for(const full of [false,true])for(const found of [false,true])for(const free of [false,true]){
    const ctx=profile(full);
    if(found)ctx.results.pass={discoveries:[0,1,2],road:'shelf',bearings:8};
    assert.ok(fight(ctx,free).defeats<=1);
  }
});
test('Retry rewinds a failed escort to the supplies and name at the siding',()=>{
  const ctx=profile(false),s=play(convoy,ctx,'begin hero-2 patch');
  assert.equal(s.parts,0);
  for(let i=0;i<16&&s.phase!=='lost';i++){
    if(!s.crew.length)play(convoy,ctx,'hero-1 wall on-0',s);
    if(s.phase!=='lost')play(convoy,ctx,'hero-0 mend on-0',s);
  }
  assert.equal(s.phase,'lost');
  play(convoy,ctx,'reinforce',s);
  assert.equal(s.parts,1);assert.equal(s.safety,1);assert.equal(s.round,1);
});
test('The cabinet handles both civic demands and all three manifests run in either order',()=>{
  for(const full of [false,true])for(const link of ['ironfall','larkspur'])for(const road of ['shelf','gallery']){
    const ctx=profile(full);
    ctx.results.pass={road};ctx.results.convoy={freed:full,treaty:full};
    const s=trial.initial(ctx),snapshot=clone(ctx);
    for(let j=0;j<3;j++){
      play(trial,ctx,'board pick-0 pick-1 pick-2 pick-3',s);
      assert.equal(issue(s),'');
      play(trial,ctx,'run',s);
      assert.ok(grades(s).length>=7);
      while(s.phase!=='arrived'){
        if(s.phase==='fork')move(trial,s,ctx,j?'spur':'fast');
        else if(s.phase==='stop')move(trial,s,ctx,'fix');
        else{
          const a=trial.view(s,ctx).actions.find(a=>!a.disabled&&predict(s,a.id).safe);
          move(trial,s,ctx,a?.id||'coast');
        }
      }
      move(trial,s,ctx,'record');
    }
    assert.ok(!supply(s).safe);
    const v=clone(s);trial.act(s,'adopt',ctx);assert.deepEqual(s,v);
    play(trial,ctx,'batch trigger trigger',s);
    assert.ok(supply(s).safe);
    play(trial,ctx,'adopt ironfall rethink '+link+' sign',s);
    assert.equal(s.result.link,link);assert.equal(s.result.siding,2);
    assert.deepEqual(ctx,snapshot);
  }
});
test('Alternate passenger and cargo tickets earn different support before departure',()=>{
  const ctx=profile(false);
  const base=play(trial,ctx,'board pick-0 pick-1 pick-2 pick-3 run');
  const light=play(trial,ctx,'board pick-0 pick-2 pick-3 pick-4 run');
  const heavy=play(trial,ctx,'board pick-1 pick-2 pick-3 pick-5 run');
  assert.equal(light.steam,base.steam+1);
  assert.equal(light.spares,base.spares+1);
  assert.equal(heavy.sight,base.sight+1);
  assert.equal(heavy.buffer,base.buffer+1);
});
test('Old escort logs still replay consecutive steam-only Cranks',()=>{
  const ctx=profile(false);delete ctx.convoyRules;
  const s=play(convoy,ctx,'begin hero-2 crank hero-3 blind');
  const hit=s.foes.slice(),steam=s.steam;
  play(convoy,ctx,'hero-2 crank',s);
  assert.equal(s.steam,Math.min(8,steam+3));
  assert.deepEqual(s.foes,hit);
  play(convoy,ctx,'hero-3 blind hero-1 sweep hero-3 blind hero-2 crank',s);
  assert.deepEqual(s.foes,hit.map(n=>n-2));
});
test('Both sets of Age I specialties still change the pass and convoy',()=>{
  const first=profile(false),second=profile(false);
  first.crew={mara:{skill:'arc'},orin:{skill:'hook'},tess:{skill:'start'},pip:{skill:'track'}};
  second.crew={mara:{skill:'mend'},orin:{skill:'guard'},tess:{skill:'insulate'},pip:{skill:'dispatch'}};
  assert.equal(pass.initial(first).sight,pass.initial(second).sight+1);
  assert.equal(convoy.initial(second).max,convoy.initial(first).max+1);
  const a=play(convoy,first,'begin'),b=play(convoy,second,'begin');
  assert.match(convoy.view(b,second).hint,/Turn 2 ·/);
  assert.doesNotMatch(convoy.view(a,first).hint,/Turn 2 ·/);
  play(convoy,first,'hero-0 arc on-0 hero-1 pull on-1',a);
  play(convoy,second,'hero-0 arc on-0 hero-1 pull on-1',b);
  assert.deepEqual(a.foes,b.foes.map((n,i)=>i<2?n-1:n));
  const wall=play(convoy,second,'begin hero-1 wall on-1');
  assert.deepEqual(wall.guard,[2,8,2]);
  const medic=play(convoy,second,'begin');
  medic.hull[1]=1;
  play(convoy,second,'hero-0 mend on-1',medic);
  assert.equal(medic.hull[1],8);
  a.hull=[2,2,2];play(convoy,first,'hero-2 patch',a);
  assert.deepEqual(a.hull,[7,7,7]);
});

test('Sweep and Crank recharge independently, without blocking another valid order or portrait',()=>{
  for(const leg of [0,2]){
    const c=profile(true),s=convoy.initial(c);
    s.leg=leg;
    play(convoy,c,'begin hero-2 crank hero-1 sweep',s);
    assert.equal(s.round,2);
    if(leg===2)assert.equal(s.lift,6); // Gauge, Rigging and Torque plus automatic rise
    for(const [hero,order] of [['hero-1','sweep'],['hero-2','crank']]){
      move(convoy,s,c,hero);
      const v=convoy.view(s,c),blocked=v.actions.find(a=>a.id===order);
      assert.ok(blocked.disabled);assert.match(blocked.label,/next turn/);
      const before=clone(s);
      convoy.act(s,order,c);assert.deepEqual(s,before);
      move(convoy,s,c,'cancel');
    }
    play(convoy,c,'hero-2 patch hero-1 pull on-0 hero-2 crank',s);
    if(leg===2)assert.equal(s.phase,'rest');
    else play(convoy,c,'hero-1 sweep',s);
  }
  const c=profile(),s=play(convoy,c,'begin hero-2 crank hero-0 storm');
  s.parts=0;s.steam=2;
  const v=convoy.view(s,c);
  assert.ok(v.actions[2].disabled);
  assert.ok(!v.spots.some(a=>a.id==='hero-2'));
  play(convoy,c,'hero-0 mend on-0 hero-2 slam on-1',s);
  assert.equal(s.round,3);
});
test('Pass bearings, the inscription and gear stack without obscuring the Hallow decision',()=>{
  const c=profile(true);
  c.results.pass={discoveries:[0,1,2],bearings:8,road:'shelf'};
  const s=play(convoy,c,'review');
  assert.equal(s.parts,5);
  assert.match(convoy.view(s,c).hint,/Hallow’s name/);
  s.leg=3;
  play(convoy,c,'begin hero-3',s);
  assert.ok(convoy.view(s,c).actions.find(a=>a.id==='call').disabled);
  play(convoy,c,'cancel',s);
  s.foes=[0,17,0];
  assert.match(convoy.view(s,c).quote,/Call Hallow.*brakes.*rescue ends/);
  assert.match(convoy.view(s,c).effects,/1 sight.*1 safety stop/);
  play(convoy,c,'hero-3 call report',s);
  assert.ok(s.result.freed);
  for(const relic of ['seal','lantern']){
    const ctx=profile();ctx.kit[relic]=true;
    const v=convoy.initial(ctx);v.leg=3;
    play(convoy,ctx,'begin hero-3 learn',v);
    assert.equal(v.name,2);
  }
});

test('The station book and coal preview show the actual benefit after passenger and inscription bonuses',()=>{
  const ctx=profile();
  ctx.kit={lantern:true,standard:'rigging'};
  ctx.results.pass={road:'shelf'};
  const s=convoy.initial(ctx);s.phase='rest';s.leg=1;
  play(convoy,ctx,'rescue',s);
  s.phase='rest';
  const v=convoy.view(s,ctx);
  assert.match(v.actions[0].detail,/Lantern.*spare/);
  assert.ok(v.actions[1].disabled);
  play(convoy,ctx,'read review begin',s);
  assert.equal(s.parts,2);assert.equal(s.name,0);
  assert.equal(s.steam,8);
});

test('Crosswind leaves a rotating gust after Sweep, Screen blocks it and shelter exits the challenge',()=>{
  const c=profile(true),s=play(convoy,c,'weather return weather crosswind hero-1 sweep');
  assert.deepEqual(incoming(s),[3,0,0]);
  play(convoy,c,'hero-3 blind',s);
  assert.deepEqual(s.hull,[s.max,s.max,s.max]);
  s.stun.fill(true);
  assert.deepEqual(incoming(s),[0,3,0]);
  s.round++;assert.deepEqual(incoming(s),[0,0,5]);
  s.hull.fill(1);
  play(convoy,c,'hero-2 patch hero-3 paint on-0',s);
  if(s.phase!=='lost'){
    s.hull.fill(1);
    play(convoy,c,'hero-1 wall on-0 hero-0 mend on-0',s);
  }
  assert.equal(s.phase,'lost');
  play(convoy,c,'shelter',s);
  assert.equal(s.crosswind,false);
  assert.deepEqual(incoming(s),incoming(play(convoy,c,'begin')));
  assert.equal(s.parts,s.cache.parts);
});
test('Crosswind works with both outcomes and all gear and clue profiles, with bounded retries',()=>{
  for(const full of [false,true])for(const found of [false,true])for(const free of [false,true]){
    const c=profile(full);
    c.watchReview=true;c.braced=true;
    c.results.pass={discoveries:found?[0,1,2]:[],road:'shelf'};
    const commands=['weather','crosswind'],s=play(convoy,c,commands.join(' '));
    while(!s.done&&commands.length<300){
      const id=s.phase==='disable'?'disable':escortOrder(c,s,free);
      move(convoy,s,c,id);commands.push(id);
    }
    assert.ok(s.done);
    assert.equal(s.result.freed,free);
    assert.equal(s.result.crosswind,true);
    assert.ok(s.defeats<=4);
    assert.deepEqual(s,play(convoy,c,commands.join(' ')));
  }
});
test('Hallow gets a last chance even on a marked hit or an area attack. Old orders play straight through',()=>{
  for(const [command,health,mark] of [['hero-0 arc on-1',8,1],['hero-0 storm',3,0],['hero-2 crank',2,0]]){
    for(const review of [true,false]){
      const c=profile(true);
      if(review)c.watchReview=true;
      const s=convoy.initial(c);
      s.leg=3;play(convoy,c,'begin',s);
      s.name=2;s.foes=[0,health,0];s.mark[1]=mark;
      const before=clone(s);
      play(convoy,c,command,s);
      if(review){
        assert.equal(s.phase,'disable');
        for(const key of ['foes','mark','turns','steam','crew'])assert.deepEqual(s[key],before[key]);
        const rescue=play(convoy,c,'cancel hero-3 call report',clone(s));
        assert.equal(rescue.result.freed,true);
        play(convoy,c,'disable',s);
      }
      assert.equal(s.phase,'end');
      play(convoy,c,'report',s);
      assert.equal(s.result.freed,false);
    }
  }
});
test('A bare passenger train can rescue Hallow in crosswind without clues, spares or safety struts',()=>{
  for(const brace of [true,false]){
    const c=profile(false);
    c.braced=brace;
    c.watchReview=true;
    c.results.pass={discoveries:[],road:'shelf'};
    const s=play(convoy,c,[
      'weather crosswind hero-2 slam on-1 hero-1 wall on-0 hero-2 crank hero-0 arc on-2 hero-2 slam on-0',
      'armor begin hero-0 storm hero-2 crank hero-0 storm hero-3 blind hero-2 crank hero-0 storm',
      'rescue begin hero-2 crank hero-1 wall on-2 hero-1 wall on-0 hero-3 blind hero-2 crank',
      brace?'hero-1 wall on-0 hero-1 wall on-2 hero-3 blind hero-2 crank':'hero-1 sweep hero-0 mend on-0 hero-1 wall on-1 hero-2 crank',
      'read begin hero-2 slam on-0 hero-1 wall on-0 hero-2 slam on-2 hero-1 wall on-1 hero-2 crank',
      'hero-1 wall on-0 hero-0 mend on-2 hero-1 wall on-1 hero-1 wall on-2 hero-3 learn hero-3 call report'
    ].join(' '));
    assert.equal(s.parts,1);assert.equal(s.defeats,0);
    assert.ok(s.result.crosswind&&s.result.freed);
  }
});

test('Mirror Tarn braces against Sweep. A direct Hook earns steam and Pip can strip the brace',()=>{
  const c={...profile(true),braced:true};
  const s=convoy.initial(c);
  s.leg=1;
  play(convoy,c,'begin',s);
  s.steam=4;
  assert.ok(braced(s,0));
  const sweep=play(convoy,c,'hero-1 sweep',clone(s));
  assert.deepEqual(sweep.stun,[false,true,true]);
  const hook=play(convoy,c,'hero-1 pull on-0',clone(s));
  assert.equal(hook.steam,5);
  assert.equal(hook.stun[0],true);
  const repeat=play(convoy,c,'hero-1 pull on-0',{...clone(s),counter:true});
  assert.equal(repeat.steam,4);
  const paint=play(convoy,c,'hero-3 paint on-0',clone(s));
  assert.equal(braced(paint,0),false);
  const legacy=play(convoy,c,'hero-1 sweep',{...clone(s),braced:false});
  assert.deepEqual(legacy.stun,[true,true,true]);
});
