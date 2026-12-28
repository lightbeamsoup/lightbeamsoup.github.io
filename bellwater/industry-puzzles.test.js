import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './iron.js';
import {gearAct,gearView,charges,blend} from './iron-gear.js';
import * as rail from './highrail-trial.js';
import * as jo from './works-apprentice.js';

function compact(v){
  assert.ok(v.body.length<=(v.actions.length>=3?90:125),v.body);
  assert.ok(v.quote.length<=106,v.quote);
  for(const a of v.actions){
    assert.ok(a.label.length<=28,a.label);
    assert.ok(a.detail.length<=(v.actions.length===4?0:v.actions.length===3?34:48),a.detail);
  }
}
test('Both molds flag locally legal placements that strand later stamps. Tess helps only on request',()=>{
  const s=episodes.gear.initial();
  gearAct(s,'begin');
  for(const id of ['seat7','seat2']){
    assert.ok(gearView(s).spots.some(a=>a.id===id));
    gearAct(s,id);
    assert.equal(s.mark,null);
    const v=gearView(s);
    compact(v);
    assert.match(v.body,/Undo 1 stamp/);
    assert.ok(v.actions.find(a=>a.id==='undo').primary);
    gearAct(s,'aim');
    assert.equal(s.mark,'undo');
    gearAct(s,'undo');
    for(let i=0;i<5&&!gearView(s).actions.some(a=>a.id==='lift');i++){
      assert.doesNotMatch(gearView(s).body,/Undo/);
      gearAct(s,'aim');
      assert.ok(Number.isInteger(s.mark));
      gearAct(s,'seat'+s.mark);
    }
    assert.ok(gearView(s).actions.some(a=>a.id==='lift'));
    gearAct(s,'lift');
  }
});

test('Furnace forecasts match the cheapest reachable pour at every heat tolerance',()=>{
  for(const [batch,d] of charges.entries())for(let buffer=0;buffer<=3;buffer++){
    // Enumerate all orders and both choices per trolley, even after finding an exact pour.
    function check(bars,heat,carbon){
      const s={phase:'fire',bars,heat,carbon,batch,buffer,flux:1,note:''};
      const v=gearView(s);
      compact(v);
      const paths=new Map();
      for(const [i,[delta,c]] of d.stock.entries()){
        if(bars.includes(i)||bars.includes(i^1)||heat+delta<1-buffer||heat+delta>9+buffer)continue;
        paths.set(i,check([...bars,i],heat+delta,carbon+c));
      }
      const cost=bars.length===4?Math.abs(heat-d.target)+Math.abs(carbon-d.carbon):Math.min(...paths.values());
      const plan=blend(s);
      assert.equal(plan.cost,cost);
      if(bars.length<4&&Number.isFinite(cost))assert.equal(paths.get(plan.next),cost);
      if(!Number.isFinite(cost))assert.match(v.body,/Heat blocks/);
      else if(cost)assert.ok(v.body.includes(cost+' flux.'),v.body);
      else if(bars.length<4)assert.match(v.body,/Exact blend possible/);
      return cost;
    }
    assert.equal(check([],d.heat,0),0);
  }
});
test('An unaffordable charge gives an exact rewind count. An affordable one can use flux',()=>{
  const s=episodes.gear.initial();
  s.phase='charge';
  for(const id of ['pour','bar1','bar3','hint'])gearAct(s,id);
  assert.equal(s.mark,'undo');
  assert.match(gearView(s).quote,/take back 2 bars/);
  for(const id of ['undo','undo','bar3'])gearAct(s,id);
  assert.equal(s.flux,1);
  assert.match(gearView(s).body,/at least 1 flux/);
  while(s.bars.length<4){
    gearAct(s,'hint');
    assert.ok(Number.isInteger(s.mark));
    gearAct(s,'bar'+s.mark);
  }
  assert.ok(gearView(s).actions.some(a=>a.id==='flux'));
  gearAct(s,'flux');
  assert.equal(s.flux,0);
  assert.ok(gearView(s).actions.some(a=>a.id==='cool'));
});

