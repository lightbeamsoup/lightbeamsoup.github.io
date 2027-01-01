// Offline design study. No town saves or game events. Run from bellwater.
import assert from 'node:assert/strict';
import {road} from '../connection-road.js';
import {offers,status,guestPossible} from '../connection-crossing.js';
import {timetable} from '../flight.js';

const episode=road.find(e=>e.id==='crossing');
const advance=(t,id,ctx)=>{
  const next=structuredClone(t);
  episode.act(next,id,ctx);
  return next;
};
function options(t,ctx){
  const v=episode.view(t,ctx);
  const actions=v.actions.filter(a=>!a.disabled&&a.id!=='sign');
  return {move:v.nextMove,book:actions.filter(a=>a.id!=='pair'),toggle:actions.some(a=>a.id==='pair')};
}
// Track each possible guest separately. Neither should silently be picked
// for the player. An empty set means no optional finish from this history.
function guests(mode,orders,found=new Set()){
  const s=status(orders);
  if(s.complete&&s.extra)found.add(s.extra);
  for(const id of offers(mode,orders))guests(mode,[...orders,id],found);
  return found;
}
function study(mode,choice){
  const ctx={town:{age:{results:{lineBell:{choice}}}},facts:{},cart:'none'};
  const queue=[episode.initial(ctx)],seen=new Set();
  const counts={eligible:0,losesExtra:0,needsToggle:0,requiresChoice:0};
  for(const t of queue){
    const key=JSON.stringify(t);
    if(seen.has(key))continue;
    seen.add(key);
    const {move,book,toggle}=options(t,ctx);
    if(toggle)queue.push(advance(t,'pair',ctx));
    for(const {id} of book)queue.push(advance(t,id,ctx));
    const s=status(t.orders);
    if(t.pair||s.complete||s.extra||!guestPossible(mode,t.orders))continue;
    counts.eligible++;
    const after=a=>[...t.orders,a.id];
    const suggested=book.find(a=>a.id===move);
    if(move==='pair'){
      assert.ok(toggle);
      const second=options(advance(t,'pair',ctx),ctx);
      assert.ok(second.book.some(a=>a.id===second.move&&guests(mode,after(a)).size===guests(mode,t.orders).size));
    }else{
      assert.ok(suggested);
      if(guests(mode,after(suggested)).size!==guests(mode,t.orders).size)counts.losesExtra++;
    }
    const now=guests(mode,t.orders);
    assert.ok(now.size);
    const keepsAll=a=>guests(mode,after(a)).size===now.size;
    const other=toggle?options(advance(t,'pair',ctx),ctx).book:[];
    assert.ok([...book,...other].some(a=>guestPossible(mode,after(a))));
    if(!book.some(keepsAll)){
      if(other.some(keepsAll))counts.needsToggle++;
      else counts.requiresChoice++;
    }
  }
  assert.ok(counts.eligible);
  return counts;
}
const modes=Object.entries({depot:'parts',guide:'scouts',relief:'guards'});
const totals={};
for(const [mode,choice] of modes){
  const c=study(mode,choice);
  for(const [k,n] of Object.entries(c))totals[k]=(totals[k]||0)+n;
}
assert.equal(totals.losesExtra,0);
console.log('Opening schedule · live hint preserves guest choices',totals);

// Only count distinct inputs to timetable. The two incoming bulk contracts
// double the sample in the campaign study but do not change this calculation.
const bits=[false,true];
for(const first of bits)for(const second of bits){
  const shorter=[0,0,0];
  for(const signal of ['runner','school','yard','both'])for(const lane of ['ridge','river'])
    for(const storm of bits)for(const guideBusy of bits)for(const transferUsed of bits){
      const f={lane,storm,guideBusy,transferUsed};
      const orders=['passage','freight'].map((path,i)=>{
        const baseline=timetable(f,path,signal),duty=timetable(f,path,signal,[first,second][i]?{}:null);
        assert.equal(baseline.orders.length-duty.orders.length,Number(!!duty.cover));
        assert.equal(baseline.orders.includes('runner'),duty.orders.includes('runner'));
        return duty.orders.length;
      });
      shorter[1+Math.sign(orders[0]-orders[1])]++;
    }
  assert.equal(shorter.reduce((a,b)=>a+b),64);
  console.log('Ground cover',Number(first),Number(second),'· shorter A / equal / shorter B',shorter);
}
