import assert from 'node:assert/strict';
import { sites, routes, limit, endings, start, act, replay, options, plan, orderName } from './rules.js';

assert.deepEqual(sites,['Steps','Bell','Arch']);
assert.deepEqual(routes,['steps','arch']);
assert.deepEqual(endings,['keeper','lamp']);
assert.equal(limit,6);
assert.equal(start('other'), null);
assert.equal(replay('steps','ring'),null);
assert.equal(replay('arch',['ring1']),null);
assert.equal(replay('steps',Array(limit+1).fill('row1')),null);

const winsByRoute=[];
for (const route of routes) {
  const root=start(route), wins=new Set();
  winsByRoute.push(wins);
  let prefixes=0, handoffs=0;
  const terminal={hit:0,tide:0,keeper:0,lamp:0};
  function walk(state,path) {
    const s=Object.freeze(state);
    assert.deepEqual(replay(route,path),s);
    assert.equal(s.turn,path.length);
    assert.equal(s.route,route);
    const moves=options(s);
    assert.equal(moves.length,new Set(moves).size);
    assert.equal(act(s,'impossible'),null);
    assert.equal(plan(s,'missing'),null);
    if(s.end) {
      assert(s.end in terminal);
      terminal[s.end]++;
      assert.deepEqual(moves,[]);
      assert.equal(replay(route,[...path,'row1']),null);
      assert(s.turn>0 && s.turn<=limit);
      if (endings.includes(s.end)) {
        wins.add(path.join(' '));
      }
      return [s.end==='keeper'?0:Infinity,s.end==='lamp'?0:Infinity];
    }
    assert(s.turn<limit);
    assert(moves.length);
    prefixes++;
    const best=[Infinity,Infinity];
    for (const code of moves) {
      const n=act(s,code), seq=[...path,code];
      assert(orderName(s,code)?.trim().length);
      assert.deepEqual(replay(route,seq.slice(0,-1)),s); // undo before or after an ending
      assert.equal(n.crab,s.target);
      const ring=code.startsWith('ring');
      assert.equal(n.target,ring?0:route==='arch'?s.boat:n.boat);
      assert.equal(n.rune,s.rune&&!ring);
      assert.equal(n.sign,s.sign||code==='sign');
      assert.equal(n.broken,s.broken||(code==='sign'&&s.target===2));
      assert.equal(n.hook,s.hook||code==='hook');
      if (code.startsWith('row')||ring) {
        assert.equal(Math.abs(n.boat-s.boat),1);
        if (ring) assert(s.rune);
      } else if(code==='channel') {
        assert.equal(route,'arch');assert.equal(s.boat,2);assert.equal(n.boat,0);
      } else assert.equal(n.boat,s.boat);
      const hit=n.boat===n.crab&&code!=='sign', lamp=n.hook&&n.crab===1, keeper=!n.hook&&n.sign&&n.crab===0&&n.boat===1;
      assert.equal(n.end,hit?'hit':lamp?'lamp':keeper?'keeper':n.turn===limit?'tide':null);
      const fromChild=walk(n,seq);
      for(let i=0;i<2;i++) best[i]=Math.min(best[i],fromChild[i]+1);
    }
    // Compare the captain's BFS against all possible continuations, including losses.
    endings.forEach((goal,i)=>{
      const result=plan(s,goal);
      if (best[i]===Infinity) return assert.equal(result,null);
      handoffs++;
      assert.equal(result?.length,best[i]);
      assert.equal(replay(route,[...path,...result]).end,goal);
    });
    return best;
  }
  const shortest=walk(root,[]);
  assert(shortest.every(Number.isFinite));
  console.log(route,{prefixes,terminal,shortest,handoffs});
}
for (const win of winsByRoute[0]) assert(!winsByRoute[1].has(win),'universal solution '+win);
console.log('All turn, replay, handoff, reachability and independent-route checks passed.');

// Can we keep the sign? Fastest friendly trip uses the shield. When taking
// over, Mara should prefer the longer, intact-sign route if there's time.
const steps=start('steps');
const fast=plan(steps,'keeper');
const careful=plan(steps,'keeper',true);
assert.equal(replay('steps',fast).broken,true);
assert.equal(replay('steps',careful).broken,false);
assert.equal(replay('steps',careful).end,'keeper');
assert.equal(careful.length,fast.length+1);
assert.equal(plan(replay('steps',['row1','row2']),'keeper',true),null);
