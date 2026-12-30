import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectionEpisodes as trips,connectionIds} from './connection.js';
import {guestPossible,offers,possible,status} from './connection-crossing.js';
import {fresh} from './campaign.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {regionBrief,regionMoves} from './tactics-region.js';
import {crossingHint} from './ridge-runs.js';
import {route} from './threshold-gate.js';
import {cable} from './threshold-service.js';

const loads=['load-guards','load-parts','load-scouts'];
const gear=['anchor','hook','lining','gauge','reed','charm','lantern','seal'];
function context(facts={},choice='scouts',seed=11){
  return {town:{seed,car:'people',age:{results:{lineBell:{choice}},gear:{standard:'rigging'}}},
    facts:{train:'freight',remedy:'crane',route:'arches',host:'reedbank',lesson:'protect',firstCaptain:'Nell',
      relief:'Ren',chapterKit:'pin',brassReader:'Pip',brassService:'river',...facts},combatRules:2,cart:''};
}
function exercise(id,ctx=context(),check=()=>{}){
  const ep=trips[id],t=ep.initial(ctx);
  const moves=()=>regionMoves(id,t,ctx);
  const view=()=>ep.view(t,ctx);
  function take(commands){
    for(const cmd of commands.split(' ').filter(Boolean)){
      const v=view();
      if(cmd.startsWith('@')){
        const m=moves().find(m=>m.id===cmd.slice(1));
        assert.ok(m,[id,cmd,v.title]);m.apply();
      }else{
        assert.ok(v.actions.some(a=>a.id===cmd&&!a.disabled),id+' · '+cmd+' · '+v.title);
        ep.act(t,cmd,ctx);
      }
      check(t);
    }
    return t;
  }
  check(t);
  return {t,take,view,moves};
}

