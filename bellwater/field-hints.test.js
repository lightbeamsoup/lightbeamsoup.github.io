import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './chapters.js';
import {fresh} from './campaign.js';
import {roster} from './guild.js';
import {outfit} from './equipment.js';
import {flow} from './mill.js';
import {relays} from './signals.js';
import {lessons,tiles} from './works-apprentice.js';
import {count} from './works-yard.js';
import {constraint,guidance} from './field-hints.js';
import {trailRows} from './mission-help.js';
import {deskRows} from './help-pages.js';

function context(){
  const town=fresh(Date.UTC(2026,11,15),612);
  return {town,crew:roster(town),results:{},kit:outfit(town),support:{parts:1,scouts:1,guards:1},
    cart:'none',facts:{remedy:'day',train:'freight',rescueTurns:6,rescueTurn:4,firstCaptain:'Pip',host:'reedbank',relief:'Nell',captain:'Pip',deputy:'Nell',line:'runner',brassReader:'Pip'},wardenRules:3,convoyRules:2,combatRules:2,serial:0};
}
function journey(id,extra={},ctx=context()){
  const m=episodes[id],state=Object.assign(m.initial(ctx),extra),trip={id,state,ctx},log=[];
  function hint(){
    const v=m.view(state,ctx),before=structuredClone(trip);
    const advice=guidance(trip,v,log);
    assert.deepEqual(trip,before,id);
    assert.doesNotMatch(JSON.stringify(advice),/\b(?:undefined|null|NaN)\b|\[object Object\]/,id);
    if(advice.move)assert.ok([...v.actions,...v.spots||[]].find(a=>a.id===advice.move&&!a.disabled&&!a.closes),id);
    return {...advice,notice:constraint(trip,v,log)};
  }
  function act(cmd){
    const v=m.view(state,ctx);
    assert.ok([...v.actions,...v.spots||[]].find(a=>a.id===cmd&&!a.disabled),id+' · '+cmd);
    m.act(state,cmd,ctx);
    log.push(cmd);
  }
  function follow(until,limit=32){
    for(let i=0;i<limit&&!until();i++)act(hint().move);
    assert.ok(until(),id);
  }
  return {state,act,hint,follow};
}
test('Opening the first hint on every outing leaves state, kit and local supplies unchanged',()=>{
  for(const id of Object.keys(episodes))journey(id).hint();
});
test('Every mill setting can reach a stable test and every signal relay reaches send',()=>{
  for(const wheel of ['oak','patch'])for(const stage of ['run','flood'])
    for(let gate=1;gate<=6;gate++)for(let leat=0;leat<4;leat++)for(let gear=0;gear<2;gear++){
      const trip=journey('mill',{wheel,stage,gate,leat,gear});
      trip.follow(()=>flow(trip.state).stable,10);
      assert.equal(trip.hint().move,'test');
    }
  for(const [id,{mask}] of relays.entries()){
    const trip=journey('signal',{id,mask});
    trip.follow(()=>trip.state.phase!=='relay');
  }
});
test('Landing extras and the entire lift manifest remain possible',()=>{
  const landing=journey('order',{stage:'board',timber:18,flour:11});
  assert.match(landing.hint().notice,/Closes 3/);
  landing.follow(()=>landing.state.sent.length===3);
  const trip=journey('reedbank',{page:'lift'});
  trip.follow(()=>trip.state.loads.length===3);
});
test('The suggested ward preserves all five requests, including the twins’ lane',()=>{
  const trip=journey('yard',{phase:'plan',civic:'glass',found:[0,3,5,9,13]});
  trip.follow(()=>count(trip.state)===5);
});
test('All four operator lessons can reach the gate with both pattern cards',()=>{
  for(const [lesson] of lessons.entries()){
    const trip=journey('apprentice',{phase:'brief',lesson,cover:3});
    trip.act('begin');
    assert.equal(trip.state.pos,tiles(trip.state).indexOf('S'));
    trip.follow(()=>trip.state.phase!=='route',60);
    assert.equal(trip.state.stars.length,2);
  }
});
test('Both school days and mixed manifests work with either rail priority',()=>{
  const wire=journey('cCouncilWire',{fixed:true});
  wire.act('walk2');
  assert.equal(wire.hint().move,'reset');
  wire.follow(()=>wire.state.sent.length===4);
  wire.act('again');
  wire.follow(()=>wire.state.sent.length===4);
  for(const freight of [true,false]){
    const cargo=journey('cCouncilCargo',{freight,spare:true});
    cargo.follow(()=>cargo.state.vote);
  }
});
test('The last guest opening counts real Undo entries, including draft changes',()=>{
  const ctx=context();
  ctx.town.age.results.lineBell={choice:'parts'};
  const trip=journey('cCrossing',{},ctx);
  for(const cmd of ['class','pump','iron'])trip.act(cmd);
  assert.match(trip.hint().notice,/Undo ×1/);
  trip.act('iron');
  assert.match(trip.hint().notice,/Undo ×2/);
  assert.equal(trip.hint().move,undefined);
});
test('A fourth-age Wisp mast describes the sling, not the Age II crane',()=>{
  const rows=trailRows({phase:'duty',kit:{duty:4},stamina:2,load:0});
  assert.match(rows[0][0],/mast/);
  assert.match(rows.flat().join(' '),/double sling/);
});
test('Each rehearsal stage has help, including a set anchor',()=>{
  const s=fresh();
  for(const phase of ['ground','approach','return','complete'])for(const suffix of ['','-set'])
    assert.ok(deskRows('flight-'+phase+suffix,'flight',s)?.length);
});
