import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {hire,people,jobs} from './company.js';
import {changeStanding,nextStanding,planStanding,prepareBoard,readBoard,standingRows} from './board.js';
import {standingLimit,standingOrders,standingReceipt,standingSlots,heldStanding} from './standing.js';
import {postSquad} from './guild-command.js';
import {readWorks,setProvision} from './fabrication.js';
import {pinPreview} from './pin-preview.js';
import {serviceReport} from './service-ui.js';
import {standingLessons} from './crew-orders.js';
import {lastClass} from './mentoring.js';

const now=Date.UTC(2026,5,1,9);
const river='crewRiver',rail='crewRail',post='crewPost',ridge='crewRidge';
const assigned=[[river,'timber'],[rail,'ore'],[post,'rescue'],[ridge,'repair']];
const json=x=>JSON.parse(JSON.stringify(x));
const reload=s=>s.board=readBoard(json(s.board));
const issue=(s,offers=['survey','flour','timber'])=>s.board.day={since:'2026-06-01',offers,done:[]};
function town(age=3){
  const s=Object.assign(fresh(now,22),{wheel:'oak',orin:true,second:true,car:age>1?'people':null,
    hauled:true,landing:'mill',works:readWorks({parts:2,kits:2}),flour:14,timber:11,ore:8});
  s.almanac.zone='UTC';
  Object.assign(s.age.results,{reedbank:{},forge:{}});
  if(age>1)Object.assign(s.age.results,{pass:{},seam:{},apprentice:{}});
  if(age===3)Object.assign(s.age.results,{exchange:{},cJunction:{},cDesk:{},cSignature:{},cStation:{}});
  for(const id of Object.keys(people))hire(s,id);
  Object.assign(s.company.teams,{crewRiver:['mara','tess']});
  if(age>1)Object.assign(s.company.teams,{crewRail:['rue','noll'],crewWatch:['ida','jo']});
  if(age===3)Object.assign(s.company.teams,{crewPost:['sol','fen'],crewRidge:['orin','pip'],crewSky:['ivo','vela']});
  s.company.fields.mara=63;
  prepareBoard(s,now);
  for(const k of jobs)s.board.best['1-'+k]=4;
  issue(s);
  return s;
}
function setOrders(s,options=assigned){
  for(const [id,k] of options)assert.ok(changeStanding(s,id,k,now));
}
test('Standing slots follow milestones. One order per route and squad, even when several captains are free',()=>{
  for(const age of [1,2,3]){
    const s=town(age);
    assert.equal(standingLimit(s),[0,1,2,4][age]);
    assert.equal(standingSlots(s,'home'),age===1?1:2);
    assert.equal(standingSlots(s,'high'),age===3?1:0);
    assert.ok(changeStanding(s,river,'ore',now));
    assert.equal(changeStanding(s,rail,'ore',now),false);
    assert.equal(changeStanding(s,rail,'rescue',now),age>1);
    assert.equal(changeStanding(s,'crewWatch','flour',now),false);
    assert.equal(changeStanding(s,post,'repair',now),age===3);
    assert.equal(changeStanding(s,ridge,'timber',now),age===3);
    const orders=standingOrders(s);
    assert.equal(orders.length,standingLimit(s));
    reload(s);
    assert.deepEqual(standingOrders(s),orders);
  }
});
test('Legacy saves keep their route. A completed older request blocks double credit without inventing a receipt',()=>{
  const s=town();
  s.board.routine={hero:river,kind:'timber'};
  s.board.day.done=['timber'];
  reload(s);
  assert.ok(heldStanding(s));
  assert.equal(standingReceipt(s),null);
  assert.ok(changeStanding(s,river,'cancel',now));
  reload(s);
  assert.ok(changeStanding(s,rail,'survey',now));
  assert.deepEqual(s.board.day.done,['timber']);
  issue(s);
  prepareBoard(s,now);
  assert.equal(standingReceipt(s).hero,rail);
  // On a modern board a request completed personally is not a paid order.
  issue(s);
  s.board.day.done=['survey'];
  reload(s);
  assert.ok(!heldStanding(s));
  assert.ok(changeStanding(s,river,'timber',now));
  assert.deepEqual(s.board.day.done,['survey','timber']);
});
test('Moves park only excess orders. Move to first reactivates one. Cancelling restores the other without changing its route',()=>{
  const s=town();
  setOrders(s);
  assert.ok(postSquad(s,post,'high'));
  assert.deepEqual(standingRows(s).filter(o=>o.parked).map(o=>o.hero),[ridge]);
  assert.ok(changeStanding(s,ridge,'first',now));
  assert.deepEqual(standingRows(s).filter(o=>o.parked).map(o=>o.hero),[post]);
  assert.ok(changeStanding(s,ridge,'cancel',now));
  assert.ok(!standingRows(s).some(o=>o.parked));
  assert.equal(standingOrders(s).find(o=>o.hero===post).kind,'rescue');
  assert.ok(changeStanding(s,post,'repair',now));
  assert.deepEqual(s.board.day.done,['timber']);
  assert.equal(standingReceipt(s).hero,river);
});
test('Forecast skips a matching request already in flight and a busy squad. Restart and promotion keep the actual receipt',()=>{
  const s=town();
  setOrders(s);
  issue(s,['timber','rescue','repair']);
  s.board.away={hero:'crewSky',kind:'timber'};
  s.board.run={hero:post,kind:'survey'};
  const before=structuredClone(s);
  assert.equal(nextStanding(s).hero,ridge);
  const pin=pinPreview(s,now);
  assert.equal(pin.crew,ridge);
  const projected=pin.plan('order').active.map(({key,member,kind})=>({key,member,kind}));
  const teaching=standingLessons(s,'repair',ridge);
  assert.deepEqual(s,before);
  prepareBoard(s,now);
  assert.deepEqual(s.board.day.done,['repair']);
  assert.deepEqual(s.board.service.last,projected);
  assert.deepEqual(lastClass(s),teaching);
  s.board.away=s.board.run=null;
  reload(s);
  assert.ok(changeStanding(s,post,'first',now));
  assert.equal(standingReceipt(s).hero,ridge);
  assert.deepEqual(s.board.day.done,['repair']);
  assert.match(serviceReport(s,{btn:String,small:String},false,['Training complete']),/1 operation.*Training complete.*Standing order · Ridge Relief.*Repair/);
});
const permutations=rows=>!rows.length?[[]]:rows.flatMap((r,i)=>permutations(rows.filter((_,j)=>j!==i)).map(rest=>[r,...rest]));
test('Every four-order priority and daily mix gives one free assignment. No extra cargo, XP, classes or weekly steps after restart',()=>{
  const base=town();
  const stock=s=>json([s.flour,s.timber,s.ore,s.board.xp,s.works,s.company.bonds,s.board.lead,s.board.seq]);
  const before=stock(base);
  let cases=0;
  for(const order of permutations(assigned)){
    const model=structuredClone(base);
    setOrders(model,order);
    for(const a of ['flour','repair'])for(const b of ['rescue','survey'])for(const c of ['timber','ore']){
      const s=structuredClone(model),offers=[a,b,c];
      issue(s,offers);
      const first=order.find(([,k])=>offers.includes(k));
      const progress=s.board.week.done.length;
      assert.equal(standingRows(s).filter(o=>o.state==='working').length,1);
      prepareBoard(s,now);
      assert.deepEqual(s.board.day.done,[first[1]]);
      assert.equal(standingReceipt(s).hero,first[0]);
      assert.ok(s.board.week.done.length<=progress+1);
      const after=json([s.board.day,s.board.week,s.company.fields,s.board.service,s.board.log.length]);
      assert.ok(changeStanding(s,order[3][0],'first',now));
      reload(s);
      prepareBoard(s,now);
      assert.deepEqual(json([s.board.day,s.board.week,s.company.fields,s.board.service,s.board.log.length]),after);
      assert.deepEqual(stock(s),before);
      cases++;
    }
  }
  assert.equal(cases,192);
});
test('Authorized crew supplies can cover one additional request at the usual cost. No backfilling missed days',()=>{
  const s=town();
  for(const h of s.company.enlisted)s.company.fields[h]=63;
  setProvision(s,2);
  setOrders(s);
  const daily=structuredClone(s.board.day);
  assert.equal(daily.done.length,2);
  assert.equal(s.works.kits+s.works.parts,3);
  for(let i=0;i<8;i++){reload(s);prepareBoard(s,now)}
  assert.deepEqual(s.board.day,daily);
  assert.equal(s.works.kits+s.works.parts,3);
  prepareBoard(s,now+365*86400000);
  assert.ok(s.board.day.done.length<=2);
  assert.ok(s.works.kits+s.works.parts>=2);
});
test('Malformed and duplicate rows are discarded. Planning assignments has no side effects',()=>{
  const s=town();
  const before=structuredClone(s);
  assert.ok(planStanding(s,river,'timber'));
  assert.deepEqual(s,before);
  s.board.routine={hero:river,kind:'timber'};
  s.board.assignments=[{hero:river,kind:'ore'},{hero:rail,kind:'timber'},{hero:'constructor',kind:'timber'}];
  s.board.day.standing={hero:river,crew:river,kind:'timber',request:'survey'};
  s.board.day.done.push('survey');
  reload(s);
  assert.equal(standingReceipt(s),null);
  assert.deepEqual(standingOrders(s),[s.board.routine]);
});
