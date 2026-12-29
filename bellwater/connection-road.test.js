import test from 'node:test';
import assert from 'node:assert/strict';
import {road} from './connection-road.js';
import {status,offers,possible,lessons} from './connection-crossing.js';

function trip(overrides={}){
  const town={car:'people',machine:'saw',landing:'mill',borough:{},age:{gear:{standard:'rigging'},results:{...overrides}}};
  return {town,facts:{},cart:'none'};
}
function journey(key,ctx){
  const ep=road.find(e=>e.id===key),t=ep.initial(ctx),saved=structuredClone(ctx);
  const view=()=>ep.view(t,ctx);
  const step=(orders)=>{
    for(const id of orders.split(' ')){
      const state=structuredClone(t);
      const choices=view();
      assert.ok(choices.title&&choices.body);
      assert.doesNotMatch(JSON.stringify(choices),/undefined|NaN/);
      assert.deepEqual(t,state);
      assert.equal(new Set(choices.actions.map(a=>a.id)).size,choices.actions.length);
      const action=choices.actions.find(a=>a.id===id);
      assert.ok(action&&!action.disabled,key+' · '+id+' in '+choices.actions.map(a=>a.id));
      ep.act(t,id,ctx);
      assert.deepEqual(JSON.parse(JSON.stringify(t)),t);
    }
  };
  const finish=()=>{
    assert.ok(t.done);
    const {summary,...facts}=ep.result(t,ctx);
    assert.ok(summary);
    assert.doesNotMatch(summary,/undefined|NaN/);
    assert.deepEqual(ctx,saved);
    Object.assign(ctx.facts,facts);
    return facts;
  };
  return {step,view,t,finish};
}

test('A partial exchange never invents a favored town. The seasonal service previews a real teaching choice',()=>{
  for(const office of ['Seasonal service','Shared dispatch office','Ironfall workshop','Larkspur workshop',null]){
    const c=trip({exchange:office?{office,points:[2,2],local:[]}:{}});
    const p=journey('postbag',c);
    p.step('brin ren book');
    if(!office)assert.match(p.view().body,/unreadable/);
    const seasonal=office==='Seasonal service';
    if(seasonal)assert.ok(p.view().actions.every(a=>a.confirm));
    p.step(seasonal?'larkspur':'arch');p.step('check chalk green wool shine');
    const {ring,trainedFirst}=p.finish();
    assert.ok(ring);
    assert.equal(trainedFirst,seasonal?'larkspur':'');
  }
});

test('Live four-bell controls expose every safe draft. No one needs an outside escort to complete the crossing',()=>{
  for(const [choice,mode,target] of [['parts','depot',28],['guards','relief',92],['scouts','guide',92],[null,'own',8]]){
    const ctx=trip({lineBell:{choice}});
    const m=road[1];
    let completed=0;
    function walk(t){
      const done=status(t.orders).complete;
      const v=m.view(t,ctx),pair=v.actions.some(a=>a.id==='pair');
      const all=pair?[...v.actions,...m.view({...t,pair:true},ctx).actions]:v.actions;
      const enabled=new Set(all.filter(a=>!a.disabled&&a.id!=='pair').map(a=>a.id));
      assert.equal(enabled.has('sign'),done);
      if(done){
        assert.ok(v.actions.find(a=>a.id==='sign').confirm);
        const r=m.result(t,ctx),cert=lessons(mode,t.orders);
        assert.equal(r.road,!!cert.road);
        assert.equal(r.shelter,!!cert.shelter);
        completed++;
      }
      assert.ok(enabled.size);
      for(const id of offers(mode,t.orders)){
        const next=[...t.orders,id];
        assert.equal(enabled.has(id),possible(mode,next),mode+' · '+next.join(','));
        if(enabled.has(id)){
          const copy=structuredClone(t);
          m.act(copy,id,ctx);
          assert.deepEqual(copy.orders,next);
          walk(copy);
        }
      }
    }
    walk(m.initial(ctx));
    assert.equal(completed,target);
  }
});

test('Local decking admits both valid joints. A muffled buoy, a false clearance and either survey route are recoverable',()=>{
  for(const cart of ['parts','local','none'])for(const stop of ['market','spur']){
    const ctx=trip();ctx.cart=cart;
    const p=journey('junction',ctx);
    if(cart!=='parts'){
      p.step('plank0');
      assert.match(p.view().quote,/water/);
      p.step(stop==='market'?'plank2 plank3':'plank3 plank2');
    }
    p.step('market spur bank post4 strike quiet post3 strike post4 strike rain clear warn');
    assert.ok(p.view().actions.every(a=>a.confirm));
    p.step(stop);
    assert.deepEqual(p.finish(),{stop,buoys:true,graft:true});
    for(const route of ['arches','bypass']){
      const q=journey('survey',ctx);
      q.step('arches west back bypass white back');
      q.step(route==='arches'?'arches east lift remove drive load sign':'bypass black reed chain rise sign');
      assert.equal(q.finish().route,route);
    }
  }
});

test('Both first berths change a survey without skipping the proof',()=>{
  for(const link of ['ironfall','larkspur']){
    const c=trip({trial:{link}}),p=journey('survey',c);
    p.step(link==='ironfall'?'arches assist':'bypass assist');
    assert.equal(p.t.step,2);
    assert.ok(!p.view().actions.some(a=>a.id==='sign'));
    p.step(link==='ironfall'?'drive load sign':'chain rise sign');
    assert.equal(p.finish().route,link==='ironfall'?'arches':'bypass');
  }
});

