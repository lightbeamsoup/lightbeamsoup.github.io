import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {jobs,hire,arrange} from './company.js';
import {prepareBoard,plan,leave,step,dispatch,report,readBoard,packBoard} from './board.js';
import {operations,setOperation} from './operations.js';
import {operationShift} from './service.js';
import {actions} from './wisp.js';

const now=Date.UTC(2026,5,1,8),today='2026-06-01',day=86400000;
function town(age,role){
  const s=Object.assign(fresh(now,31),{wheel:'oak',machine:'saw',orin:true,landing:'mill',taught:true,
    second:true,hauled:true,tunnel:true,third:true,power:true,ending:'keeper',car:age>1?'people':null});
  s.almanac.zone='UTC';
  Object.assign(s.age.results,{reedbank:{},forge:{}});
  if(age>1)Object.assign(s.age.results,{pass:{},seam:{},apprentice:{},convoy:{}});
  if(age===3)Object.assign(s.age.results,{exchange:{},cJunction:{},cRide:{},cDesk:{},cSignature:{},cStation:{}});
  prepareBoard(s,now);
  for(const id of ['rue','noll']){
    assert.ok(hire(s,id));
    assert.ok(arrange(s,'crewRiver',id,'add'));
    s.company.fields[id]=63;
  }
  for(const k of jobs)s.board.best['1-'+k]=4;
  assert.ok(setOperation(s,'home',role));
  return s;
}
function reload(s){
  s.board=readBoard(JSON.parse(JSON.stringify(s.board.run?packBoard(s.board):s.board)));
}
const offer=r=>actions(r).find(a=>a.id==='assist');

test('A shelter travels with the original led trip across saves, replacing exactly one cargo stop',()=>{
  for(const age of [1,2,3])for(const k of jobs){
    const s=town(age,'maintenance');
    Object.assign(operations(s),{rest:k,camp:today});
    assert.equal(plan(s,k,'mara',false,now,true).kit.trailAid,undefined);
    assert.equal(plan(s,k,'mara',false,now).kit.trailAid,'shelter');
    assert.equal(operations(s).rest,k);
    assert.ok(leave(s,k,'mara',false,now));
    assert.equal(operations(s).rest,undefined);
    // A later vote must not change this kit, including during replay.
    s.borough.valleyVote='relays';
    reload(s);
    const r=s.board.run;
    assert.equal(r.kit.trailAid,'shelter');
    const stop=actions(r).find(a=>r.nodes[a.node]?.type==='cargo');
    assert.ok(step(s,stop.id,now));
    reload(s);
    const stamina=s.board.run.stamina;
    assert.ok(offer(s.board.run));
    assert.ok(step(s,'assist',now));
    reload(s);
    assert.equal(s.board.run.stamina,Math.min(4,stamina+1));
    assert.ok(s.board.run.clue);
    assert.equal(s.board.run.load,0);
    while(s.board.run){
      assert.equal(offer(s.board.run),undefined);
      const action=actions(s.board.run).find(a=>!a.disabled);
      assert.ok(step(s,action.id,now));
      reload(s);
    }
    assert.equal(s.board.review.kit.trailAid,'shelter');
    assert.equal(s.board.review.orders.filter(id=>id==='assist').length,1);
    assert.equal(operations(s).rest,undefined);
  }
});

test('Town help supersedes a shelter without permanently blocking the next day’s preparation',()=>{
  const s=town(2,'maintenance');
  Object.assign(operations(s),{rest:'timber',camp:today});
  s.borough.quayVote='yard';
  assert.equal(plan(s,'timber','mara',false,now).kit.trailAid,'yard');
  operationShift(s,now);
  assert.equal(operations(s).camp,today);
  reload(s);
  operationShift(s,now+day);
  const op=operations(s);
  assert.equal(op.camp,'2026-06-02');
  assert.notEqual(op.rest,'timber');
  assert.equal(plan(s,op.rest,'mara',false,now+day).kit.trailAid,'shelter');
});

test('Only a matching dispatch consumes notes. Every route preserves the roll, bonus and review after reload',()=>{
  for(const age of [1,2,3])for(const k of jobs){
    const s=town(age,'exploration');
    s.board.day.offers=[k,...jobs.filter(j=>j!==k).slice(0,2)];
    const base=plan(s,k,'mara',false,now);
    Object.assign(operations(s),{notes:k,chart:today});
    const preview=plan(s,k,'mara',false,now);
    assert.equal(preview.points,base.points+4);
    assert.equal(plan(s,k,'mara',false,now,true).points,base.points);
    assert.ok(!plan(s,jobs.find(j=>j!==k),'mara',false,now).notes);
    assert.equal(operations(s).notes,k);
    assert.ok(dispatch(s,k,'mara',false,now));
    assert.equal(operations(s).notes,undefined);
    const sent=s.board.away;
    assert.deepEqual(sent.factors.at(-1),['Chapter notes',4]);
    assert.equal(sent.odds,preview.odds);
    reload(s);
    assert.deepEqual(s.board.away,sent);
    assert.ok(report(s,now));
    const review=s.board.review;
    reload(s);
    assert.deepEqual(s.board.review,review);
    assert.equal(operations(s).notes,undefined);
    assert.equal(report(s,now),false);
  }
});

test('Tips and second clues take precedence, and a led expedition keeps the notes',()=>{
  for(const mode of ['tip','hint','lead']){
    const s=town(1,'exploration');
    Object.assign(operations(s),{notes:'timber',chart:today});
    s.board.day.offers=['timber','rescue','ore'];
    if(mode==='lead')assert.ok(leave(s,'timber','mara',false,now));
    else{
      if(mode==='hint')s.board.lead=1;
      s.board[mode]=true;
      assert.ok(dispatch(s,'timber','mara',mode==='hint',now));
      assert.ok(!s.board.away.factors.some(([label])=>label==='Chapter notes'));
      assert.equal(s.board[mode],false);
    }
    reload(s);
    assert.equal(operations(s).notes,'timber');
  }
});

test('The last search point from chapter notes can reach 85% but cannot exceed it',()=>{
  const s=town(3,'exploration');
  s.board.built.road='public';
  s.board.tools.push('lamp');
  s.board.tool='lamp';
  assert.equal(plan(s,'survey','pip',false,now).points,99);
  Object.assign(operations(s),{notes:'survey',chart:today});
  const preview=plan(s,'survey','pip',false,now);
  assert.deepEqual(preview.factors.at(-1),['Chapter notes',1]);
  assert.equal(preview.odds,85);
});

test('Supply and a returning timber dispatch each bring one log. Only one belongs to Wisp',()=>{
  const s=town(1,'supply');
  s.timber=0;
  s.flour=s.ore=5;
  s.board.day.offers=['timber','rescue','ore'];
  assert.ok(dispatch(s,'timber','mara',false,now));
  const receipt=report(s,now);
  assert.equal(operations(s).last.home.key,'op-stock');
  assert.equal(s.timber,2);
  assert.equal(receipt.stored,1);
  reload(s);
  assert.equal(s.board.review.stored,1);
  assert.equal(operations(s).last.home.kind,'timber');
});
