import test from 'node:test';
import assert from 'node:assert/strict';
import {agreements,agreementKey} from './agreement.js';
import {episode,outcome,agreementPlan} from './exchange.js';
import {decisionPreview} from './industry-choices.js';
import {connectionEpisodes} from './connection.js';

function trip(key){
  const office=agreements[key]?.name||'Unreadable';
  const town={car:'freight',borough:{},age:{results:{exchange:{office}},gear:{}}};
  const facts={lesson:'ask',chapterKit:'runner',firstCaptain:'Jo',relief:'Ren',host:'reedbank',train:'freight'};
  return {town,facts,cart:'none'};
}
function scene(id,ctx){
  const ep=connectionEpisodes[id],state=ep.initial(ctx);
  const view=()=>ep.view(state,ctx);
  const find=cmd=>view().actions.find(o=>o.id===cmd&&!o.disabled);
  const play=(...cmds)=>{
    for(const cmd of cmds){
      assert.ok(find(cmd),id+' · '+view().title+' · '+cmd);
      ep.act(state,cmd,ctx);
    }
    return state.result;
  };
  return {state,play,find,view};
}
test('All 81 exchange schedules preview their true signature, the alternatives and recovery before signing',()=>{
  const styles=new Set();
  for(let n=0;n<81;n++){
    const town=trip().town;
    delete town.age.results.exchange;
    town.age.results.trial={link:n%2?'ironfall':'larkspur'};
    const ctx={support:{parts:6,guards:6,scouts:6},kit:{standard:'field'},results:town.age.results};
    const state=episode.initial(ctx);
    let projected;
    for(let day=0;day<4;day++){
      const i=Math.floor(n/(3**day))%3;
      episode.act(state,i===2?'town':'pick'+i,ctx);
      projected=episode.view(state).body;
      episode.act(state,i===2?'local':'send',ctx);
      episode.act(state,'next',ctx);
    }
    const before=structuredClone(state),expected=outcome(state);
    assert.ok(projected.includes(expected));
    const preview=decisionPreview(town,{id:'exchange',state},'sign');
    assert.deepEqual(state,before);
    assert.equal(preview.rows[0][1],expected);
    assert.equal(preview.plain.rows[0][1],expected);
    assert.equal(new Set(preview.rows.map(row=>row[1])).size,4);
    assert.equal(preview.rows[0][0],'sign');
    assert.match(preview.repeat,/local stories/);
    assert.match(preview.plain.note,/both through trains/);
    episode.act(state,'sign',ctx);
    assert.equal(state.result.office,expected);
    styles.add(agreementKey(expected));
    town.age.results.exchange=state.result;
    assert.equal(decisionPreview(town,{id:'exchange',state},'sign'),null);
  }
  assert.deepEqual(styles,new Set(Object.keys(agreements)));
});
test('Escort overlap is signaled on the comparison without disclosing the later chapters',()=>{
  const town=trip().town;
  delete town.age.results.exchange;
  const card=()=>decisionPreview(town,{id:'exchange',state:{points:[1,3],local:[]}},'sign').plain.rows[0][2];
  assert.doesNotMatch(card(),/already|courier/);
  town.age.results.ironBell={choice:'guards'};
  assert.match(card(),/Kiln watch/);
  town.car='people';
  assert.match(card(),/passenger coach/);
});
test('The chapter can accept one appropriate exchange favor and must still sign the return',()=>{
  for(const key of Object.keys(agreements)){
    const ctx=trip(key);
    if(key==='ironfall')Object.assign(ctx.facts,{lesson:'brace',chapterKit:'pin'});
    const backup=structuredClone(ctx);
    const hand=scene('cHandoff',ctx);
    hand.play('train','agreement');
    assert.equal(hand.state.done,undefined);
    assert.ok(!hand.find('agreement'));
    const r=hand.play('sign');
    assert.ok(r.independent&&!r.pinSpent);
    assert.ok(r.summary.includes(agreements[key].name));
    assert.deepEqual(ctx,backup);
  }
  for(const key of ['ironfall','seasonal','unrecognized']){
    const hand=scene('cHandoff',trip(key));
    hand.play('home');
    assert.ok(!hand.find('agreement'));
    assert.ok(hand.play('walk','join','sign').independent);
  }
  const ctx=trip('shared');
  ctx.facts.alternate='spare';
  const ready=scene('cHandoff',ctx);
  ready.play('train');
  assert.ok(!ready.find('agreement')&&ready.find('spare'));
});
test('All offices leave the rescue berth and one duty to the player on both through trains',()=>{
  for(const key of Object.keys(agreements))for(const train of ['people','freight']){
    const ctx=trip(key);
    ctx.facts.train=train;
    const flood=scene('cRefuge',ctx);
    if(train==='freight')assert.match(flood.find('launch').detail,/2 warmth/);
    if(key==='seasonal'){
      assert.ok(!flood.find('agreement'));
      flood.play(train==='freight'?'launch':'crane');
    }
    flood.play('agreement');
    assert.ok(!flood.find('agreement'));
    if(key!=='seasonal'){
      assert.ok(!flood.find('drill'));
      if(flood.state.pump)flood.play('key','inn');
      else flood.play('lash','haul');
    }
    const receipt=flood.play('drill');
    assert.ok(receipt.refuge&&receipt.pump&&receipt.summary.includes(agreements[key].name));
    const publicRun=scene('cRefuge',ctx);
    assert.ok(publicRun.play('lash','haul','key','inn','drill').summary.includes('emergency berth stayed clear'));
  }
});
test('A late old or new town can send relief, try again, then sign either bid with the practice winch',()=>{
  for(const key of [...Object.keys(agreements),'missing'])for(const train of ['people','freight']){
    const ctx=trip(key);
    ctx.facts.usedWindow='late';
    const council=scene('cContract',ctx);
    assert.ok(!council.find('winch')&&council.find('day')&&council.find('crane'));
    council.play('relieve','drum','back','relieve','hands','winch','change');
    assert.ok(!council.find('relieve'));
    const r=council.play('winch',train);
    assert.equal(r.train,train);
    assert.equal(r.remedy,'winch');
    assert.equal(ctx.facts.usedWindow,'late');
    ctx.town.borough.lift='joint';
    assert.ok(scene('cContract',ctx).find('winch'));
  }
});
test('An illegible older office grants no guessed favors',()=>{
  assert.equal(agreementKey(undefined),null);
  assert.doesNotMatch(agreementPlan('Unknown'),/escort|cold|extra/);
  assert.ok(!scene('cRefuge',trip('missing')).find('agreement'));
});

test('An archived Crosswind star supplies a brake inspector on a new outing, even for a regular first convoy',()=>{
  const ctx=trip('shared');
  ctx.town.age.results.convoy={freed:true};
  const old=scene('cVessel',ctx);
  old.play('heavy');
  assert.ok(!old.find('inspect')&&old.find('walk'));
  const now=structuredClone(ctx);
  now.town.age.results.convoy.windStar=true;
  const vessel=scene('cVessel',now);
  vessel.play('heavy');
  assert.match(vessel.find('inspect').detail,/crosswind/);
  assert.ok(!old.find('inspect'));
});
