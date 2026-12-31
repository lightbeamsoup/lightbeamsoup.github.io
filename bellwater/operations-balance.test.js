import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {changeStanding,prepareBoard,leave,step,dispatch,report,readBoard} from './board.js';
import {jobs,people,register,hire,arrange,crewIds} from './company.js';
import {houseIds} from './guild-charters.js';
import {operations,setOperation,roles} from './operations.js';
import {servicePlan,serve,postSlips} from './service.js';
import {fieldLimits,deposit} from './settlement.js';
import {readWorks,setProvision,setOrder} from './fabrication.js';
import {actions} from './wisp.js';

const now=Date.UTC(2026,5,1,8),hour=3600000,day=24*hour;
const stock=s=>[s.flour,s.timber,s.ore];
const shelves=s=>[s.works.parts,s.works.kits];
const units=s=>stock(s).reduce((a,b)=>a+b,0);
const bytes=s=>Buffer.byteLength(JSON.stringify(operations(s)));
const copy=structuredClone;
const boardCopy=s=>readBoard(JSON.parse(JSON.stringify(s.board)));
function town(age,empty=false){
  const s=Object.assign(fresh(now,31),{wheel:'oak',machine:'saw',orin:true,landing:'mill',taught:true,
    second:true,hauled:true,tunnel:true,third:true,power:true,ending:'keeper',car:age>1?'people':null,
    works:readWorks({parts:2,kits:2}),flour:24,timber:48,ore:24});
  s.almanac.zone='UTC';
  if(empty)s.timber=s.flour=s.ore=0;
  Object.assign(s.age.results,{reedbank:{},forge:{}});
  if(age>1)Object.assign(s.age.results,{pass:{},seam:{},apprentice:{},convoy:{}});
  if(age===3)Object.assign(s.age.results,{exchange:{},cJunction:{},cRide:{},cDesk:{},cSignature:{},cStation:{}});
  prepareBoard(s,now);
  for(const id of Object.keys(people))hire(s,id);
  const recruits=s.company.enlisted;
  for(const [i,id] of crewIds(s).entries()){
    for(const h of recruits.slice(i*2,i*2+2))assert.ok(arrange(s,id,h,'add'));
  }
  for(const h of register(s))s.company.fields[h]=63;
  for(const k of jobs)s.board.best['1-'+k]=4;
  return s;
}
function assign(s,role){
  for(const [index,h] of houseIds(s).entries()){
    assert.ok(setOperation(s,h,Array.isArray(role)?role[index]:role));
  }
}
function run(s,k){
  assert.ok(leave(s,k,'mara',false,now));
  while(s.board.run){
    const choice=actions(s.board.run).find(t=>!t.disabled);
    assert.ok(step(s,choice.id,now));
  }
}