// Exercise offers at actual decision points, including alternate route choices.
// Every effect must survive an order-log replay using a serialized snapshot.
test('regional packing lists match usable orders and leave signed choices to the player',()=>{
  const seen=new Set();
  const ids=Object.keys(trips);
  for(const id of ids){
    const brief=regionBrief(id),keys=brief.map(b=>b.id);
    assert.equal(new Set(keys).size,keys.length);
    if(['cContract','cSignature','cStation'].includes(id))assert.deepEqual(brief,[]);
    else assert.ok(brief.length,id);
    if(keys.some(k=>k.startsWith('load-')))assert.deepEqual(keys.filter(k=>k.startsWith('load-')).sort(),loads);
    for(const b of brief){
      assert.ok([...gear,...loads].includes(b.id)&&b.label&&b.detail&&b.phase,id);
      seen.add(id+'/'+b.id);
    }
    assert.deepEqual(regionMoves(id,{done:true},{}),[]);
  }
  for(const id of ['cJunction','cTransfer','cPost','cFitting','cStorm','cRidgeRamble'])
    assert.equal(regionBrief(id).some(m=>loads.includes(m.id)),false);
  for(const id of ['other','constructor',null]){
    assert.deepEqual(regionBrief(id),[]);assert.deepEqual(regionMoves(id,{},{}),[]);
  }
  function visit(id,script='',ctx=context()){
    const snapshot=structuredClone(ctx),brief=regionBrief(id);
    exercise(id,ctx,t=>{
      const before=structuredClone(t);
      const offered=regionMoves(id,t,ctx);
      assert.deepEqual(before,t);
      for(const {apply,...info} of offered){
        const k=id+'/'+info.id;
        if(!seen.has(k))continue;
        seen.delete(k);
        assert.deepEqual(brief.find(b=>b.id===info.id),info);
        function replay(){
          const copy=JSON.parse(JSON.stringify(t));
          const order=regionMoves(id,copy,ctx).find(o=>o.id===info.id);
          const note=order.apply();
          assert.ok(typeof note==='string'&&note.length,k);
          assert.ok(!copy.done&&!copy.result,k);
          assert.notDeepEqual(copy,JSON.parse(JSON.stringify(t)),k);
          assert.ok(trips[id].view(copy,ctx).actions.some(a=>!a.disabled),k);
          return {note,copy};
        }
        assert.deepEqual(replay(),replay());
      }
    }).take(script);
    assert.deepEqual(ctx,snapshot);
  }
  visit('cPostbag','ren brin book arch');
  visit('cCrossing');visit('cCrossing','',context({},'guards'));
  visit('cJunction','plank3 plank2 market spur bank');
  visit('cSurvey','arches east lift back bypass black reed');
  visit('cTransfer','fixed cool');
  visit('cRide','rig loop');
  visit('cPost','trace oven ferry tower');
  visit('cKnots','pip');
  visit('cPosts','weather rain none L pick-arc R pick-ward go L pick-move R pick-wire go');
  visit('cCount');
  visit('cDesk','reedbank local local guild');
  visit('cLesson','protect travel');visit('cLesson','ask travel');
  visit('cFitting','school frame peg3');
  visit('cHandoff','train');visit('cHandoff','train',context({lesson:'ask'}));
  visit('cVessel','heavy walk');
  visit('cRefuge');
  visit('cStorm','flag climb');
  visit('cRelief','walk walk take');
  visit('cCouncilMap','node2');
  visit('cCouncilCove');visit('cCouncilGrove');visit('cCouncilBrake');
  visit('cCouncilBrake','mold0 mold0 mold1 cast mold0 mold1 mold1 cast mold0 mold1 cast');
  visit('cCouncilWire','reverse walk1');
  visit('cCouncilCargo','load0 load2 change load1 load3 load4 sail');
  visit('cCouncilPact');
  visit('cCouncilWatch','Wren Leni delegate');
  visit('cCouncilLocks');visit('cCouncilHarbor','bay0');
  visit('cCouncilLedger');visit('cCouncilExchange');
  visit('cBrassDoor');visit('cBrassSoundings','walk9');
  visit('cBrassVoice','who0');
  visit('cBrassWarden','start go1 ward go1 copy');
  visit('cBrassBench','test');visit('cBrassTrial','tight p0 p1 walk p0 walk');
  visit('cBrassNetwork','ridge');visit('cBrassReturn','start ride');
  visit('cHearthDrift','lane1');
  visit('cHearthDoor','top top');
  visit('cHearthBoat','pupils wait');
  visit('cHearthTable');visit('cHearthSignal','dial1');visit('cHearthKey');
  for(let i=1;i<=6;i++)visit('cRidge'+i);
  visit('cRidgeRamble','timber');
  assert.deepEqual([...seen],[]);
});

test('a field transfer replaces unused aid for one timetable without changing the original service',()=>{
  const ctx=context();
  const original=exercise('cCrossing',ctx);
  assert.deepEqual(original.moves().map(m=>m.id),['anchor','seal']);
  original.take('pair');
  assert.equal(original.moves().length,0);
  original.take('fitters+guide');
  assert.equal(original.moves().length,0);
  original.take('class iron iron sign');
  const changed=exercise('cCrossing',ctx);
  changed.take('@seal');
  assert.equal(changed.moves().length,0);
  changed.take('pair signal+relief pump iron iron sign');
  for(const {t} of [original,changed])assert.ok(t.result.road&&t.result.shelter);
  assert.equal(changed.t.result.guest,'signal');
  assert.equal(original.t.result.guest,'fitters');
  assert.equal(ctx.town.age.results.lineBell.choice,'scouts');
  const late=exercise('cCrossing',ctx);
  late.take('class iron');
  assert.equal(late.moves().length,0);
});

test('emergency gear opens choices while preserving commitments, peak readings and paired orders',()=>{
  const descent=exercise('cTransfer');
  descent.take('fixed coast');
  const coast=()=>descent.view().actions.find(a=>a.id==='coast');
  assert.ok(coast().disabled);
  descent.take('@lining');
  assert.equal(descent.t.peak,3);
  assert.equal(descent.t.heat,1);
  assert.ok(!coast().disabled);
  descent.take('coast hold water stamp3 board');
  assert.ok(descent.t.result.collar);
  const handoff=exercise('cHandoff');
  handoff.take('train @hook sign');
  assert.equal(handoff.t.result.pinSpent,false);
  assert.equal(handoff.t.result.intervened,false);
  const storm=exercise('cStorm');
  storm.take('flag');
  assert.equal(storm.moves().length,0);
  storm.take('climb @anchor send test read hold heat summit');
  assert.equal(storm.t.result.stormBells,4);
  assert.equal(storm.t.result.verified,'hand');
});

