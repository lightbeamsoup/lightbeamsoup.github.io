import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionEpisodes} from './connection.js';
import {relics,blueprint} from './equipment.js';

function trip(results={},gear={}){
  return {town:{car:'people',seed:13,age:{gear,results}},facts:{},cart:'none',combatRules:2};
}

// Take only orders the player can give. Keep the actual receipts for later outings.
function begin(id,ctx){
  const ep=connectionEpisodes[id],state=ep.initial(ctx);
  function play(...orders){
    for(const cmd of orders){
      const screen=ep.view(state,ctx);
      assert.ok([...screen.actions,...(screen.spots||[])].some(a=>a.id===cmd&&!a.disabled),id+' · '+screen.title+' · '+cmd);
      ep.act(state,cmd,ctx);
    }
  }
  function finish(...orders){
    play(...orders);
    assert.ok(state.done,id);
    Object.assign(ctx.facts,state.result);
    return state.result;
  }
  return {state,play,finish};
}

test('Every traveling bell can spare the last booking for either Reedbank guest',()=>{
  const bookings={
    parts:['class','pump','depot'],
    scouts:['pair','class+guide','iron','iron'],
    guards:['pair','pump+relief','iron','iron']
  };
  for(const [choice,orders] of Object.entries(bookings))for(const crew of ['signal','fitters']){
    const ctx=trip({lineBell:{choice}});
    const r=begin('cCrossing',ctx).finish(...orders,crew,'sign');
    assert.equal(r.guest,crew);
    assert.equal(r.road,choice==='scouts'||crew==='signal');
    assert.equal(r.shelter,choice==='guards'||crew==='fitters');
  }
});

test('The brake trial can keep the practice winch free by bell 7 in every transfer configuration',()=>{
  const offices=['Ironfall workshop','Larkspur workshop','Shared dispatch office','Seasonal service'];
  let total=0;
  for(const office of offices)for(const trainedFirst of office==='Seasonal service'?['ironfall','larkspur']:[''])
  for(const stop of ['market','spur'])for(const route of ['arches','bypass'])
  for(const cart of ['parts','local','none'])for(const car of ['freight','people'])
  for(const drive of ['torque','speed'])for(const road of ['shelf','gallery'])
  for(const choice of ['guards','parts','scouts'])for(const pattern of [null,'gauge']){
    const ctx=trip({exchange:{office},gear:{drive},pass:{road},ironBell:{choice},yard:{},copyGauge:{},jobTess:{}},
      {standard:'rigging',slots:{tess:'lining'},pattern});
    ctx.town.car=car;
    ctx.cart=cart;
    ctx.facts={stop,route,trainedFirst};
    const p=begin('cTransfer',ctx);
    // Coast only on the two-heat slope. Both drives save a bell on one of the other two.
    p.play(cart==='parts'?'jig':'fixed',...(road==='shelf'?['coast','hold','hold']:['hold','hold','coast']));
    const r=p.finish('water','stamp'+p.state.peak,'board');
    assert.equal(r.usedWindow,'early');
    assert.equal(begin('cContract',ctx).finish('winch','freight').remedy,'winch');
    total++;
  }
  assert.equal(total,2880);
});

test('Storm cell, Eira’s name, intact lift and the rubbing can coincide with every rescue loadout',()=>{
  const results={},ids=Object.keys(relics);
  for(const id of ids){
    results[relics[id][2]]={};
    results[blueprint(id)]={};
  }
  for(const standard of ['field','ward','rigging'])for(const pattern of [...ids,null])for(let mask=0;mask<16;mask++){
    const slots={};
    for(let i=0;i<4;i++){
      const id=ids[2*i+((mask>>i)&1)];
      slots[relics[id][0]]=id;
    }
    const ctx=trip(results,{standard,slots,pattern});
    const p=begin('cPosts',ctx);
    p.play('ford','porter','drum',slots.pip==='lantern'?'shoe':'mark','weather','storm','none');
    for(const order of ['guard','move','guard','move','move']){
      const s=p.state.s;
      if(s.end)break;
      const left=s.saved===6?'cover':order;
      const right=s.turn===2?'name':s.link<3?'wire':s.reversed?'guide':'reverse';
      p.play('L','pick-'+left,'R','pick-'+right,'go');
    }
    const r=p.finish('file');
    assert.deepEqual([r.rescueCell,r.heardName,r.machine],[true,true,'reversed']);
    const count=begin('cCount',ctx).finish('stub3','stub6','stub2',mask%2?'home':'watch','rub','leave','lift');
    assert.equal(count.threshold,true);
    assert.equal(count.mailReturn,'lift');
  }
});

