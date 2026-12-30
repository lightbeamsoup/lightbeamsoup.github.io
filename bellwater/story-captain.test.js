import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move} from './campaign.js';
import {route} from './industry.js';
import {connectionIds,history} from './connection.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {readWorks} from './fabrication.js';
import {blueprint,relics} from './equipment.js';
import {captainPlan,followUp,passWatch,crewNight} from './story-captain.js';
import {fieldOptions,fieldPlan,fieldReceipt} from './field-orders.js';
import {crossingAdvice} from './assignments.js';
import {doctrines} from './doctrines.js';
import * as shift from './works-shift.js';

function town(id='shift',method='lining',ally=null){
  const s=fresh(0,25);
  for(const k of ['oak','loaves','keeper','saw','work','mill','teach','cast','haul','send-pip','power','ring','people'])assert.ok(move(s,k,0));
  Object.assign(s,{flour:24,ore:24,timber:48});
  s.company.teams.crewRiver=['mara','orin'];
  for(const key of route){
    if(key===id)break;
    s.age.results[key]={};
  }
  if(connectionIds.includes(id))for(const key of connectionIds){
    if(key===id)break;
    s.age.results[key]={};
  }
  const methods=[method,ally].filter(Boolean);
  s.works=readWorks({built:['bench','ironfall'],methods,method,shared:ally?[ally]:[],ally});
  for(const key of methods){
    s.age.results[relics[key][2]]={};
    s.age.results[blueprint(key)]={};
  }
  return s;
}
function run(s,trip,commands){
  for(const cmd of commands.split(' '))assert.ok(play(s,trip,cmd),trip.id+' · '+trip.state.phase+' · '+cmd);
}
const stock=s=>[s.flour,s.timber,s.ore,s.works.parts,s.works.kits];

test('a crew needs two seats, an explicitly assigned order and permission on this departure',()=>{
  const s=town();
  s.company.teams.crewRiver=['mara'];
  const solo=openEpisode(s,'shift');
  assert.ok(!solo.ctx.captain.ready);
  assert.ok(!play(s,solo,'watch:on'));
  s.company.teams.crewRiver.push('orin');
  assert.ok(!play(s,openEpisode(s,'shift'),'watch:on'));
  const other=town('shift',null);
  other.age.results.jobTess={};
  const untaught=openEpisode(other,'shift');
  assert.equal(untaught.ctx.fieldPlan.tools.lining,'hero');
  assert.ok(!untaught.ctx.captain);
  assert.ok(!play(other,untaught,'watch:on'));
  const hired=town();
  const t=openEpisode(hired,'shift','load-parts');
  const paid=stock(hired);
  assert.equal(t.ctx.fieldPlan.tools.lining,'hero');
  assert.ok(t.ctx.captain.keys.includes('lining'));
  run(hired,t,'lead ivo desk request0 toggle request1 toggle request2 toggle strategy cart express bell');
  assert.deepEqual(t.used,[]);
  assert.ok(!play(hired,t,'crew:lining'));
  assert.ok(!play(hired,t,'night:1=lining'));
  run(hired,t,'watch:on');
  assert.deepEqual(t.used,['load-parts']);
  const undo=undoTrip(hired,t);
  assert.deepEqual(undo.used,[]);
  assert.ok(undo.entrusted);
  run(hired,undo,'watch:off');
  assert.ok(!undo.entrusted);
  run(hired,undo,'auto');
  assert.deepEqual(undo.used,[]);
  assert.deepEqual(stock(hired),paid);
});

test('opening the captain panel can use taught gear but cannot send either order or call a partner',()=>{
  const s=town('cPosts','gauge','lining');
  const t=openEpisode(s,'cPosts','load-scouts');
  const paid=stock(s);
  run(s,t,'watch:on weather rain none');
  assert.deepEqual(t.used,[]);
  assert.equal(t.state.s.saved,0);
  run(s,t,'captain');
  assert.equal(t.state.phase,'captain');
  assert.deepEqual(t.used,['load-scouts']);
  assert.ok(!t.state.L&&!t.state.R&&!t.state.call);
  assert.equal(t.state.s.turn,1);
  assert.match(t.feedback,/winch pull/);
  const undo=undoTrip(s,t);
  assert.deepEqual(undo.used,[]);
  assert.equal(undo.state.phase,'captain');
  assert.ok(!undo.state.s.rings);
  run(s,undo,'battle L pick-move captain');
  assert.equal(undo.state.L,'move');
  assert.deepEqual(undo.used,[]);
  run(s,undo,'battle R pick-wire go captain');
  assert.ok(undo.state.s.dials);
  assert.deepEqual(undo.used,['gauge']);
  s.company.teams.crewRiver=[];
  s.works.method=null;
  const next=JSON.parse(JSON.stringify(s)),live=openEpisode(next,t.id);
  assert.deepEqual(live.captainNotes,undo.captainNotes);
  assert.equal(live.ctx.captain.name,'Mara');
  assert.deepEqual(live.state,undo.state);
  run(next,live,'guard go');
  for(let i=0;i<12&&!live.state.s.end;i++)run(next,live,'captain guard go');
  run(next,live,'file');
  const original=structuredClone(next.age.results.cPosts);
  assert.match(fieldReceipt('cPosts',original.fieldReceipt),/Mara.*Synchronize the lamps/);
  assert.equal(history(next).fieldReceipt,undefined);
  assert.deepEqual(stock(next),paid);
  next.company.teams.crewRiver=['mara','orin'];
  const free=openEpisode(next,t.id,'load-guards');
  assert.equal(free.ctx.cargo.cost,0);
  assert.ok(!free.entrusted);
  run(next,free,'watch:on weather rain none');
  for(let i=0;i<12&&!free.state.s.end;i++)run(next,free,'captain guard go');
  run(next,free,'file');
  assert.deepEqual(next.age.results.cPosts,original);
  assert.deepEqual(stock(next),paid);
});