test('a shipped crossing line beats the winch on turn one but the guardian remains live',()=>{
  for(const supplied of [false,true]){
    const e=exercise('cPosts');
    e.take('weather rain none'+(supplied?' @load-scouts':'')+' L pick-move');
    assert.equal(e.moves().length,0);
    e.take('R pick-wire go');
    assert.equal(e.t.s.saved,supplied?2:0);
    assert.equal(e.t.s.hp,12);
    assert.equal(e.t.s.link,1);
    assert.ok(!e.t.done);
  }
  const e=exercise('cPosts');
  e.take('weather storm none @gauge @load-scouts L pick-move R pick-wire go');
  assert.equal(e.t.s.link,2);
  assert.equal(e.t.s.saved,2);
  e.take('captain guard go '.repeat(6)+'file');
  assert.equal(e.t.result.rescueTurns,7);
  assert.equal(e.t.result.rescueCell,true);
  const free=exercise('cPosts');
  free.take('weather storm none '+'captain guard go '.repeat(8)+'file');
  assert.equal(free.t.result.rescueCell,true);
});

test('the storm heron rewards the right approach and can still sink a fully charged boat',()=>{
  const free=exercise('cBrassWarden');
  free.take('hard go0 copy go1 wind go1 copy go2 copy go2 ward go1 wind go1 echo leave');
  assert.equal(free.t.result.brassTurns,7);
  const fast=exercise('cBrassWarden');
  fast.take('hard @reed @load-parts go2');
  assert.equal(fast.moves().length,0);
  fast.take('copy go1 copy go0 copy go0 wind go0 echo leave');
  assert.equal(fast.t.result.brassTurns,5);
  for(const e of [free,fast])assert.ok(e.t.result.brassIntact&&e.t.result.brassTracing);
  const failed=exercise('cBrassWarden');
  failed.take('hard @reed @load-parts go0 copy go1 copy go2 copy');
  assert.equal(failed.t.phase,'return');
  assert.equal(failed.t.hp,0);
  assert.ok(!failed.t.result);
  assert.equal(failed.moves().length,0);
});

test('every relief load keeps the berth free and leaves the drill to the player',()=>{
  for(const [order,ending] of [['','lash haul key inn'],['@load-scouts','haul inn'],['@load-guards','lash haul'],['@load-parts','key inn']]){
    const e=exercise('cRefuge');
    e.take(order);
    assert.ok(!e.t.done);
    e.take(ending);
    assert.equal(e.moves().length,0);
    e.take('drill');
    assert.equal(e.t.result.pump,'haul');
    assert.equal(e.t.result.refuge,'inn');
  }
});

test('all three underground maps retain every proof and household with field assistance',()=>{
  for(const seed of [0,1,2]){
    for(const path of ['air','water']){
      for(const key of loads){
        const e=exercise('cBrassSoundings',context({brassPath:path},'guards',seed));
        for(const cmd of route(e.t,true)){
          if(e.moves().some(m=>m.id===key))break;
          e.take(cmd);
        }
        const seen=[...e.t.seen],proofs=e.t.bits;
        e.take('@'+key);
        assert.deepEqual(e.t.seen,seen);
        assert.equal(e.t.bits,proofs);
        e.take(route(e.t,true).join(' ')+' listen');
        assert.ok(e.t.result.brassHelmet&&e.t.result.brassFlute);
      }
    }
    for(const service of ['river','ridge']){
      const e=exercise('cBrassNetwork',context({},'parts',seed));
      e.take(service+' @hook');
      for(let i=0;i<3;i++)e.take(cable(e.t,true).join(' ')+' seal');
      assert.equal(e.t.complete,3);
      assert.equal(e.moves().length,0);
      e.take('sign');
      assert.equal(e.t.result.brassService,service);
    }
  }
});