test('Repeated Wisp returns still hit the same shortage limits, XP caps and service seat limits across all ages',t=>{
  let maxBytes=0;
  for(const age of [1,2,3]){
    const off=town(age,true),on=copy(off),production=copy(off);
    assign(on,'supply');
    let peak=0;
    for(let i=0;i<100;i++){
      const job=jobs[i%jobs.length];
      const plan=servicePlan(on,['mara'],'field',now).active;
      peak=Math.max(peak,plan.length);
      assert.ok(plan.length<=age);
      const houses=plan.filter(t=>t.house).map(t=>t.house);
      assert.equal(new Set(houses).size,houses.length);
      for(const s of [off,on])run(s,job);
      assert.deepEqual(on.board.xp,off.board.xp);
      assert.deepEqual(on.board.best,off.board.best);
      assert.deepEqual(on.board.built,off.board.built);
      assert.deepEqual(on.board.day.done,off.board.day.done);
      assert.deepEqual(on.works,off.works);
      assert.equal(on.board.seq,off.board.seq);
      assert.ok(units(on)-units(off)<=1);
      for(const [key,max] of Object.entries(fieldLimits(on)))assert.ok(on[key]<=max);
      assert.ok(Object.keys(operations(on).last).length<=houseIds(on).length);
      maxBytes=Math.max(maxBytes,bytes(on));
    }
    assert.equal(peak,age);
    assert.equal(on.board.week.done.length,3);
    assert.equal(off.board.week.done.length,3);
    assert.equal(on.board.week.closed,false);
    assert.deepEqual(stock(on),stock(off));
    assert.deepEqual(stock(on),[1,age===1?2:1,1]);
    elapse(production,now+hour);
    assert.ok(units(production)>units(on));
    t.diagnostic('Age '+age+' · 100 paired returns · flour/timber/ore '+stock(on).join('/')+
      ' with operations on or off · one production shift '+stock(production).join('/')+' · peak duties '+peak);
  }
  assert.ok(maxBytes<1024);
  t.diagnostic('Peak saved operation data during these returns · '+maxBytes+' bytes');
});
test('All chapters draw one unit together per home day. Replenishing the same store through fieldwork stops at its normal ceiling',t=>{
  let delivered=0;
  for(const age of [1,2,3]){
    const s=town(age,true),before=copy([s.works,s.board.xp,s.company.fields,s.board.day,s.board.week.done,s.board.week.closed]);
    assign(s,'supply');
    for(let d=0;d<14;d++){
      s.flour=s.timber=s.ore=0;
      const time=now+d*day;
      for(let i=0;i<8;i++){
        serve(s,'field',['mara'],'repair',time);
        assert.equal(units(s),1);
        if(i===2){
          s.board=boardCopy(s);
          assign(s,'off');assign(s,'supply');
        }
      }
      delivered+=units(s);
      const key=Object.keys(fieldLimits(s)).find(k=>s[k]===1);
      deposit(s,key,3);
      assert.equal(s[key],fieldLimits(s)[key]);
      serve(s,'field',['mara'],'repair',time-day);
      assert.equal(units(s),fieldLimits(s)[key]);
    }
    assert.deepEqual([s.works,s.board.xp,s.company.fields,s.board.day,s.board.week.done,s.board.week.closed],before);
  }
  assert.equal(delivered,42);
  t.diagnostic('42 simulated shortage-days · 336 returns · '+delivered+' total units across the three towns');
});
test('Offline operations change no stock, shelf costs or quest progress even after a decade. One watch per home day and bounded receipts',t=>{
  let peak=0;
  for(const age of [1,2,3]){
    const off=town(age,true);
    if(age>1)assert.ok(setOrder(off,'both'));
    const fast=copy(off),slow=copy(off);
    for(const s of [fast,slow])assign(s,['maintenance','exploration','supply']);
    const progress=s=>[s.board.day,s.board.week,s.board.xp,s.company,s.board.service.pin,s.board.seq,s.board.lead,s.board.log];
    const before=copy(progress(off));
    for(let i=1;i<=336;i++){
      const time=now+i*hour;
      const prior=copy(operations(slow));
      elapse(slow,time);
      if(operations(slow).shift===prior.shift)assert.deepEqual(operations(slow),prior);
      assert.ok(Object.keys(operations(slow).last).length<=houseIds(slow).length);
      peak=Math.max(peak,bytes(slow));
    }
    for(const s of [fast,off])elapse(s,now+336*hour);
    assert.deepEqual(stock(fast),stock(slow));
    assert.deepEqual(fast.works,slow.works);
    for(const s of [fast,slow,off])elapse(s,now+3650*day);
    for(const s of [fast,slow]){
      assert.deepEqual(stock(s),stock(off));
      assert.deepEqual(s.works,off.works);
      assert.deepEqual(progress(s),before);
      assert.ok(Object.keys(operations(s).last).length<=houseIds(s).length);
      // A watch should preserve the last useful receipt when no newer work was available.
      assert.ok(operations(s).shift);
      for(const r of Object.values(operations(s).last)){
        assert.equal(r.source,'shift');
        assert.equal(r.day,operations(s)[{'op-camp':'camp','op-chart':'chart','op-watch':'shift'}[r.key]]);
      }
      peak=Math.max(peak,bytes(s));
    }
  }
  assert.ok(peak<1024);
  t.diagnostic('336 individual shifts per age, bulk advances and a ten-year gap · peak '+peak+' bytes');
});
test('For all jobs, approved spares can pay exactly one extra request and chapter operations cannot debit an unapproved shelf',t=>{
  let pairs=0;
  for(const age of [2,3])for(const job of jobs)for(const role of roles){
    const free=town(age);
    assign(free,role);
    const day=free.board.day;
    day.offers=[['flour','repair'],['survey','rescue'],['timber','ore']].map(pair=>pair.includes(job)?job:pair[0]);
    delete day.slips;
    postSlips(free);
    const paid=copy(free);
    assert.ok(setProvision(paid,2));
    for(const s of [free,paid]){
      assert.ok(dispatch(s,job,'crewRiver',false,now));
      assert.deepEqual(shelves(s),[2,2]);
      s.board.away.roll=1;
      const receipt=report(s,now);
      assert.ok(receipt.found);
      assert.ok(!report(s,now));
      s.board=boardCopy(s);
      prepareBoard(s,now);
    }
    assert.deepEqual(shelves(free),[2,2]);
    assert.deepEqual(shelves(paid),['repair','ore','survey'].includes(job)?[1,2]:[2,1]);
    assert.equal(paid.board.day.done.length,2);
    assert.equal(free.board.day.done.length,1);
    assert.deepEqual(stock(paid),stock(free));
    for(const k of ['lead','xp','favor','week','seq','best'])assert.deepEqual(paid.board[k],free.board[k]);
    assert.deepEqual(paid.board.day.companion,free.board.day.companion);
    assert.deepEqual(paid.company,free.company);
    pairs++;
  }
  assert.equal(pairs,72);
  t.diagnostic(pairs+' paired dispatches with permission on and off');
});

