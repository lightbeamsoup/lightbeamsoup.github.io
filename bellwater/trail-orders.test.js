import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {lastField,leave,packBoard,plan,prepareBoard,readBoard,step} from './board.js';
import {relics,blueprint} from './equipment.js';
import {act,actions,createRun,summary,trailInsights,validRun} from './wisp.js';
import {trailGear,trailPlan,trailBrief} from './trail-orders.js';

const kinds=['timber','flour','ore','rescue','survey','repair'];
const now=Date.UTC(2026,4,12,7);
const copy=x=>JSON.parse(JSON.stringify(x));
const choice=s=>actions(s).find(a=>a.id.startsWith('trail-'));
const take=(s,id)=>assert.ok(act(s,id),s.phase+' · '+id);
const next=s=>actions(s).find(o=>!o.disabled&&o.primary)||actions(s).find(o=>!o.disabled);
function sample(kind,age,seed,extra={}){
  const sources=Object.fromEntries(trailGear(kind).map(id=>[id,'hero']));
  return createRun(seed,kind,{age:Math.min(2,age),combat:age,duty:age,trailOrder:{v:1,sources},...extra});
}
function town(){
  const s=fresh(now,6);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,
    hauled:true,tunnel:true,power:true,third:true,car:'people',flour:0,timber:0,ore:0});
  for(const [key,r] of Object.entries(relics))Object.assign(s.age.results,{[r[2]]:{},[blueprint(key)]:{}});
  Object.assign(s.age.gear,{slots:{mara:'charm',orin:'anchor',tess:'lining',pip:'seal'},pattern:'hook'});
  s.age.results.exchange={};
  s.works={built:['bench','larkspur'],methods:['gauge','lantern'],method:'gauge',shared:['lantern'],ally:'lantern'};
  prepareBoard(s,now);
  return s;
}

test('A tool can travel through a signature, a pattern, crew or ally. Duplicate sources do not stack',()=>{
  const s=town();
  assert.deepEqual(trailPlan(s,'timber',{combat:1}).sources,{anchor:'hero'});
  assert.deepEqual(trailPlan(s,'timber',{combat:2}).sources,{anchor:'hero',hook:'pattern',gauge:'crew'});
  const {kit}=plan(s,'timber','mara',false,now);
  assert.deepEqual(kit.trailOrder.sources,{anchor:'hero',hook:'pattern',gauge:'crew',lantern:'ally'});
  assert.equal(plan(s,'timber','mara',false,now,true).kit.trailOrder,undefined);
  const brief=trailBrief('timber',kit);
  assert.equal(brief.length,4);
  assert.ok(brief.every(o=>o.id&&o.label&&o.detail&&o.source&&o.phase));
  s.age.gear.slots.orin='hook';s.works.method='lantern';
  const other=trailPlan(s,'timber',kit);
  assert.deepEqual(other.sources,{hook:'hero',lantern:'crew'});
  assert.deepEqual(trailBrief('timber',kit),brief);
  assert.equal(trailPlan(s,'absent',kit),null);
  for(const id of Object.keys(relics))assert.equal(kinds.filter(k=>trailGear(k).includes(id)).length,3);
});

// Walk real routes to each stop using the middle lane to keep all three
// options open. Use a single technique and play the rest without it.
test('All 24 opportunities are reachable and replayable. First turns never finish fights or award a free clue',()=>{
  for(const kind of kinds)for(const age of [1,2,3]){
    const seen=new Set();
    for(let seed=0;seed<32&&seen.size<4;seed++){
      const run=sample(kind,age,seed);
      while(!run.done){
        const moves=actions(run).filter(a=>!a.disabled);
        if(run.phase==='travel')for(const node of moves){
          const s=copy(run);
          take(s,node.id);
          const offer=choice(s);
          assert.equal(node.detail.includes('✦'),!!offer);
          if(!offer||seen.has(offer.id))continue;
          seen.add(offer.id);
          assert.ok(node.detail.includes(offer.label));
          assert.match(summary(s).body,/✦/);
          const before=copy(s),old=copy(s);
          delete old.kit.trailOrder;
          assert.deepEqual(actions(s).filter(a=>a.id!==offer.id),actions(old));
          take(s,offer.id);
          assert.equal(s.stamina,before.stamina+(offer.change.rest||0)-(offer.change.pay||0));
          assert.equal(s.load,before.load+(offer.change.load||0));
          if(!offer.change.copy)assert.equal(s.find,before.find);
          if(before.phase==='threat'){
            assert.equal(s.turns,2);
            assert.equal(s.foe,before.foe-offer.change.hit);
            assert.ok(s.foe>0&&s.phase==='threat');
          }else assert.equal(s.phase,'travel');
          assert.ok(validRun(copy(s)));
          while(!s.done){
            assert.ok(!choice(s));
            assert.ok(!act(s,offer.id));
            take(s,next(s).id);
            assert.ok(s.load<=3&&s.stamina<=4&&s.stamina>=0&&s.orders.length<=21);
          }
          assert.ok(validRun(copy(s)));
          const receipt=trailInsights(s);
          assert.ok(receipt[0].includes(offer.label)&&receipt[0].includes(offer.source));
        }
        const safe=moves.find(a=>run.phase==='travel'&&run.nodes[a.node].row===1)||
          moves.find(a=>['pass','rest','duty-iron','duty-low','duty-relief'].includes(a.id))||moves[0];
        take(run,safe.id);
      }
    }
    assert.deepEqual([...seen].sort(),trailGear(kind).map(id=>'trail-'+id).sort(),kind+' age '+age);
  }
});

