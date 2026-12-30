import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes as iron} from './iron.js';
import {episodes as works} from './works.js';
import {episodes as rail} from './highrail.js';
import {episode as exchange} from './exchange.js';
import {industryBrief,industryMoves} from './tactics-industry.js';
import {reaches,visible,oreGrid} from './iron-seam.js';
import {blend,advance,nextCog,wheels} from './iron-gear.js';
import {path,tiles} from './works-apprentice.js';
import {wave} from './works-flood.js';
import {resolve,workload,nights,counts} from './works-shift.js';
import {incoming,braced} from './highrail-convoy.js';
import {grades,predict} from './highrail-trial.js';

const trips={...iron,...works,...rail,exchange};
const gear=['charm','reed','anchor','hook','lining','gauge','seal','lantern'].sort();
const loads=['load-parts','load-guards','load-scouts'].sort();
const base={town:{car:'people'},ordersV:1,kit:{standard:'field'},results:{},support:{parts:0,guards:0,scouts:0},
  pressure:true,braced:true,watchReview:true,convoyRules:2};

function trip(id,options={}){
  const e=trips[id],ctx={...base,...options},s=e.initial(ctx);
  const view=()=>e.view(s,ctx);
  const moves=()=>industryMoves(id,s,ctx);
  function take(...commands){
    for(const cmd of commands){
      const {actions,spots=[]}=view();
      assert.ok([...actions,...spots].some(a=>a.id===cmd&&!a.disabled),id+' '+s.phase+' → '+cmd);
      e.act(s,cmd,ctx);
    }
  }
  function use(key){
    const prior=structuredClone(s);
    const offer=moves().find(a=>a.id===key);
    assert.ok(offer,id+' '+s.phase+' → '+key);
    assert.deepEqual(s,prior,'Checking the order did not change the board');
    const copy=JSON.parse(JSON.stringify(prior));
    const replay=industryMoves(id,copy,ctx).find(a=>a.id===key).apply();
    const message=offer.apply();
    assert.ok(typeof message==='string'&&message);
    assert.equal(message,replay);
    assert.deepEqual(JSON.parse(JSON.stringify(s)),copy);
    assert.ok(!s.done&&view().actions.length);
    return message;
  }
  return {s,ctx,view,take,moves,use};
}

test('Every Age II route offers all three major loads, all eight tools feature across the age',()=>{
  assert.equal(Object.keys(trips).length,10);
  const seen=new Set();
  for(const id of Object.keys(trips)){
    const rows=industryBrief(id),keys=rows.map(a=>a.id);
    assert.ok(rows.every(a=>a.detail&&a.label&&a.phase));
    assert.equal(new Set(keys).size,rows.length);
    assert.deepEqual(keys.filter(k=>k.startsWith('load-')).sort(),loads);
    const tools=keys.filter(k=>!k.startsWith('load-'));
    assert.ok(tools.length>=4);
    tools.forEach(k=>seen.add(k));
    assert.deepEqual(industryMoves(id,{done:true}),[]);
    assert.deepEqual(trip(id).moves(),[]);
  }
  assert.deepEqual([...seen].sort(),gear);
  assert.deepEqual(industryBrief('belfry'),[]);
});

test('The second face creates a new digging edge, survey reveals without collecting, porters spare empty cuts',()=>{
  for(const load of loads){
    const {s,take,use}=trip('seam');
    take('meet','level0');
    const old=s.oil;
    use(load);
    if(load==='load-parts'){
      assert.ok(reaches(s).includes(13));
      assert.ok(s.dug.includes(20));
      assert.ok(!s.dug.includes(2));
    }else if(load==='load-scouts'){
      [...oreGrid(s)].forEach((kind,n)=>{if('!s'.includes(kind))assert.ok(visible(s,n))});
      take('cut0');use('lining');
      assert.ok(s.dug.includes(1));
    }else{
      take('cut0');
      assert.equal(s.oil,old);
      take('cut1');
      assert.equal(s.oil,old-1);
    }
  }
});

test('Kiln orders change the timing of threats and boat work without spending a beat',()=>{
  for(const load of loads){
    const {s,take,use}=trip('kiln');
    take('launch');
    const {pull,left}=s.f;
    use(load);
    if(load==='load-parts')assert.equal(s.f.pull,pull+1);
    if(load==='load-guards')assert.deepEqual(s.f.left,left.map(n=>n-1));
    if(load==='load-scouts')assert.deepEqual(s.f.wait,[4,4,4,4]);
    use('lining');
    assert.equal(s.f.jet,false);
    assert.equal(s.f.turn,0);
    take('haul0');
    assert.equal(s.f.turn,1);
  }
});