test('Either reader can teach both knot boards and leave a deputy a spare wire at either receiver',()=>{
  for(const host of ['reedbank','ironfall','larkspur'])for(const reader of ['pip','courier'])
  for(const receiver of ['school','yard'])for(const cart of ['parts','local','none']){
    const ctx=trip();
    ctx.facts={collar:true,machine:'reversed',rescueTurn:2,rescueTurns:5,rescueOrders:'Cross + Signal',
      rescueAuthors:'You / You',rescueEvidence:'1 safe'};
    const board=begin('cKnots',ctx).finish(reader,'notch2','tug','accept','board','notch3','tug','accept','notch4','tug','accept','runner');
    assert.equal(board.boardTaught,true);
    begin('cDesk',ctx).finish(host,'local','local','guild','key','off','runner');
    const lesson=begin('cLesson',ctx);
    lesson.play('ask','travel','assist');
    if(host==='reedbank')lesson.play('cart');
    lesson.finish('direct');
    ctx.cart=cart;
    const fit=begin('cFitting',ctx);
    fit.play(receiver);
    if(cart!=='parts')fit.play('frame');
    fit.finish('copy',reader==='pip'?'read':'spare','consent');
    ctx.cart='none';
    const r=begin('cHandoff',ctx).finish('train','spare','sign');
    assert.deepEqual([r.line,r.independent,r.pinSpent,r.intervened],[receiver,true,false,false]);
  }
});

test('A safe order can still close the guest booking. Both the order and signature flag the loss',()=>{
  const ctx=trip({lineBell:{choice:'parts'}}),p=begin('cCrossing',ctx);
  const action=id=>connectionEpisodes.cCrossing.view(p.state,ctx).actions.find(a=>a.id===id);
  p.play('class','pump');
  assert.match(action('iron').detail,/No room left/);
  assert.doesNotMatch(action('depot').detail,/No room left/);
  p.play('iron','iron');
  assert.match(action('sign').confirm,/No optional crew/);
  assert.equal(p.finish('sign').guest,'');
});

test('A bypass survey already proves the road, and saved orders walking it again still work',()=>{
  for(const route of ['arches','bypass'])for(const walk of [true,false]){
    const ctx=trip();
    ctx.facts={route,firstCaptain:'Nia',relief:'Ren',host:'reedbank'};
    const p=begin('cSignature',ctx);
    p.play('lead');
    const actions=connectionEpisodes.cSignature.view(p.state,ctx).actions;
    assert.equal(actions.some(a=>a.id==='allow'),route==='bypass');
    if(walk||route==='arches')p.play('prove');
    const result=p.finish('allow','book','sign');
    assert.equal(result.authority,true);
    assert.equal(result.proof,walk||route==='arches');
  }
});

test('Freight can sell exactly one surplus bar on any firing. Other trains promise no spare',()=>{
  for(const sale of [-1,0,1,2]){
    const ctx=trip();
    ctx.facts={train:sale<0?'people':'freight'};
    const p=begin('cCouncilBrake',ctx);
    for(const [turn,batch] of ['001','011','01'].entries()){
      const raw=connectionEpisodes.cCouncilBrake.view(p.state,ctx).actions.find(a=>a.id==='raw');
      assert.match(raw.detail,sale<0?/No surplus/:turn>sale?/already been sold/:/one surplus/);
      if(sale===turn)p.play('raw');
      p.play(...Array.from(batch,k=>'mold'+k),'cast');
    }
    assert.equal(p.finish('right','lower','inspect').councilSales,Number(sale>=0));
  }
});

test('The cable hint distinguishes a valid short line from a route to every house',()=>{
  const ctx=trip();
  ctx.town.seed=1;
  const p=begin('cBrassNetwork',ctx);
  const screen=()=>connectionEpisodes.cBrassNetwork.view(p.state,ctx);
  p.play('river','lay1','lay2','lay3');
  assert.match(screen().hint,/For every house/);
  p.play('lay8');
  assert.match(screen().quote,/Only the hooks/);
  assert.match(screen().hint,/hooks alone/);
  p.play('back');
  assert.match(screen().hint,/For every house/);
  p.play('lay8','lay7','lay6','lay11','lay12','lay13','lay14');
  assert.match(screen().actions.find(a=>a.id==='seal').confirm,/unlinked/);
});