test('Across 21 board transitions every chapter shares one daily standing credit, one class and one ordinary service budget',t=>{
  let covered=0;
  for(const age of [1,2,3]){
    const off=town(age);
    // One practiced team and untrained pupils. Keep the same full stores
    // in both towns so the only variable is how the hall chooses service.
    for(const h of off.company.enlisted.slice(2))delete off.company.fields[h];
    const on=copy(off);
    assign(on,'balanced');
    const startStock=copy([stock(off),shelves(off)]);
    for(let d=0;d<7;d++){
      const time=now+d*day;
      const earned=s=>Object.values(s.company.fields).reduce((n,flags)=>n+flags.toString(2).split('1').length-1,0);
      for(const s of [off,on]){
        const before=earned(s),xp=copy(s.board.xp);
        prepareBoard(s,time);
        if(!s.board.day.standing)assert.ok(changeStanding(s,'crewRiver',s.board.day.offers[0],time));
        assert.equal(s.board.day.done.length,1);
        assert.ok(s.board.day.standing);
        assert.ok(earned(s)-before<=age);
        assert.deepEqual(s.board.xp,xp);
        assert.deepEqual([stock(s),shelves(s)],startStock);
        assert.ok(s.board.service.last.length<=age);
        const snapshot=copy([s.board.day,s.board.week,s.company.fields,operations(s)]);
        s.board=boardCopy(s);
        prepareBoard(s,time);
        assert.deepEqual([s.board.day,s.board.week,s.company.fields,operations(s)],snapshot);
      }
      assert.deepEqual(on.board.day.done,off.board.day.done);
      assert.deepEqual(on.board.week.done,off.board.week.done);
      covered++;
    }
  }
  t.diagnostic(covered+' paired daily boards with a real standing order');
});
