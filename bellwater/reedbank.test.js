import test from 'node:test';
import assert from 'node:assert/strict';
import {episode as e} from './reedbank.js';
import {hazard,highAt} from './reedbank-river.js';

const ctx={town:{wheel:'patch',landing:'quay',machine:'winch',ending:'lamp'},crew:{orin:{level:3}}};
// A continuous crossing without taking a bundle. All IDs refer to visible
// controls or named hotspots. Restarting directly from the order log works too.
const crossing= [
 'row',
 ...['001001','001221','110011'].flatMap(rows=>[...[...rows].map(k=>'lane-'+k),'next']),
 'home',
 'visit-0','help','spin-0','spin-1','spin-1','next-net',
 'spin-0','spin-1','spin-0','spin-2','spin-1','spin-0','promise-0','home',
 'visit-1','help','valve-0','valve-2','valve-2','valve-2','next-bed',
 'valve-0','valve-0','valve-0','valve-1','valve-1','valve-2','valve-2','valve-2','promise-0','home',
 'tower','drawer','tower','lift',
 'crate-2','crate-4','send','crate-1','crate-5','crate-6','send','crate-0','crate-3','crate-7','send',
 'tower','charter','pick-0','depart'
];
const village=crossing.slice(0,crossing.indexOf('visit-0'));
const una=crossing.slice(village.length,crossing.indexOf('visit-1'));
const sol=crossing.slice(crossing.indexOf('visit-1'),crossing.indexOf('tower'));
const ren=['visit-2','help','ward-0','search-2','post','ward-1','search-0','post','ward-2','search-1','post','promise-1','home'];
const lift=crossing.slice(crossing.indexOf('lift'),crossing.indexOf('pick-0'));
const copy=v=>JSON.parse(JSON.stringify(v));
function valid(v){
  const n=v.actions.length;
  assert.ok(n<=4&&n>0);
  assert.ok(v.actions.some(b=>!b.disabled));
  for(const [key,max] of Object.entries({title:26,place:22,kicker:32,quote:106,body:n===4?92:n===3?90:125})){
    assert.ok(v[key].length<=max,v[key]);
  }
  for(const b of v.actions){
    assert.ok(b.label.length<=28,b.label);
    assert.ok((b.detail||'').length<=(n===4?0:n===3?34:48),b.detail);
  }
  const ids=new Set();
  for(const b of v.spots||[]){
    assert.ok(b.x>0&&b.y>0&&b.x<384&&b.y<180);
    assert.ok(!ids.has(b.id),b.id);
    ids.add(b.id);
  }
}
function play(ids,c=ctx,s=e.initial(c)){
  for(const id of ids){
    const v=e.view(s,c);
    valid(v);
    assert.ok([...v.actions,...v.spots||[]].some(b=>b.id===id&&!b.disabled),s.page+' → '+id);
    e.act(s,id,c);
    s=copy(s);
  }
  return s;
}

