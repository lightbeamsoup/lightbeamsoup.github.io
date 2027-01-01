import test from 'node:test';
import assert from 'node:assert/strict';
import {sorties} from './sky-stories.js';
import {walkScene,trailDiagram} from './sky-walk.js';

const sites=sorties.flatMap(t=>t.steps.flatMap((k,index)=>k==='walk'?[{id:t.id,index}]:[]));
const start=(site,seed=0,sight=false)=>({...site,seed,sight,flags:{},v:{turn:0}});
const advance=(r,a)=>({...r,v:{...r.v,...a.patch}});
const find=(page,id)=>page.acts.find(a=>a.id===id);
test('Each walking site has its own landmarks, lead clues and a diagram that follows the party',()=>{
  const maps=new Set(),clues=new Set();
  for(const site of sites){
    const r=start(site),page=walkScene(r),map=trailDiagram(r,String);
    maps.add(map);
    assert.match(map,/role="img"/);
    assert.match(map,/height:auto;stroke:none/);
    assert.match(map,/No paths marked/);
    for(const a of page.acts){
      const step=advance(r,a),tip=walkScene(step);
      assert.notEqual(trailDiagram(step,String),map);
      clues.add(tip.rule);
      const next=advance(step,find(tip,tip.best));
      assert.match(trailDiagram(next,String),/One path marked/);
      const exit=walkScene(next).acts.find(a=>a.next);
      assert.match(exit.detail,/Undo or replay/);
      assert.equal(exit.patch.flags.eye,a.id==='high');
      assert.equal(exit.patch.flags.anchor,a.id==='low');
    }
  }
  assert.equal(maps.size,12);
  assert.equal(clues.size,24);
});
test('Every reachable walk can finish both trails, including after a wrong lead or failed shortcut',()=>{
  const outcomes=new Set();
  for(const site of sites)for(const sight of [false,true])for(let seed=0;seed<6;seed++){
    const queue=[start(site,seed,sight)],seen=new Set();
    for(const r of queue){
      const key=JSON.stringify(r.v);
      if(seen.has(key))continue;
      seen.add(key);
      const page=walkScene(r);
      for(const a of page.acts){
        if(!a.next)queue.push(advance(r,a));
        if(a.id==='short')outcomes.add(a.patch.middle==='blocked'?'backtrack':'shortcut');
      }
      let state=r,steps=0;
      for(;;){
        const page=walkScene(state),a=find(page,page.best);
        assert.ok(a&&++steps<12);
        assert.ok(!a.patch.lost&&a.patch.middle!=='blocked');
        if(a.next){
          assert.equal(a.id,'both');
          assert.equal(a.patch.flags.trails,1);
          assert.ok(a.patch.flags.eye&&a.patch.flags.anchor);
          break;
        }
        state=advance(state,a);
      }
    }
  }
  assert.equal(outcomes.size,2);
});
test('Returning to the mill with a single observation keeps the earlier journey and its map',()=>{
  const r=start(sites.find(s=>s.id==='route1'&&s.index>0),1);
  r.flags={trails:1,eye:true,walked:true};
  const lower=advance(r,find(walkScene(r),'low'));
  const page=walkScene(lower),p=walkScene(advance(lower,find(page,page.best)));
  assert.ok(find(p,'cut'));
  assert.deepEqual(find(p,'hook').patch.flags,{trails:1,eye:true,anchor:true,walked:true});
});
