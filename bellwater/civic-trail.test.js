import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {leave,lastField,packBoard,plan,prepareBoard,readBoard,step} from './board.js';
import {createRun,actions,act,validRun,trailInsights} from './wisp.js';
import {trailHelp,trailNote} from './civic-trail.js';

const now=Date.UTC(2026,4,12,7);
const board=()=>{
  const s=fresh(now,6);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,
    hauled:true,tunnel:true,power:true,third:true,car:'people',flour:0,timber:0,ore:0});
  s.age.results.exchange={};
  prepareBoard(s,now);
  return s;
};
const reload=s=>{s.board=readBoard(JSON.parse(JSON.stringify(s.board.run?packBoard(s.board):s.board)))};
const take=(r,id)=>assert.ok(act(r,id),id+' at '+r.phase);
const stop=(r,type)=>actions(r).find(a=>r.nodes[a.node]?.type===type);
const offer=r=>actions(r).find(a=>a.id==='assist');
const next=r=>actions(r).find(a=>!a.disabled&&a.primary)||actions(r).find(a=>!a.disabled);

test('A led job gets at most one town offer. Atlas and delegated search points keep their existing limits',()=>{
  const s=board();
  Object.assign(s.borough,{quayVote:'pilots',shift:'trial',pipe:true});
  const kinds=['timber','survey','rescue','ore','repair','flour'];
  const plans=()=>kinds.map(k=>plan(s,k,'mara',false,now));
  const before=plans().map(p=>p.evidence);
  assert.deepEqual(kinds.map(k=>trailHelp(s,k)),[undefined,'pilots',undefined,'trial',undefined,undefined]);
  s.borough.valleyVote='relays';
  assert.deepEqual(plans().map(p=>p.kit.trailAid),['relays','pilots','relays','trial','relays','relays']);
  assert.deepEqual(plans().map(p=>p.evidence),before);
  for(const k of kinds)assert.equal(plan(s,k,'mara',false,now,true).kit.trailAid,undefined);
  Object.assign(s.borough,{quayVote:'yard',shift:'pipe',valleyVote:'kitchens'});
  assert.deepEqual(plans().map(p=>p.kit.trailAid),['yard',undefined,undefined,undefined,'pipe','kitchens']);
  s.borough.shift='evening';
  assert.equal(trailHelp(s,'repair'),undefined);
  assert.equal(trailHelp(s,'rescue'),'evening');
});

test('Town help replaces one stop across all eligible ages, with unchanged clue, stamina and cargo limits',()=>{
  for(const [id,kind,era,type,load,rest,key] of [
    ['yard','timber',1,'cargo',1,1],['pilots','survey',1,'camp',1,0,true],
    ['evening','rescue',2,'threat',1,1],['pipe','repair',2,'relic',1,1],
    ['trial','ore',2,'cargo',2,0],['trial','ore',2,'relic',2,0],
    ['kitchens','flour',3,'cargo',1,2],['kitchens','flour',3,'camp',1,2],['relays','ore',3,'camp',0,1,true]
  ])for(let age=era;age<=3;age++)for(let seed=0;seed<16;seed++){
    const kit={age:Math.min(2,age),combat:age,duty:age,passage:true,trailAid:id,tool:seed%2?'lamp':'line'};
    const r=createRun(seed,kind,kit);
    assert.ok(trailNote(id));
    assert.equal(act(r,'assist'),false);
    if(type==='threat'||type==='relic'){
      take(r,stop(r,'cargo').id);
      take(r,'haul');
      take(r,stop(r,'duty').id);
      if(age===3)take(r,'duty-lark');
      else{take(r,'duty-high');take(r,'duty-relief')}
    }
    const node=stop(r,type);
    take(r,node.id);
    const help=offer(r);
    assert.ok(node.detail.includes(help.label));
    const baseline=structuredClone(r);
    delete baseline.kit.trailAid;
    assert.deepEqual(actions(r).filter(a=>a.id!=='assist'),actions(baseline));
    const added=Math.min(3-r.load,load);
    const stamina=Math.min(4,r.stamina+rest);
    take(r,'assist');
    assert.equal(r.phase,'travel');
    assert.equal(r.load,baseline.load+added);
    assert.equal(r.stamina,stamina);
    assert.equal(r.clue,!!key);
    assert.equal(r.find,false);
    assert.equal(r.turns,undefined);
    assert.ok(validRun(r));
    while(!r.done){
      assert.equal(act(r,'assist'),false);
      take(r,next(r).id);
    }
    assert.ok(r.orders.length<=21&&r.load<=3&&r.stamina<=4);
    assert.ok(trailInsights(r).some(line=>line.includes(help.label)));
    assert.ok(validRun(r));
  }
});

test('The rescue crew cannot join mid-fight. At full stamina relay service gives a shield, not a clue',()=>{
  const kit={age:2,combat:3,duty:3,passage:true};
  const r=createRun(9,'rescue',{...kit,trailAid:'evening'});
  take(r,stop(r,'threat').id);
  assert.ok(offer(r));
  take(r,'block');
  assert.equal(r.phase,'threat');
  assert.equal(act(r,'assist'),false);
  const relay=createRun(9,'ore',{...kit,trailAid:'relays',lunch:true,bonus:true});
  take(relay,stop(relay,'camp').id);
  assert.match(offer(relay).detail,/Brass key · Shield/);
  take(relay,'assist');
  assert.ok(relay.clue&&relay.shield&&!relay.find);
  assert.ok(validRun(relay));
  assert.equal(createRun(1,'timber',{...kit,trailAid:'trial'}).kit.trailAid,undefined);
});

test('Changing a vote leaves the departure offer and its completed field receipt intact',()=>{
  const s=board();
  s.borough.quayVote='yard';
  assert.ok(leave(s,'timber','mara',false,now));
  s.borough.quayVote='pilots';
  reload(s);
  const cargo=stop(s.board.run,'cargo');
  assert.ok(step(s,cargo.id,now));
  const {label}=offer(s.board.run);
  assert.ok(step(s,'assist',now));
  while(s.board.run){
    reload(s);
    assert.equal(s.board.run.kit.trailAid,'yard');
    assert.ok(step(s,next(s.board.run).id,now));
  }
  reload(s);
  assert.equal(s.board.review.kit.trailAid,'yard');
  assert.ok(lastField(s).insights.some(line=>line.includes(label)));
  assert.ok(leave(s,'timber','mara',false,now));
  assert.equal(s.board.run.kit.trailAid,undefined);
  s.borough.quayVote='yard';
  reload(s);
  assert.ok(step(s,stop(s.board.run,'cargo').id,now));
  assert.equal(offer(s.board.run),undefined);
});