test('Reedbank can be saved every stroke and replayed with every prior town choice',()=>{
  for(const wheel of ['patch','oak'])for(const landing of ['mill','quay'])
  for(const machine of ['saw','winch'])for(const ending of ['keeper','lamp'])
  for(const level of [1,3]){
    const c={town:{wheel,landing,machine,ending},crew:{orin:{level}}};
    const s=play(crossing,c);
    assert.equal(s.done,true);
    assert.equal(s.river.crossings,18);
    assert.equal(s.river.mail.length,3);
    assert.equal(s.result.keepsake,true);
    assert.equal(s.result.favors,2);
    assert.equal(s.result.charter,'freight');
    assert.ok(s.result.summary.length<110);
    const again=e.initial(c);
    for(const cmd of crossing)e.act(again,cmd,c);
    assert.deepEqual(s,again);
    e.act(s,'home',c);
    assert.deepEqual(s,again);
  }
});
test('A ferry’s rig comes from the landing, machine and Orin. Damage and trading never strand the crew',()=>{
  const s=play(['brief','row','lane-1','lane-2','lane-2','lane-2','lane-2','lane-2']);
  assert.equal(s.river.trims,3);
  assert.equal(s.river.max,2);
  assert.deepEqual(s.river.cargo,['N','O']);
  assert.equal(s.page,'load');
  const swapped=play(['swap-N','review','reach','next','lane-1'],ctx,copy(s));
  assert.equal(swapped.river.flare,false);
  assert.deepEqual(swapped.river.cargo,['B','O']);
  assert.ok(swapped.river.high);
  assert.ok(hazard('A',highAt(swapped.river,2)));
  assert.ok(hazard('S',highAt(swapped.river,3)));
  const turned=play(['eddy'],ctx,copy(swapped));
  assert.equal(turned.river.left,2);
  assert.ok(!hazard('A',highAt(turned.river,2)));
  const broken=play(['lane-0','lane-1','lane-1','lane-1'],ctx,swapped);
  assert.equal(broken.river.repairs,1);
  assert.equal(broken.river.hull,2);
  assert.deepEqual(broken.river.cargo,['B']);
  const left=play(['leave'],ctx,copy(s));
  assert.deepEqual(left.river.cargo,['N','O']);
  const alt={town:{wheel:'oak',machine:'saw',landing:'mill',ending:'keeper'},crew:{}};
  const strong=play(['row','lane-0','lane-0','lane-0'],alt);
  assert.equal(strong.river.shield,false);
  assert.equal(strong.river.hull,4);
  assert.equal(strong.river.capacity,1);
  assert.equal(strong.river.trims,1);
});
test('Optional millers can all make shore, with or without trained specialties',()=>{
  const branch=[...crossing.slice(0,crossing.indexOf('next')),'whistle','join','magic','cancel'];
  for(const wheel of ['oak','patch']){
    const c={...ctx,town:{...ctx.town,wheel}};
    const moves=wheel==='oak'?['pull-0','pull-0','pull-2','pull-2','magic','surge','pull-1','pull-1']:
      ['pull-0','pull-2','pull-2','magic','heal','magic','surge','pull-0','pull-1','pull-1'];
    const saved=play([...branch,...moves],c);
    assert.equal(saved.page,'thanks');
    assert.deepEqual(saved.rescue.distance,[0,0,0]);
    for(const [idx,key] of ['capacity','trims','max'].entries()){
      const next=play(['gift-'+idx,'next'],c,copy(saved));
      assert.equal(next.river[key],saved.river[key]+1);
      assert.equal(next.page,'river');
    }
  }
  const trained={...ctx,crew:{mara:{skill:'arc'},orin:{skill:'hook'}}};
  const fast=play([...branch,'pull-0','magic','surge'],trained);
  assert.deepEqual(fast.rescue.distance,[0,4,5]);
  const defensive={...ctx,crew:{mara:{skill:'mend'},orin:{skill:'guard'}}};
  const guarded=play([...branch,'pull-0'],defensive);
  assert.equal(guarded.rescue.hp[0],guarded.rescue.max-1);
  assert.equal(guarded.rescue.heals,2);
  assert.equal(play([...branch.slice(0,-3),'signal','next']).page,'river');
});
test('Jobs preserve partially finished work and use each saved bundle once',()=>{
  const first=play([...village,...una.slice(0,5),'home',...sol.slice(0,6),'home']);
  const net=play(['visit-0','help'],ctx,copy(first));
  assert.equal(net.page,'net-end');
  const bed=play(['visit-1','help'],ctx,copy(first));
  assert.equal(bed.page,'bed-end');
  for(const [j,k] of [...'NOB'].entries()){
    const from=play(village);from.river.cargo=[k];
    const key=['reel','plot','delivered'][j];
    const s=play(['visit-'+j,'help','home','visit-'+j,'help'],ctx,from);
    assert.equal(s[key],1);
  }
});
test('Deliveries reward looking around and all three charters remain open until departure',()=>{
  const detour=['ward-2','street','ward-0','search-0','search-1','street'];
  const st=play([...village,...ren.slice(0,2),...detour,...ren.slice(2),...una,'tower',...lift,'home',...sol,'tower','charter']);
  for(const [j,charter] of ['freight','orchard','school'].entries()){
    const done=play(['pick-1','charter','pick-'+j,'depart'],ctx,copy(st));
    assert.equal(done.result.charter,charter);
    assert.equal(done.result.favors,3);
    assert.equal(done.result.keepsake,false);
    assert.equal(done.result.promises[2],'A nature class');
  }
});
test('The lift rejects missing crews and unbalanced loads. Undo frees used baskets',()=>{
  const none=play([...village,'tower']);
  for(const cmd of ['depart','lift','clear',null,'__proto__']){
    const after=copy(none);e.act(after,cmd,ctx);
    assert.deepEqual(none,after);
  }
  const wrong=play([...village,...sol,...ren,'tower','lift','crate-0','crate-2']);
  const after=copy(wrong);e.act(after,'send',ctx);
  assert.deepEqual(wrong,after);
  const back=play(['crate-2','crate-5','send','crate-1','undo'],ctx,copy(wrong));
  assert.deepEqual(back.loads,[]);
  assert.deepEqual(back.selected,[0,5]);
  const finish=play(['clear',...lift.slice(1),'pick-2','depart'],ctx,copy(back));
  assert.equal(finish.done,true);
});

