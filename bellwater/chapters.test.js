import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,elapse,saveTown,loadTown,slotKey,otherTown,townKey,profile} from './campaign.js';
import {openEpisode,play,available} from './chapters.js';
import {nearest,relays,route} from './signals.js';
import {roster} from './guild.js';

function storage(t){
  const data=new Map(),prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(k){return data.get(k)??null},setItem(k,v){data.set(k,v)}
  }});
  t.after(()=>prev?Object.defineProperty(globalThis,'localStorage',prev):delete globalThis.localStorage);
  return data;
}

function advance(...commands){
  const town=fresh(Date.now(),4294967295);
  for(const id of commands)assert.ok(move(town,id,town.at),id);
  return town;
}
function series(town,current,...orders){
  for(const id of orders)assert.ok(play(town,current,id),current.id+' / '+id);
}
function resume(s,id){
  const next=openEpisode(JSON.parse(JSON.stringify(s)),id);
  assert.ok(next);
  return next;
}
const throughTunnel=['patch','loaves','keeper','winch','work','mill','teach','cast','haul','send-pip','power'];
for(const wheel of ['patch','oak'])for(const machine of ['saw','winch']){
  test(wheel+' and '+machine+' finish the landing on the same clock, with no duplicated rewards',()=>{
    const town=fresh(),group=openEpisode(town,'mill');
    assert.equal(openEpisode(town,'order'),null);
    assert.equal(play(town,group,'finish'),false);
    series(town,group,'axle','spill','paddle','strip',wheel,'test');
    assert.equal(group.state.stage,'run');
    series(town,group,'gate','gate','leat','test');
    assert.deepEqual(resume(town,'mill').state,group.state);
    series(town,group,'gate','gate','test','map','stone','bend','finish');
    assert.equal(town.wheel,wheel);
    for(const id of ['loaves','lamp',machine])assert.ok(move(town,id,town.at));
    const order=openEpisode(town,'order');
    const orders=['mill','mill','helper','helper','run','next','mill','mill','helper','run','next','mill',
      'yard','yard','helper','run','orders','send0','board','finish'];
    series(town,order,...orders);
    assert.equal(order.state.result.favors,1);
    assert.deepEqual([town.flour,town.timber],[5,9]);
    const xp=roster(town);
    const again=openEpisode(town,'order');
    series(town,again,...orders);
    assert.deepEqual(roster(town),xp);
    assert.deepEqual([town.flour,town.timber],[5,9]);
    assert.ok(move(town,'quay',town.at));
    assert.equal(town.ore,0);
    assert.ok(available(town,'reedbank'));
    assert.equal(available(town,'forge'),false);
  });
}

