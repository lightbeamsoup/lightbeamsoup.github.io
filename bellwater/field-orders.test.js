import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {blueprint,equip} from './equipment.js';
import {route,isAssignment,delivery} from './industry.js';
import {hour} from './resource-ledger.js';
import {dispatchNotes} from './chronicle.js';
import {history} from './connection.js';
import {gearComparison} from './gear-compare.js';
import {connectionEpisodes,cartOptions,freeRun} from './connection.js';
import {fieldOptions,fieldBrief,fieldPlan,loadsFor,chargeLoad,orderPrice} from './field-orders.js';
import {readWorks,make,collectParcel} from './fabrication.js';
import {worksKeepsakes} from './works-keepsakes.js';
import {replayGroups} from './guild-library.js';

function town(car='people'){
  const s=fresh(0,25);
  for(const k of ['oak','loaves','keeper','saw','work','mill','teach','cast','haul','send-pip','power','ring'])assert.ok(move(s,k,0),k);
  assert.equal(s.works,undefined);
  assert.equal(fieldPlan(s,'seam'),null);
  assert.deepEqual(loadsFor(s,'seam'),[]);
  assert.ok(move(s,car,0));
  assert.equal(s.works.order,'off');
  Object.assign(s.age.results,{firstBell:{choice:'parts'},jobPip:{},jobTess:{}});
  return Object.assign(s,{flour:24,ore:24,timber:48});
}
function storage(t){
  const last=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),bank=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)
  }});
  t.after(()=>{if(last)Object.defineProperty(globalThis,'localStorage',last);else delete globalThis.localStorage});
  return s=>{assert.ok(saveTown(s));return loadTown(0)};
}
function run(s,c,...moves){
  for(const id of moves)assert.ok(play(s,c,id),c.id+' · '+c.state.phase+' · '+id);
}
function finishMine(s,c){
  for(let i=0;i<300&&!c.state.done;i++){
    const t=c.state,v=c.module.view(t,c.ctx);
    const has=id=>v.actions.some(a=>!a.disabled&&a.id===id);
    let order=v.actions[0]?.id;
    if(t.phase==='mine')order=has('climb')?'climb':t.mark==null?'suggest':'cut'+t.mark;
    if(t.phase==='assay')order=has('dry')?'dry':t.mark==null?'show':'square'+t.mark;
    if(t.phase==='terms')order='spring';
    run(s,c,order);
  }
  assert.ok(c.state.done);
}

test('Before the first train nothing is charged. An older paused gallery keeps all prior rules and equipment',t=>{
  const reload=storage(t),s=town();
  const c=openEpisode(s,'seam','guards');
  run(s,c,'meet','level0');
  delete c.ctx.ordersV;
  delete c.ctx.fieldPlan;
  delete s.works;
  const history=structuredClone(s.age.files.seam);
  const recovered=reload(s);
  assert.deepEqual(recovered.works,readWorks());
  const paused=openEpisode(recovered,'seam','load-parts');
  assert.deepEqual(recovered.age.files.seam,history);
  assert.deepEqual(paused.state,c.state);
  assert.equal(recovered.ore,24);
  assert.equal(play(recovered,paused,'use:seal'),false);
  finishMine(recovered,paused);
  assert.equal(recovered.age.keepsakes,undefined);
  assert.ok(replayGroups(recovered,{}).some(g=>g.entries.some(e=>e.id==='seam')));
});

test('New departures charge once. Technique and cargo have independent uses and reproduce after restoring or undoing',t=>{
  const reload=storage(t),s=town();
  s.ore=9;
  const before=structuredClone(s);
  for(const extra of ['load-parts','load-parts-made','load-guards-made','load-bogus']){
    assert.equal(openEpisode(s,'seam',extra),null);
    assert.deepEqual(s,before);
  }
  s.ore=10;
  const c=openEpisode(s,'seam','load-parts');
  assert.equal(s.ore,2);
  assert.equal(c.ctx.order,null);
  assert.equal(play(s,c,'use:seal'),false);
  run(s,c,'meet','level0','use:seal','use:load-parts');
  assert.equal(play(s,c,'use:seal'),false);
  assert.equal(play(s,c,'use:load-scouts'),false);
  assert.ok(fieldOptions(c).every(o=>o.spent));
  const next=reload(s);
  const resumed=openEpisode(next,'seam','load-guards');
  assert.deepEqual(resumed.state,c.state);
  assert.deepEqual(resumed.used,c.used);
  assert.equal(resumed.feedback,c.feedback);
  assert.equal(next.ore,2);
  const undo=undoTrip(next,resumed);
  assert.deepEqual(undo.used,['seal']);
  assert.equal(next.ore,2);
  run(next,undo,'use:load-parts');
  assert.deepEqual(undo.state,c.state);
  finishMine(next,undo);
  assert.equal(next.age.results.seam.dispatch.cargo.cost,8);
  const receipt=dispatchNotes(next,'seam').join(' ');
  assert.match(receipt,/8 ore · Used/);
  assert.match(receipt,/Read the stores ledger/);
  assert.doesNotMatch(receipt,/No extra shipment/);
  assert.equal(worksKeepsakes(next)[0].source,'The Last Lantern');
});