test('All 2,304 combinations of transfer, cart, approach, sponsor and inherited Industry choices have a safe brake test',()=>{
  const ep=road[4],windows=new Set();
  let cases=0;
  for(const stop of ['market','spur'])for(const route of ['arches','bypass'])
  for(const cart of ['local','parts','none'])for(const car of ['freight','people'])
  for(const drive of ['speed','torque'])for(const road of ['gallery','shelf'])
  for(const choice of ['guards','parts','scouts'])for(const office of ['Ironfall workshop','Larkspur workshop','Shared dispatch office','Seasonal service'])
  for(const pattern of [null,'gauge']){
    const ctx=trip({exchange:{office},gear:{drive},pass:{road},ironBell:{choice},yard:{},copyGauge:{}});
    // The signature can be left at home even with a pressure-dial pattern.
    if(!pattern){ctx.town.age.results.jobTess={};ctx.town.age.gear.slots={tess:'lining'}}
    ctx.town.age.gear.pattern=pattern;ctx.town.car=car;
    ctx.facts={stop,route};ctx.cart=cart;
    const start=ep.initial(ctx);
    ep.act(start,cart==='parts'?'jig':'fixed',ctx);
    const play=(t)=>{
      if(t.phase==='bench'){
        const max=car==='freight'||choice==='parts'?4:3;
        assert.ok(t.peak<=max);
        const r=ep.result(t,ctx);
        windows.add(r.usedWindow);
        return;
      }
      const options=ep.view(t,ctx).actions;
      assert.ok(options.some(a=>!a.disabled));
      for(const a of options){
        if(a.disabled)continue;
        const copy={...t};
        ep.act(copy,a.id,ctx);
        play(copy);
      }
    };
    play(start);
    cases++;
  }
  assert.equal(cases,2304);
  assert.deepEqual(windows,new Set(['early','late']));
});

test('The bypass can still meet the lift with a fixed jig. Late trials release only the public bids for the landing',()=>{
  const c=trip({pass:{road:'shelf'},gear:{drive:'speed'}});c.cart='local';
  c.facts={route:'bypass',stop:'market'};
  const p=journey('transfer',c);
  p.step('stops back fixed hold hold hold water stamp0');
  assert.equal(p.t.phase,'read');
  p.step('stamp1');
  assert.ok(p.view().actions[0].confirm);
  p.step('board');
  assert.equal(p.finish().usedWindow,'late');
  const q=journey('contract',c);
  assert.ok(q.view().actions.find(a=>a.id==='winch').disabled);
  c.town.borough.lift='joint';
  assert.equal(journey('contract',c).view().actions.find(a=>a.id==='winch').disabled,false);
});

test('All public landing agreements preserve both train contracts and distinct first trips',()=>{
  for(const train of ['freight','people'])for(const remedy of ['winch','crane','day'])for(const charter of ['school','freight','orchard']){
    const ctx=trip({reedbank:{charter},trial:{link:'ironfall'}});
    const q=journey('contract',ctx);
    q.step('lock day change '+remedy);
    assert.ok(q.view().actions.filter(a=>a.confirm).length===2);
    q.step(train);
    assert.deepEqual(q.finish(),{remedy,train});
    const r=journey('ride',ctx);
    r.step('rig single loop');
    r.step(train==='freight'?'move1 move2 land':'move2 move1 pass move1 move2 land');
    r.step(remedy+' open');
    assert.equal(r.finish().launch,train==='freight');
    assert.equal(ctx.town.car,'people');
    assert.equal(ctx.town.age.results.trial.link,'ironfall');
  }
});

test('Each route draws evidence at rest, including the viaduct supports, boarding marks and both boats',()=>{
  const ctx=trip();
  const canvases=new Set();
  function surface(){
    const marks=[];
    const canvas={ownerDocument:{createElement:surface}};
    const gradient=()=>({addColorStop(){}});
    const c={canvas,save(){},restore(){},createLinearGradient:gradient,createRadialGradient:gradient,
      drawImage(){marks.push('plate')},
      fillRect(x,y,w,h){marks.push([x,y,w,h,this.fillStyle].join(','))},
      strokeText(){},fillText(v){marks.push(v)}};
    canvas.getContext=()=>c;
    canvas.marks=marks;
    return canvas;
  }
  for(const [i,state] of [
    [0,{phase:'ring'}],[1,{orders:['depot','class','pump']}],[2,{phase:'sound',buoy:4}],
    [2,{phase:'graft'}],[2,{phase:'deck',planks:[3]}],[2,{phase:'walk',walks:['market','spur']}],
    [3,{path:'arches',step:3}],[3,{path:'bypass',step:2}],
    [4,{phase:'run',heat:1,bell:3,slope:1,peak:3}],[5,{remedy:'crane'}],
    [6,{step:2,moved:1}],[6,{step:2,moved:2}]
  ]){
    ctx.facts.train=state.moved===1?'people':'freight';
    const canvas=surface();
    road[i].overlay(canvas,state,ctx,0);
    assert.ok(canvas.marks.length>20);
    const picture=canvas.marks.join('|');
    assert.doesNotMatch(picture,/NaN|undefined/);
    assert.ok(!canvases.has(picture));
    canvases.add(picture);
  }
});