test('An unattended week changes stock without rewriting the current shift or removing a discovery',()=>{
  const s=advance('oak','loaves','keeper','winch');
  const t=openEpisode(s,'order');
  series(s,t,'mill','yard');
  elapse(s,s.at+7*24*3600000);
  const restored=resume(s,'order');
  assert.deepEqual(restored.state,t.state);
  assert.equal(restored.ctx.town.flour,0);
  assert.equal(s.flour,24);
  for(const id of ['mill','teach','cast','haul'])assert.ok(move(s,id,s.at));
  elapse(s,s.at+31*24*3600000);
  assert.equal(s.found,true);assert.equal(s.leader,null);
  assert.deepEqual([s.flour,s.timber,s.ore],[24,48,24]);
});
test('Every rail board can be completed from every reachable switch position',()=>{
  for(const [id,b] of relays.entries())for(let mask=0;mask<1<<b.pair.length;mask++){
    if(b.locks.some(i=>(b.mask^mask)&1<<i))continue;
    const target=nearest(id,mask);
    assert.ok(Number.isInteger(target));
    assert.ok(route(b,target).complete);
    assert.ok(b.locks.every(i=>!((mask^target)&1<<i)));
  }
});
function signals(town,mail){
  const group=openEpisode(town,'signal'),s=group.state;
  for(let steps=0;steps<100&&!s.done;steps++){
    const v=group.module.view(s,group.ctx);
    if(s.phase==='board'){
      assert.equal(v.spots.some(a=>a.id==='fix6'),mail&&!s.doneJobs.includes(6));
      series(town,group,mail&&v.spots.length?v.spots[0].id:v.actions[0].id);
    }else if(s.phase==='lit')series(town,group,'continue');
    else{
      const i=relays[s.id].pair.findIndex((_,i)=>(nearest(s.id,s.mask)^s.mask)&1<<i);
      series(town,group,i<0?'send':'flip'+i);
    }
  }
  assert.ok(s.done);
}
function depart(town,service){
  const ride=openEpisode(town,'departure'),s=ride.state;
  series(town,ride,service);
  assert.equal(play(town,ride,'go'),false);
  series(town,ride,'load1','load1');
  assert.equal(s.load,0);
  for(let n=0;n<60&&!s.done;n++){
    const v=ride.module.view(s,ride.ctx);
    if(s.phase==='load'){
      series(town,ride,v.actions.find(a=>!a.disabled&&!s.local.includes(a.id)).id);
    }else series(town,ride,s.phase==='ride'?v.actions.at(-1).id:v.actions[0].id);
    assert.ok(s.load>=0&&s.load<=4);
    if(!s.done)assert.deepEqual(resume(town,'departure').state,s);
  }
  assert.ok(s.done);
  assert.equal(s.aboard.length,0);assert.equal(s.load,0);
  assert.ok(s.delivered.length>=3);
}
for(const mail of [true,false])test('The first train with '+(mail?'all lines and mail':'the two required districts and a missed sign'),()=>{
  const s=advance(...throughTunnel);
  assert.equal(s.sign,false);
  s.age.results.survey={hamlet:mail,relic:mail?'mirror':'line'};
  s.age.results.reedbank={charter:mail?'freight':'school'};
  s.age.skills.pip='dispatch';
  signals(s,mail);
  assert.equal(s.age.results.signal.mail,mail);
  assert.equal(s.age.results.signal.lines.length,mail?8:5);
  assert.ok(move(s,'ring',s.at));
  depart(s,mail?'people':'freight');
  const first=structuredClone(s.age.results.departure);
  assert.equal(first.ina,mail?'seat':null);
  assert.equal(first.stories.length,4);
  depart(s,mail?'freight':'people');
  assert.equal(s.car,first.car);
  assert.deepEqual(first,s.age.results.departure);
});
test('A scout’s chance remains the one they departed with',t=>{
  storage(t);
  const s=advance(...throughTunnel);
  assert.equal(s.chance,88);assert.equal(s.roll,100);
  s.age.skills.pip='track';s.age.results.forge={tool:'lens'};
  assert.ok(saveTown(s));
  assert.equal(loadTown().chance,88);
  assert.equal(loadTown().sign,false);
});
test('Both towns are independent and an old completion keeps its ending and train',t=>{
  const data=storage(t),old=advance(...throughTunnel,'ring','freight');
  delete old.age;delete old.chance;
  data.set(townKey,JSON.stringify(old));
  const s=loadTown();
  assert.ok(s.age.legacy);assert.equal(s.car,'freight');assert.equal(s.ending,'keeper');
  assert.ok(available(s,'reedbank')&&available(s,'forge')&&available(s,'survey'));
  data.set(slotKey(townKey,2),JSON.stringify(fresh()));
  data.set('bellwater.profile','2');
  assert.equal(profile(),2);
  assert.equal(otherTown().wheel,null);
  assert.equal(loadTown().car,'freight');
  assert.notEqual(slotKey('bellwater.belfry.4',1),slotKey('bellwater.belfry.4',2));
});
test('An unreadable order history can be reopened without losing the town',()=>{
  const s=advance('oak','loaves','keeper','saw');
  openEpisode(s,'order');
  s.age.files.order.orders.push('bad');
  assert.equal(openEpisode(s,'order'),null);
  assert.equal(s.age.active,null);
  assert.equal(s.ending,'keeper');
  assert.ok(openEpisode(s,'order'));
});
test('The first sailing changes one hourly output or grants one rank point per person',()=>{
  const base=advance('patch','loaves','keeper','saw','work','quay');
  const results={};
  for(const charter of ['freight','orchard','school']){
    const s=structuredClone(base);
    s.age.results.reedbank={charter};
    elapse(s,s.at+3600000);
    results[charter]=s;
  }
  assert.deepEqual(Object.values(results).map(s=>[s.flour,s.timber,s.ore]),[[1,3,3],[2,2,3],[1,2,3]]);
  const trained=roster(results.school),market=roster(results.freight);
  for(const id of Object.keys(trained))assert.equal(trained[id].xp,market[id].xp+1);
});