test('The furnace preserves exact blends, the hoist never leaves an unsolvable assembly',()=>{
  const {s,take,use,view}=trip('gear');
  take('begin');
  while(s.phase==='pattern'){
    if(view().actions.some(a=>a.id==='lift'))take('lift');
    else{take('aim');take('seat'+s.mark)}
  }
  take('pour');
  const current=s.buffer;
  use('load-guards');assert.equal(s.buffer,current+2);
  take('bar1');assert.ok(blend(s).cost>0);
  use('gauge');assert.equal(blend(s).cost,0);
  assert.match(use('load-scouts'),/upper/);
  take('bar2','bar4','bar6','cool','bar1','bar3','bar5','bar6','cool','fit');
  for(const [wheel,{initial}] of wheels.entries())for(const technique of ['anchor','load-parts']){
    const state={...s,wheel,angles:[...initial]};
    industryMoves('gear',state).find(a=>a.id===technique).apply();
    for(let i=0;i<20&&state.angles.some(Boolean);i++){
      const next=nextCog(state);
      assert.notEqual(next,null);
      state.angles=advance(wheels[wheel],next,state.angles);
    }
    assert.ok(state.angles.every(n=>!n));
  }
});

test('Walkways save cover, the archive pump changes both forecasts, volunteer rescues rewind with the wave',()=>{
  const a=trip('yard');
  a.take('walk');a.use('load-scouts');
  a.take('lot11');assert.equal(a.s.cover,1);
  for(const key of ['load-parts','load-guards']){
    const {s,take,use,view}=trip('yard');
    take('walk');use('lantern');
    take('lot0','salvage','lot3','salvage','lot5','salvage','council','glass');
    use(key);take('respond');
    if(key==='load-parts'){
      assert.deepEqual(wave(s),[3,0,0]);
      assert.match(view().hint,/Wave 1 · 3 \/ 0 \/ 0/);
      take('pump0');assert.equal(s.water[1],3);
      for(let j=1;j<7;j++)take('orin');
      take('drain','annex');
      assert.deepEqual(wave(s),[2,1,2]);
    }else{
      take('pump1','pump1');
      assert.equal(s.rescued,true);assert.equal(s.cover,1);
      take('undo');assert.equal(s.rescued,false);
      take('pump1');assert.equal(s.cover,1);assert.equal(s.lost,0);
    }
  }
});

test('The tram detour retains a legal finish and red rail guards cover both drivers',()=>{
  for(const load of loads){
    const {s,take,use}=trip('apprentice');
    take('mentor','adapt','begin');
    if(load!=='load-parts')use(load);
    if(load==='load-scouts')assert.equal(s.stars.length,1);
    assert.ok(path(s));
    take(...path(s).map(i=>'go'+i),'handoff');
    if(load==='load-parts'){
      const left=s.parts;
      use(load);assert.equal(s.block,-1);assert.equal(s.parts,left);
    }else if(s.phase==='closure')take('divert');
    if(load==='load-guards')assert.ok(!tiles(s).includes('!'));
    if(s.phase==='route')take(...path(s).map(i=>'go'+i));
    take('examine');
    const before=s.dials.slice();use('gauge');
    assert.notDeepEqual(s.dials,before);
  }
});

test('Dawn carts and all 12 promises fit every opening without gear, shipments, extra rewards or relief',()=>{
  const old=trip('shift',{ordersV:undefined});
  old.take('lead','ivo','desk','strategy');
  assert.ok(!old.view().actions.some(a=>a.id==='cart'));
  for(const car of ['people','freight'])for(const operator of ['fen','ivo'])
  for(const civic of ['glass','baths'])for(const drive of ['speed','torque'])for(const method of ['pause','adapt']){
    const {s,take}=trip('shift',{town:{car},kit:{},results:{yard:{civic},gear:{drive},apprentice:{method}}});
    take('lead',operator);
    for(let j=0;j<4;j++){
      if(j===1)take('drill','answer0','continue','answer1','continue','answer2','continue');
      else take('desk');
      for(let i=0;i<3;i++)take('request'+i,'toggle');
      take('strategy');const [rail,ward]=workload(s);
      take('cart');assert.deepEqual(workload(s),[rail+1,ward+2]);
      take('neighbors');
      if(j<2)take('bell');
      take('auto','accept',j===3?'office':'another');
    }
    take('finish');
    assert.equal(s.result.service,12);
    assert.ok(s.result.shifts.every(m=>m.cart&&!m.extra));
    assert.match(s.result.summary,/4 dawn carts/);
  }
});