test('the ally, taught method and machine part share the three ordinary slots across a resumed rescue',()=>{
  const s=town('cPosts','gauge','hook');
  s.works.parts=2;
  const t=openEpisode(s,'cPosts','load-parts-made');
  assert.equal(s.works.parts,1);
  assert.equal(t.ctx.fieldPlan.tools.hook,'ally');
  run(s,t,'watch:on weather rain none captain');
  assert.deepEqual(t.used,['hook']);
  assert.ok(t.state.s.rings);
  run(s,t,'battle captain');
  assert.deepEqual(t.used,['hook','gauge']);
  assert.ok(!play(s,t,'use:reed'));
  run(s,t,'guard go captain');
  assert.deepEqual(t.used,['hook','gauge','load-parts']);
  assert.equal(t.captainNotes.length,3);
  assert.ok(fieldOptions(t).every(a=>a.spent));
  const resumed=openEpisode(s,'cPosts');
  assert.deepEqual(resumed.captainNotes,t.captainNotes);
  const back=undoTrip(s,resumed);
  assert.equal(back.captainNotes.length,2);
  run(s,back,'watch:off use:load-parts');
  assert.deepEqual(back.state,t.state);
  assert.deepEqual(back.used,t.used);
  assert.equal(s.works.parts,1);
});

test('old paused orders remain manual and easy shifts keep the paid load in reserve',()=>{
  const s=town(),t=openEpisode(s,'shift','load-parts');
  run(s,t,'lead ivo desk strategy express bell');
  const file=s.age.files.shift;
  const old=structuredClone(s);
  delete old.age.files.shift.ctx.captain;
  delete old.age.files.shift.ctx.fieldPlan.trained;
  const paused=openEpisode(old,'shift');
  assert.deepEqual(paused.state,t.state);
  assert.ok(!play(old,paused,'watch:on'));
  assert.ok(play(old,paused,'use:load-parts'));
  run(s,t,'watch:on auto');
  assert.deepEqual(t.used,[]);
  assert.equal(file.orders.at(-1),'auto');
  assert.deepEqual(openEpisode(s,'shift').state,t.state);
});

test('the night crew can wait for the ash wind, record its action and restore a coached bell on undo',()=>{
  const s=town();
  s.company.doctrines={crewRiver:'protective'};
  s.company.fields.mara=7;
  const t=openEpisode(s,'shift');
  run(s,t,'lead ivo desk strategy express bell watch:on');
  assert.deepEqual(t.used,['lining']);
  const unspent=undoTrip(s,t);
  assert.ok(unspent.entrusted);
  const before=structuredClone(unspent.state);
  run(s,unspent,'auto');
  const file=s.age.files.shift;
  assert.equal(file.orders.at(-1),'night:1=lining');
  assert.match(unspent.state.log[1].note,/Mara.*Shield this bell/);
  const restored=JSON.parse(JSON.stringify(s));
  const same=openEpisode(restored,'shift');
  assert.deepEqual(same.state,unspent.state);
  assert.deepEqual(same.captainNotes,unspent.captainNotes);
  const again=undoTrip(restored,same);
  assert.deepEqual(again.state,before);
  assert.deepEqual(again.used,[]);
  run(restored,again,'auto');
  assert.deepEqual(again.state,same.state);
});