const toLift=()=>play(crossing.slice(0,crossing.indexOf('lift')+1));
const hooks=weights=>weights.map(w=>'crate-'+[7,3,5,1,4,2,8,6].indexOf(w));

test('Every balanced opening can finish. The lift previews the options and accepts all nine routes',()=>{
  const start=toLift();
  assert.match(e.view(start,ctx).actions[0].detail,/3 for 13.*3 for 14/);
  const routes=[];
  for(let w=1;w<=4;w++){
    const first=play(hooks([w,9-w]),ctx,copy(start));
    const second=play(['send'],ctx,copy(first));
    const shelf=e.view(second,ctx).spots.map(b=>Number(b.label.split(' · ')[1]));
    let count=0;
    for(const a of shelf)for(const b of shelf)for(const c of shelf){
      if(a>=b||b>=c)continue;
      const load=[a,b,c];
      const batch=play(hooks(load),ctx,copy(second));
      const v=e.view(batch,ctx);
      valid(v);
      assert.equal(v.actions[0].disabled,a+b+c!==13);
      if(a+b+c!==13)continue;
      const rest=shelf.filter(x=>!load.includes(x));
      const finish=play(['send',...hooks(rest),'send'],ctx,batch);
      assert.equal(finish.page,'running');
      count++;
    }
    assert.match(e.view(first,ctx).body,count===1?/Only one load/:new RegExp(count+' ways'));
    routes.push(count);
  }
  assert.deepEqual(routes,[3,2,3,1]);
});

test('Partial loads warn in time to change hooks, and hints respect viable selections',()=>{
  const second=play([...hooks([4,5]),'send'],ctx,toLift());
  const stuck=play(hooks([1]),ctx,copy(second));
  const v=e.view(stuck,ctx);
  assert.match(v.body,/can’t work.*unhook.*Keep trip 1/);
  assert.match(v.hint,/Clear this trip/);
  assert.match(v.actions[2].detail,/4 \+ 5/);
  const retry=play(['clear'],ctx,stuck);
  assert.deepEqual(retry,second);
  const viable=play(hooks([8]),ctx,retry);
  assert.match(e.view(viable,ctx).body,/Choose 2 more/);
  const alt=play([...hooks([1,8]),'send',...hooks([6,5])],ctx,toLift());
  assert.match(e.view(alt,ctx).hint,/5 \+ 2 \+ 6/);
  const heavy=play(hooks([7]),ctx,alt);
  assert.match(e.view(heavy,ctx).body,/5 too heavy/);
});