test('A shift projection uses actual press, vacancy and forecast rules and does not run the clock',()=>{
  for(const load of loads){
    const {s,take,use}=trip('shift');
    take('lead','fen','desk');
    if(load==='load-scouts'){
      use(load);
      assert.deepEqual(s.wire,['feast','ice','feast','calm']);
      assert.equal(nights[0].order[1],'grit');
    }
    take('strategy','steady');
    const before=resolve(s,[1,0,2]);
    if(load!=='load-scouts')use(load);
    const after=resolve(s,[1,0,2]);
    if(load==='load-parts')assert.equal(after.parts,before.parts+1);
    if(load==='load-guards')assert.equal(after.load[1],before.load[1]+2);
    take('bell');
    const preview=use('lantern');
    assert.equal(s.turn,1);
    take('auto');
    assert.ok(preview.includes(counts(s)));
    take('accept','another');assert.equal(s.wire,undefined);
  }
});

test('The pass exposes gaps, creates routes and restores warmth without recording unseen flags',()=>{
  for(const load of loads){
    const {s,take,use}=trip('pass');
    take('plan','tea');
    if(load==='load-guards'){
      take('walk-0','walk-1');
      assert.ok(s.hp<s.max);
    }
    use(load);
    if(load==='load-parts')assert.ok(s.cleared.includes(9));
    if(load==='load-guards')assert.equal(s.hp,s.max);
    if(load==='load-scouts')assert.equal(s.seen.length,28);
    use('hook');
    assert.equal(s.at,25);assert.deepEqual(s.fixes,[]);
  }
});

test('Convoy tools work on exposed lanes only. Clamps and the rescue decision remain intact',()=>{
  for(const load of loads){
    const {s,take,use}=trip('convoy');
    take('weather','crosswind');
    if(load==='load-parts')take('hero-2','crank','hero-0','storm');
    use(load);
    if(load==='load-parts')assert.ok(s.hull.includes(s.max));
    if(load==='load-guards')assert.equal(Math.max(...s.guard),Math.max(...incoming(s)));
    if(load==='load-scouts')assert.deepEqual(s.mark,[1,1,1]);
    s.leg=3;s.mark=[0,0,0];s.foes=[10,17,10];s.round=2;
    assert.ok(s.foes.some((_,i)=>braced(s,i)));
    use('load-scouts');assert.deepEqual(s.mark,[1,0,1]);
    use('hook');assert.equal(s.stun[1],false);
    assert.equal(s.spared,false);
  }
});

test('Train controls, chart and actual crossing agree. Siding escort retains credit without extra steam',()=>{
  for(const load of loads){
    const {s,take,use,view}=trip('trial');
    take('board','pick-2','pick-3','pick-4','pick-5','run');
    if(load!=='load-guards')use(load);
    if(load==='load-parts')assert.equal(grades(s)[0][0],0);
    if(load==='load-scouts')assert.equal(s.sight,7);
    const before=s.steam,speed=predict(s,'coast').speed;
    take('coast');assert.equal(s.speed,speed);
    assert.equal(s.steam,before+(load==='load-scouts'?2:1));
    while(s.phase==='drive')take(view().actions.find(a=>!a.disabled&&predict(s,a.id).safe).id);
    if(load==='load-guards'){
      const fast=grades({...s,branch:'fast'}),steam=s.steam;
      use('load-guards');assert.equal(s.branch,'spur');
      assert.deepEqual(grades(s),fast);assert.equal(s.steam,steam);
    }else assert.match(use('lantern'),/Main line/);
  }
});

test('The exchange runs one parallel local service without a fifth foreign promise or free re-use on retry',()=>{
  for(const load of loads){
    const {s,take,use,view}=trip('exchange');
    if(load==='load-scouts')take('town','local','next');
    take(load==='load-guards'?'pick1':'pick0');
    const day=s.day,expected=[...s.local,day];
    use(load);assert.match(view().body,/Also runs/);
    take('send');assert.deepEqual(s.local,expected);
    assert.equal(s.points[0]+s.points[1],1);
    assert.ok(view().quote.includes(s.notes.at(-1)[2]));
    take('next');
    while(s.phase==='plan')take('town','local','next');
    take('restart');
    assert.equal(s.parallel,undefined);
    assert.deepEqual(s.local,[]);
  }
});