test('night orders respect doctrine and practice thresholds without granting uses or collecting pledges',()=>{
  function prepared(doctrine,jobs){
    const s=town();
    s.company.doctrines={crewRiver:doctrine};
    s.company.fields.mara=(1<<jobs)-1;
    const t=openEpisode(s,'shift');
    run(s,t,'lead ivo desk strategy steady bell');
    return {s,t};
  }
  for(const doctrine of Object.keys(doctrines))for(const experience of [0,3,6]){
    const {s,t}=prepared(doctrine,experience);
    const old=stock(s);
    assert.equal(t.ctx.captain.experience,experience);
    run(s,t,'watch:on');
    const early=doctrine!=='efficient'&&(experience===6||experience===3&&['protective','instructive'].includes(doctrine));
    assert.equal(t.used.length,Number(early),doctrine+' · '+experience);
    run(s,t,'auto');
    assert.ok(t.used.length<=1);
    assert.deepEqual(t.state.pledges,[]);
    assert.equal(t.state.phase,'report');
    assert.deepEqual(stock(s),old);
  }
});

test('all four night shifts share a single set of charges with no forced success or extra petitions',()=>{
  let helps=0,misses=0,saves=0,complete=0,baseline=0;
  const s=town();
  for(const doctrine of Object.keys(doctrines))for(const policy of ['steady','express','neighbors'])
  for(const operator of ['ivo','fen'])for(const method of ['adapt','pause'])for(const drive of ['torque','speed']){
    s.company.doctrines={crewRiver:doctrine};
    const ctx={kit:{},town:s,results:{},ordersV:1};
    ctx.fieldPlan=fieldPlan(s,'shift',{load:'load-guards'});
    ctx.captain=captainPlan(s,'shift',ctx.fieldPlan);
    const trip={id:'shift',ctx,used:[]};
    let plainClears=0,clears=0;
    for(const night of [0,1,2,3]){
      const t=trip.state=shift.initial(ctx);
      Object.assign(t,{night,phase:'strategy',operator,method,drive,people:true,cart:true,pledges:[0,1,2]});
      shift.act(t,policy);
      if(!t.independent)shift.act(t,'bell');
      const plain=structuredClone(t);
      shift.act(plain,'auto');
      if(!night)assert.ok(passWatch(trip,'watch:on'));
      const copy={state:structuredClone(t),id:'shift',ctx,used:trip.used.slice(),entrusted:true};
      const token=crewNight(trip);
      assert.equal(t.phase,'report');
      assert.equal(t.log.length,shift.nights[night].order.length);
      assert.ok(t.log.slice(t.independent?0:1).every(b=>b.auto));
      assert.equal(t.extra,0);
      assert.deepEqual(t.pledges,[0,1,2]);
      assert.ok(t.cart);
      assert.ok(trip.used.length<=2);
      assert.equal(new Set(trip.used).size,trip.used.length);
      if(shift.passed(t))clears++;
      if(shift.passed(plain)){
        plainClears++;
        assert.ok(shift.passed(t));
      }else if(shift.passed(t))saves++;
      else misses++;
      if(token==='auto')shift.act(copy.state,'auto');
      else{helps++;crewNight(copy,token)}
      assert.deepEqual(copy.state,t);
      assert.deepEqual(copy.used,trip.used);
    }
    if(clears===4)complete++;
    if(plainClears===4)baseline++;
  }
  assert.ok(helps>0&&misses>0&&saves>0);
  assert.ok(baseline>0&&complete>=baseline&&complete<=60);
});

test('captain support cannot open a clue, claim a star or change a branch',()=>{
  const s=town('seam','seal');
  const t=openEpisode(s,'seam','load-scouts');
  assert.ok(!t.ctx.captain);
  run(s,t,'meet level0');
  assert.ok(fieldOptions(t).some(o=>o.move));
  assert.ok(!play(s,t,'watch:on'));
  for(const id of ['cRidgeRamble','cCount','cSignature','cPostbag','trial','exchange','cCouncilPact']){
    assert.equal(captainPlan(s,id,{tools:{seal:'ally'},trained:'seal',load:'load-guards'}),undefined);
  }
  const low=town('seam','seal');
  const guards=openEpisode(low,'seam','load-guards');
  run(low,guards,'watch:on meet level0');
  const f=guards.state;
  f.oil=2;
  const before=structuredClone(f);
  assert.equal(followUp(guards),'crew:load-guards');
  assert.equal(f.escort,f.level);
  assert.deepEqual({...before,escort:f.level,note:f.note},f);
  assert.equal(followUp(guards),undefined);
});

test('Age I kit advice waits for the first marker and never takes an order or uses the gear',()=>{
  for(const kit of ['field','ward','rigging']){
    const s=fresh();
    move(s,'patch');move(s,'loaves');s.age.gear.standard=kit;
    const t=openEpisode(s,'jobMara');
    run(s,t,'accept go7 go14 guard');
    assert.equal(crossingAdvice(t.state),'');
    run(s,t,'go21 go22 guard');
    const before=structuredClone(t.state);
    const note=crossingAdvice(t.state);
    assert.match(note,kit==='ward'?/slam/:kit==='field'?/net/:/Rewire/);
    assert.deepEqual(t.state,before);
    assert.ok(!play(s,t,'watch:on'));
    run(s,t,'kit');
    assert.equal(crossingAdvice(t.state),'');
  }
});