const tickets=(run,load,ctx={})=>({...rail.initial(ctx),phase:'manifest',runs:[run],load});
test('Every carriage prefix offers the correct number of distinct axle assignments or shortest recovery',()=>{
  const orders=[[]];
  for(const order of orders)if(order.length<4){
    for(let i=0;i<6;i++)if(!order.includes(i))orders.push([...order,i]);
  }
  for(let run=0;run<3;run++){
    const valid=orders.filter(load=>!rail.issue(tickets(run,load)));
    for(const load of orders){
      const s=tickets(run,load),v=rail.view(s);
      compact(v);
      const {count,undo,example}=rail.ticketPlan(s);
      const matches=prefix=>valid.filter(order=>prefix.every((t,i)=>t===order[i]));
      const kept=load.slice();
      while(!matches(kept).length)kept.pop();
      assert.equal(undo,load.length-kept.length);
      assert.equal(count,new Set(matches(load).map(t=>t.slice(0,2).sort().join('')+t.slice(2).sort().join(''))).size);
      assert.ok(matches(kept).some(order=>order.join()===example.join()));
      assert.equal(!!v.actions.find(a=>a.id==='run').disabled,!count||load.length!==4);
      if(undo){
        assert.ok(v.quote.includes('Undo '+undo+' ticket'),v.quote);
        assert.ok(v.actions.find(a=>a.id==='undo').primary);
      }
    }
  }
});
test('Carriage bonuses distinguish balanced loads and reflect the steam cap before departure',()=>{
  assert.match(rail.view(tickets(0,[])).quote,/Mail \+1 spare · Hikers \+1 sight/);
  assert.match(rail.view(tickets(0,[0,1,2,3])).quote,/No extra supplies/);
  assert.match(rail.view(tickets(0,[0,2,3,4])).quote,/\+1 steam, \+1 spare/);
  assert.match(rail.view(tickets(0,[1,2,3,5])).quote,/\+1 stop, \+1 sight/);
  const ctx={kit:{standard:'rigging',gauge:true},results:{gear:{drive:'torque'},shift:{operator:'fen'}}};
  const full=tickets(1,[1,2,3,4],ctx);
  assert.match(rail.view(full).quote,/\+1 steam/);
  assert.match(rail.view(full).quote,/Start with 8 steam/);
  rail.act(full,'run');
  assert.equal(full.steam,8);
});

test('Jo can rewind a trapped shuttle without wasting a map or restarting her lesson',()=>{
  const s=jo.initial({});
  jo.act(s,'mentor');
  jo.act(s,'adapt');
  s.lesson=2;
  jo.act(s,'begin');
  for(const n of jo.path(s))jo.act(s,'go'+n);
  jo.act(s,'handoff');
  assert.equal(s.phase,'closure');
  jo.act(s,'divert');
  jo.act(s,'go21');
  assert.equal(s.cover,0);
  assert.ok(jo.path(s));
  jo.act(s,'go20');
  assert.equal(jo.path(s),null);
  const stuck=jo.view(s);
  compact(stuck);
  assert.match(stuck.body,/Undo 1 move/);
  assert.ok(stuck.actions.find(a=>a.id==='back').primary);
  const maps=s.maps;
  for(const id of ['hint','direct']){
    jo.act(s,id);
    assert.match(jo.view(s).quote,/No map spent/);
    assert.equal(s.maps,maps);
  }
  jo.act(s,'back');
  assert.ok(jo.path(s));
  assert.equal(s.cover,0);
  jo.act(s,'back');
  assert.equal(s.cover,1);
  jo.act(s,'direct');
  assert.equal(s.maps,maps-1);
  assert.equal(s.phase,'complete');
});

test('The optional mail route counts every move back to the last viable square',()=>{
  const s=jo.initial({});
  jo.act(s,'mentor');
  jo.act(s,'adapt');
  s.lesson=3;
  jo.act(s,'begin');
  jo.act(s,'go23');
  for(const n of jo.path(s))jo.act(s,'go'+n);
  jo.act(s,'handoff');
  jo.act(s,'divert');
  for(const n of [16,15,16,17,16]){
    assert.ok(jo.exits(s).includes(n));
    jo.act(s,'go'+n);
  }
  for(let n=3;n>0;n--){
    assert.ok(jo.view(s).body.includes('Undo '+n+' move'));
    jo.act(s,'back');
  }
  assert.ok(jo.path(s));
});
