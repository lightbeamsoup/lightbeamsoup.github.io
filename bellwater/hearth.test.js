import assert from 'node:assert/strict';
import test from 'node:test';
import {hearth,paintHearth} from './hearth.js';
import {tilt,aimed,canLand} from './hearth-rules.js';

function trip(i,ctx,s=hearth[i].initial(ctx)){
  const ep=hearth[i],before=structuredClone(ctx);
  function view(){
    const last=structuredClone(s);
    const v=ep.view(s,ctx);
    assert.deepEqual(s,last);
    assert.ok(v.title&&v.body&&v.status.length&&v.actions.some(a=>!a.disabled));
    assert.equal(new Set(v.actions.map(a=>a.id)).size,v.actions.length);
    assert.doesNotMatch(JSON.stringify(v),/undefined|NaN/);
    for(const b of v.spots||[]){
      assert.ok(v.actions.some(a=>a.id===b.id&&!a.disabled));
      assert.ok(b.x-b.w/2>=0&&b.y-b.h/2>=0&&b.x+b.w/2<=384&&b.y+b.h/2<=180);
    }
    return v;
  }
  function send(line){
    for(const id of line.split(' ')){
      const v=view();
      assert.ok(!s.done&&v.actions.some(a=>a.id===id&&!a.disabled),ep.id+' · '+v.title+' · '+id);
      ep.act(s,id,ctx);
      assert.deepEqual(s,JSON.parse(JSON.stringify(s)));
    }
    assert.deepEqual(before,ctx);
    return s;
  }
  function sign(id){
    assert.ok(view().actions.find(a=>a.id===id)?.confirm);
    send(id);
    assert.ok(s.done);
    const {summary,...rest}=ep.result(s,ctx);
    assert.ok(summary&&!/undefined|NaN/.test(summary));
    assert.ok(Object.keys(rest).every(k=>k.startsWith('hearth')));
    Object.assign(ctx.facts,rest);
    return rest;
  }
  return {view,send,s,sign};
}