test('A return visit earns one keepsake and one parcel, preserves first decisions and never farms assignments',t=>{
  const reload=storage(t),s=town();
  finishMine(s,openEpisode(s,'seam'));
  s.flour=s.ore=s.timber=0;
  const first=structuredClone(s.age.results);
  for(const load of ['load-parts','load-guards']){
    const c=openEpisode(s,'seam',load);
    run(s,c,'meet','level0','use:'+load);
    finishMine(s,c);
    assert.deepEqual(s.age.results,first);
    assert.equal(s.ore+s.timber+s.flour,0);
    if(load==='load-parts')assert.ok(collectParcel(s,0,'parts'));
    else assert.equal(c.keepsake,undefined);
  }
  const next=reload(s);
  assert.equal(next.works.parts,1);
  assert.equal(collectParcel(next,0,'kits'),false);
  assert.equal(worksKeepsakes(next).filter(k=>k.earned).length,1);
  assert.equal(openEpisode(next,'seam','load-parts-made'),null);
  const paid=openEpisode(next,'kiln','load-parts-made');
  assert.equal(paid.ctx.cargo.stock,'parts');
  assert.equal(next.works.parts,0);
  const after=reload(next);
  assert.ok(openEpisode(after,'kiln'));
  assert.equal(after.works.parts,0);
});

test('Gear preview distinguishes two ways to pack a technique from actually losing it',()=>{
  const s=town();
  Object.assign(s.age.results,{seam:{},[blueprint('seal')]:{}});
  equip(s,'seal');
  const change=gearComparison(s,'seam','lantern');
  assert.ok(change.techniques.some(l=>l.startsWith('Gain')));
  assert.ok(change.techniques.some(l=>l.startsWith('Lose')));
  equip(s,'issue-seal');
  const kept=gearComparison(s,'seam','lantern');
  assert.ok(kept.techniques.some(l=>l.startsWith('Keep')));
  assert.ok(!kept.techniques.some(l=>l.startsWith('Lose')));
});

test('A regional order survives a restore, can be rewound and earns a regional keepsake separately',t=>{
  const reload=storage(t),s=town();
  for(const key of route)s.age.results[key]||={};
  assert.ok(equip(s,'lantern'));
  const c=openEpisode(s,'cPostbag');
  run(s,c,'ren','brin','book','arch','use:lantern');
  assert.equal(c.state.phase,'ring');
  assert.ok(equip(s,'seal'));
  const next=reload(s),later=openEpisode(next,c.id);
  assert.deepEqual(later.state,c.state);
  const undo=undoTrip(next,later);
  assert.equal(undo.state.phase,'arch');
  run(next,undo,'use:lantern','shine');
  assert.equal(worksKeepsakes(next)[4].source,'The unaddressed letter');
  assert.deepEqual(next.age.results.cPostbag.fieldReceipt.used,['lantern']);
  assert.equal(history(next).fieldReceipt,undefined);
  assert.ok(collectParcel(next,4,'kits'));
  assert.equal(next.works.kits,1);
});

test('All major regional loads are separate from the cart, protect reserves, and are free on review',()=>{
  const s=town();
  for(const id of route)s.age.results[id]||={};
  const regions=Object.keys(connectionEpisodes);
  assert.equal(regions.filter(id=>fieldBrief(id).length).length,51);
  const routes=regions.filter(id=>loadsFor(s,id).length);
  assert.equal(routes.length,11);
  assert.ok(!routes.includes(freeRun));
  for(const id of routes){
    assert.equal(cartOptions(s,id).length,0);
    for(const a of loadsFor(s,id)){
      const bill=orderPrice(s,id,a.id);
      assert.equal(bill.cost,bill.stock==='timber'?24:12);
      assert.equal(orderPrice({...s,[bill.stock]:bill.cost},id,a.id),null);
    }
    s.age.results[id]={};
    for(const a of loadsFor(s,id))assert.equal(orderPrice(s,id,a.id).cost,0);
  }
  assert.ok(make(s,'kits'));
  delete s.age.results.cPosts;
  for(const id of regions)if(id!=='cPosts')s.age.results[id]={};
  const c=openEpisode(s,'cPosts','load-scouts-made');
  assert.equal(c.ctx.fieldPlan.load,'load-scouts');
  assert.equal(s.works.kits,0);
  assert.ok(openEpisode(s,c.id));
  assert.equal(s.works.kits,0);
});

test('All ten Industry assignments in a single sitting require tradeoffs even with full stores',()=>{
  const ids=route.filter(isAssignment);
  assert.equal(ids.length,10);
  // Count every mix. Pay raw first, then stored goods, no crafts or parcel claims.
  function count(s,i,hours){
    if(i===ids.length)return {ways:1,max:i};
    if(hours&&i&&i%3===0)for(let h=0;h<hours;h++)hour(s);
    const id=ids[i];
    let ways=0,max=i;
    for(const load of loadsFor(s,id)){
      const bill=load.choices.find(o=>!o.disabled);
      if(!bill)continue;
      const next={...s};
      chargeLoad(next,bill);
      delivery(next,id);
      if(id==='gear')next.age={results:{gear:{drive:'torque'}}};
      const branch=count(next,i+1,hours);
      ways+=branch.ways;
      max=Math.max(max,branch.max);
    }
    return {ways,max};
  }
  for(const car of ['people','freight']){
    const s=town(car);
    assert.deepEqual(count(s,0,0),{ways:0,max:7});
    const prepared={...s,works:{...s.works,parts:2,kits:2}};
    const full=count(prepared,0,0),split=count(s,0,6);
    assert.ok(full.ways>0&&full.ways<3**ids.length);
    assert.ok(split.ways>full.ways&&split.ways<3**ids.length);
  }
});