test('A cached rubbing spends stamina and uses the original roll, even with Split light',()=>{
  for(const kind of ['timber','rescue']){
    const outcomes=new Set();
    for(let seed=0;seed<32;seed++){
      const s=sample(kind,3,seed,{optics:true});
      const go=type=>take(s,actions(s).find(a=>s.nodes[a.node].type===type).id);
      go('camp');take(s,'rest');go('duty');take(s,'duty-iron');go('relic');
      const ordinary=copy(s),offer=choice(s);
      assert.ok(offer.change.copy);
      take(ordinary,'try');take(s,offer.id);
      assert.equal(s.find,ordinary.find);outcomes.add(s.find);
      assert.equal(s.stamina,ordinary.stamina-1);
      assert.equal(s.load,ordinary.load+1);
      assert.ok(offer.detail.includes(s.find?'Certain':'Will miss'));
      assert.ok(validRun(copy(s)));
    }
    assert.equal(outcomes.size,2);
  }
});

test('An early fight forecast includes the equipped first move. No second opening once the fight starts',()=>{
  for(let seed=0;seed<50;seed++){
    const s=sample('flour',1,seed);
    s.stamina=0;
    const attack=actions(s).find(a=>a.detail.startsWith('Slam'));
    if(!attack)continue;
    const old=copy(s);delete old.kit.trailOrder;
    assert.match(actions(old).find(a=>a.id===attack.id).detail,/No win/);
    assert.match(attack.detail,/up to 2 sacks/);
    take(s,attack.id);
    const guarded=copy(s);take(guarded,'hit');
    assert.equal(choice(guarded),undefined);
    take(s,'trail-reed');
    assert.equal(s.foe,3);
    take(s,'hit');
    assert.equal(s.load,2);
    return;
  }
  assert.fail('Missing early Slam');
});

test('A paused trail and its last report keep the original tool after a gear change. Older trips keep their orders',()=>{
  const s=town();
  const reload=()=>{s.board=readBoard(copy(s.board.run?packBoard(s.board):s.board))};
  assert.ok(leave(s,'timber','mara',false,now));
  const cargo=actions(s.board.run).find(a=>s.board.run.nodes[a.node].type==='cargo');
  assert.ok(step(s,cargo.id,now));
  s.age.gear.slots.orin='hook';s.works={};
  reload();
  assert.equal(choice(s.board.run).id,'trail-anchor');
  const paused=packBoard(s.board);
  const old=copy(paused);delete old.run.kit.trailOrder;
  assert.equal(choice(readBoard(old).run),undefined);
  assert.ok(step(s,'trail-anchor',now));
  reload();
  assert.equal(s.board.run.shield,true);
  assert.equal(s.board.run.load,1);
  assert.equal(step(s,'trail-hook',now),false);
  while(s.board.run)assert.ok(step(s,next(s.board.run).id,now));
  const report=lastField(s);
  assert.match(report.insights.join(' '),/Dock ring · Anchor the ironwood/);
  reload();assert.deepEqual(lastField(s).insights,report.insights);
});

test('Invalid sources, obsolete versions and extra orders cannot change a paused trial',()=>{
  const s=sample('timber',1,4,{trailOrder:{v:1,sources:{anchor:'crew',lantern:'ally',other:'hero'}}});
  assert.equal(s.kit.trailOrder,undefined);
  assert.equal(sample('timber',3,6,{trailOrder:{v:99,sources:{anchor:'hero'}}}).kit.trailOrder,undefined);
  const t=sample('timber',3,3);
  t.orders.push('trail-anchor');assert.equal(validRun(t),false);
  const u=sample('timber',3,3);u.kit.trailOrder.sources.gauge='bogus';
  assert.equal(validRun(u),false);
});