const ctx=()=>({town:{age:{results:{}},life:{family:{}}},facts:{}});
test('Day school · all 64 combinations lead to two active teachers with separate first classes',()=>{
  for(let n=0;n<64;n++){
    const c=ctx(),f=c.facts;
    f.keeper=n%2?'home':'watch';
    const first=trip(0,c);
    first.send('lane0 lane1 lane2 lane1 lane0 lane2');
    assert.equal(first.s.marks,2);
    first.sign(n&1?'light':'chart');
    const second=trip(1,c);
    second.send('top top foot swing top swing');
    second.sign(n&2?'jig':'chime');
    const third=trip(2,c);
    third.send('bread dock1 pupils dock0 tide axle dock2 pilot');
    third.sign(n&4?'orin':'tess');
    const fourth=trip(3,c);
    fourth.send('seat3 seat0 seat1 seat2 serve');
    fourth.send(f.hearthMentor==='orin'?'pass1 pass2 pass0':'pass0 pass2 pass1');
    fourth.sign(n&8?'keeper':'porter');
    const fifth=trip(4,c);
    fifth.send(f.hearthJo==='jig'?'dial2 dial1 dial1 dial0 dial0 flash':'dial2 dial1 dial1 dial1 dial0 dial0 dial0 flash');
    fifth.sign(n&16?'pilot':'beacon');
    const sixth=trip(5,c);
    sixth.send('tower boat ring boat tower ring '+(n&8?'boat':'tower')+' ring check');
    assert.equal(sixth.s.helped,n&16?'tower':'boat');
    sixth.send(n&32?'nia bank2 bank1 bank0':'jo part1 part2 part0');
    const r=sixth.sign('hang');
    assert.equal(r.hearthPupil,n&32?'cartographer':'fitter');
    assert.deepEqual([r.hearthHeir,r.hearthSteward],n&32?['nia','jo']:['jo','nia']);
  }
});
test('A missed star costs just that bend. Every offered lane leaves a path home',()=>{
  const c=ctx(),ep=hearth[0];
  c.town.life.family.bank='eddies';
  const a=trip(0,c);
  assert.match(a.view().body,/always came back/);
  a.send('lane0 lane2');assert.equal(a.s.col,1);
  let routes=0;
  function check(s){
    if(s.col===6){assert.equal(s.row,2);assert.equal(s.marks,2);routes++;return}
    let advances=0;
    for(const a of ep.view(s,c).spots){
      const next=structuredClone(s);
      ep.act(next,a.id,c);
      if(next.col>s.col){advances++;check(next)}
    }
    assert.ok(advances);
  }
  check(ep.initial(c));assert.ok(routes>4);
});
test('An overloaded latch can be corrected in place. Pins can always be lifted after testing',()=>{
  const c=ctx();c.town.life.family.bench='notes';
  const p=trip(1,c);
  assert.match(p.view().body,/thumbprint/);
  p.send('top top foot swing top foot swing');
  assert.equal(tilt(p.s),1);
  p.send('pull');assert.equal(tilt(p.s),0);
  p.send('clear');assert.equal(tilt(p.s),5);
  p.send('top top top foot swing');p.sign('chime');
});
test('Both lessons alter low water. A mistaken landing keeps the load and the tide',()=>{
  for(const hearthNia of ['light','chart']){
    const c=ctx();c.facts.hearthNia=hearthNia;
    const p=trip(2,c);
    assert.ok(!canLand(p.s,0));
    p.send('pupils dock1');assert.equal(p.s.aboard,0);assert.equal(p.s.bell,0);
    if(hearthNia==='light'){
      assert.ok(p.view().actions.find(a=>a.id==='dock0').disabled);
      p.send('wait');
    }
    p.send('dock0');
    assert.equal(p.s.power,false);
    assert.deepEqual(p.s.landed,[0]);
  }
});
test('Eira keeps her watch. Seating and a gift can each be reconsidered',()=>{
  const c=ctx();
  Object.assign(c.facts,{keeper:'watch',hearthMentor:'tess'});
  const a=trip(3,c);
  assert.match(a.view().body,/Eira’s relief/);
  a.send('seat3 seat0 seat2 seat1 serve');
  assert.ok(!a.s.full);
  a.send('lift lift seat1 seat2 serve pass1');
  assert.deepEqual(a.s.passed,[]);
  a.send('pass0 pass2 pass1');a.sign('porter');
});
test('The mirror hint solves all 64 starting positions',()=>{
  for(let i=0;i<64;i++){
    const c=ctx(),a=trip(4,c);
    a.s.angles=[i%4,(i>>2)%4,i>>4];
    for(let j=2;j>=0;j--){
      for(let k=0;k<3&&a.s.angles[j]!==aimed[j];k++)a.send('dial'+j);
    }
    assert.deepEqual(a.s.angles,aimed);
    a.send('flash');a.sign('beacon');
  }
});
test('A fog drill can reset without consuming the porter’s help or changing a guild seat',()=>{
  const c=ctx();
  Object.assign(c.facts,{hearthGuest:'porter',hearthMethod:'pilot',hearthMentor:'orin'});
  const p=trip(5,c),start=structuredClone(p.s);
  p.send('boat tower boat');assert.equal(p.s.left,'tower');
  p.send('erase boat ring boat ring tower ring again');
  assert.deepEqual(p.s,start);
});
test('Family album paints all six distinct scenes, including when the game passes a campaign ID',()=>{
  const town=ctx().town;
  const styles=new Set();
  for(const ep of hearth){
    const id='cH'+ep.id.slice(1),calls=[];
    const gradient=()=>({addColorStop(){}});
    const canvas={width:0,height:0,getContext:()=>c};
    const c=new Proxy({canvas,createLinearGradient:gradient,createRadialGradient:gradient},{
      get:(o,k)=>o[k]||((...args)=>{assert.ok(!args.some(Number.isNaN));calls.push([k,...args])})
    });
    town.age.results[id]={hearthHeir:'jo'};
    paintHearth(canvas,town,id);
    assert.equal(canvas.width,384);assert.equal(canvas.height,180);
    assert.ok(calls.length>300);
    styles.add(JSON.stringify(calls));
  }
  assert.equal(styles.size,6);
});