test('ridge supplies stay on one leg and never grant a flag or parcel',()=>{
  for(let i=1;i<=6;i++)for(const key of loads){
    const e=exercise('cRidge'+i,context({},'scouts',i));
    const before=structuredClone(e.t.map);
    e.take('@'+key);
    assert.equal(e.t.parcels,0);
    assert.equal(e.t.items,0);
    assert.deepEqual(e.t.map,before);
    while(!e.t.done){
      e.take(crossingHint(e.t,true).join(' '));
      assert.equal(e.t.items,2);
      if(!e.t.done){
        assert.equal(e.moves().length,0);
        e.take('cross');
        assert.ok(e.t.cap<=4);
      }
    }
    assert.equal(e.t.parcels,e.t.legs.length);
  }
});

test('every alternate transfer preserves all booked loads, deadlines and any remaining guest opportunity',()=>{
  const modes={parts:'depot',scouts:'guide',guards:'relief'};
  for(const [choice,original] of Object.entries(modes)){
    const ctx=context({},choice);
    function visit(orders){
      const t={orders:[...orders],pair:false};
      for(const {id} of regionMoves('cCrossing',t,ctx)){
        const copy=structuredClone(t);
        regionMoves('cCrossing',copy,ctx).find(m=>m.id===id).apply();
        const next=modes[copy.transfer];
        assert.notEqual(next,original);
        assert.deepEqual(copy.orders,orders);
        assert.ok(possible(next,orders));
        if(guestPossible(original,orders))assert.ok(guestPossible(next,orders));
      }
      if(!status(orders).complete)for(const order of offers(original,orders)){
        const next=[...orders,order];
        if(possible(original,next))visit(next);
      }
    }
    visit([]);
  }
});

test('a paid relay departure survives a break, separate rewinds and a free replay with different gear',()=>{
  const town=Object.assign(fresh(Date.now(),17),{car:'people',ore:24,timber:48,flour:24,third:true,second:true,orin:true});
  const id='cPosts';
  town.age.results={lineBell:{choice:'scouts'},exchange:{},yard:{}};
  for(const key of connectionIds.slice(0,connectionIds.indexOf(id)))town.age.results[key]={};
  const trip=openEpisode(town,id,'load-scouts');
  assert.equal(town.timber,48-trip.ctx.cargo.cost);
  for(const cmd of ['weather','storm','none','use:gauge','use:load-scouts'])assert.ok(play(town,trip,cmd),cmd);
  const after=JSON.parse(JSON.stringify(town));
  after.age.results.jobTess={};
  after.age.gear.slots.tess='lining';
  const loaded=openEpisode(after,id);
  assert.deepEqual(loaded.used,['gauge','load-scouts']);
  assert.ok(loaded.state.s.rings&&loaded.state.s.dials);
  assert.ok(!play(after,loaded,'use:lining'));
  const undone=undoTrip(after,loaded);
  assert.ok(!undone.state.s.rings&&undone.state.s.dials);
  assert.ok(!play(after,undone,'use:gauge'));
  assert.ok(play(after,undone,'use:load-scouts'));
  assert.ok(!play(after,undone,'use:load-scouts'));
  const finish=(e,line)=>{
    for(const cmd of line.split(' '))assert.ok(play(after,e,cmd),cmd);
    for(let n=0;n<12&&!e.state.s.end;n++)for(const cmd of ['captain','guard','go'])assert.ok(play(after,e,cmd),cmd);
    assert.ok(play(after,e,'file'));
  };
  finish(undone,'L pick-move R pick-wire go');
  assert.equal(after.timber,town.timber);
  const original=structuredClone(after.age.results[id]);
  const practice=openEpisode(after,id,'load-parts');
  assert.equal(practice.ctx.cargo.cost,0);
  assert.equal(practice.ctx.fieldPlan.tools.lining,'hero');
  finish(practice,'weather rain none use:load-parts');
  assert.equal(after.ore,town.ore);
  assert.deepEqual(after.age.results[id],original);
});
