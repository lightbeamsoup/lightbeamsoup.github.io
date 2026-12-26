import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {leave,step,report,dispatch,readBoard,packBoard,prepareBoard,scouts,lastField} from './board.js';
import {createRun,act,actions,trailInsights} from './wisp.js';
import {sendAtlas,inspect,visit,trace,readAtlas,atlasInsights} from './atlas.js';
import {searchOdds,searchInsights,readFactors} from './field-summary.js';

const now=Date.UTC(2026,4,13,12);
function ready(){
  const s=fresh(now,39);
  s.almanac.zone='UTC';
  s.wheel='patch';
  s.machine='saw';
  s.age.skills={mara:'arc',tess:'start'};
  s.company.teams.crewRiver=['tess','mara'];
  prepareBoard(s,now);
  return s;
}
const copy=x=>JSON.parse(JSON.stringify(x));
function finish(s){
  let receipt;
  while(s.board.run)receipt=step(s,actions(s.board.run).find(o=>!o.disabled).id,now);
  return receipt;
}
function details(seed,kit,...commands){
  const r=createRun(seed,'timber',{age:2,...kit});
  for(const id of commands)assert.ok(act(r,id));
  const snap=copy(r);
  const lines=trailInsights(r,'Tess').join(' ');
  assert.deepEqual(r,snap);
  return lines;
}

test('Frozen crew search names the decisive pair, practices, stored delivery and issue after reload',()=>{
  const s=ready();
  s.company.fields={mara:3,tess:3};
  s.company.bonds.steel=3;
  s.company.pairing.steel='repair';
  s.board.lead=3;
  s.car='freight';
  s.board.tools=['lamp'];
  s.board.tool='lamp';
  assert.ok(dispatch(s,'repair','crewRiver',true,now));
  const a=s.board.away;
  assert.ok(a.factors.some(([title])=>title==='Sound and steel'));
  a.roll=a.odds;
  s.board.tool=null;
  s.age.gear.standard='rigging';
  s.board=readBoard(copy(s.board));
  assert.deepEqual(s.board.away,a);
  const receipt=report(s,now);
  assert.ok(receipt.found);
  assert.equal(receipt.follow,true);
  assert.equal(receipt.hero,'crewRiver');
  assert.deepEqual(receipt.members,['tess','mara']);
  assert.equal(receipt.load,1);
  assert.equal(receipt.stock,'timber');
  assert.equal(receipt.stored,0);
  const text=receipt.insights.join(' ');
  assert.match(text,/Tess leads/);
  assert.match(text,/Sound and steel \+8/);
  assert.match(text,/Prism lamp/);
  assert.match(text,/made the difference/);
  assert.match(text,/Survey satchel/);
  assert.match(text,/Recovered · Relay shaft nine/);
  s.company.teams.crewRiver=[];
  s.board=readBoard(copy(s.board));
  assert.deepEqual(lastField(s).insights,receipt.insights);
  assert.equal(report(s,now),false);
});

test('The latest trail and the first crew remain legible after reassignment, changing ages and bad imports',()=>{
  const s=ready();
  assert.ok(leave(s,'timber','crewRiver',false,now));
  assert.equal(s.board.run.kit.guide,'tess');
  s.board=readBoard(copy(packBoard(s.board)));
  const r=finish(s);
  assert.equal(r.hero,'crewRiver');
  assert.deepEqual(s.board.firstRun[1],{kind:'timber',hero:r.hero,members:r.members});
  assert.equal(r.stored,s.timber-4);
  assert.equal(r.follow,false);
  s.company.teams.crewRiver=[];
  s.car='freight';
  s.board=readBoard(copy(s.board));
  assert.deepEqual(lastField(s).insights,r.insights);
  assert.match(r.insights.join(' '),/Tess, Mara/);
  assert.ok(!s.board.review.nodes);
  const invalid=copy(s.board);invalid.review.orders.push('grant');
  assert.equal(readBoard(invalid).review,null);
  assert.ok(leave(s,'rescue','patrol',false,now));
  finish(s);
  assert.deepEqual(s.board.firstRun[1].members,['tess','mara']);
  assert.deepEqual(s.board.firstRun[2],{kind:'rescue',hero:'patrol',members:[]});
});

test('Trail summaries report actual interactions, including overlap, preserved shields and exact weather benefits',()=>{
  assert.match(details(10,{weather:'rain'},'go3','haul','go6','open'),/survey satchel \+ rain saved 2 stamina/);
  assert.match(details(8,{weather:'snow',specialty:'start'},'go1','haul'),/Tess’s quick fit \+ snow saved 2 stamina/);
  const line=details(8,{weather:'snow',tool:'line',loan:true},'go1','haul');
  assert.match(line,/borrowed line saved 2 stamina/);
  assert.doesNotMatch(line,/snow/);
  const fog=details(10,{weather:'mist',tool:'shield'},'go2','hit');
  assert.match(fog,/mist blocked 1 damage/);
  assert.doesNotMatch(fog,/Buckler/);
  assert.match(details(3,{tool:'cell'},'go3','hit'),/Thunder jar caught the hit and restored 1 stamina/);
  assert.match(details(3,{specialty:'arc'},'go3','hit'),/Arc \+1 damage/);
  assert.match(details(24,{weather:'sun',optics:true},'go1','risk'),/Split light preview.*won 2 cargo.*sun \+10/);
  assert.match(details(3,{tool:'grip'},'go3','block','hit','hit'),/ratchet hook kept both/);
});

test('A miss gives no dispatch payout at a marked site. The retry reports both rolls from original evidence',()=>{
  const s=ready();
  s.board.lead=0;
  assert.ok(dispatch(s,'survey','mara',true,now));
  s.board.away.roll=100;
  const missed=report(s,now);
  assert.equal(missed.stored,0);
  assert.equal(missed.load,0);
  assert.equal(missed.found,false);
  assert.match(missed.insights.join(' '),/Still marked/);
  assert.ok(dispatch(s,'survey','mara',true,now));
  Object.assign(s.board.away,{roll:100,retry:1});
  s.board=readBoard(copy(s.board));
  const won=report(s,now);
  assert.equal(won.found,true);
  assert.equal(won.load,1);
  assert.equal(won.stored,1);
  assert.match(won.insights.join(' '),/100 · echo wire 1/);
});

test('Atlas remembers the route conditions or original scout bonuses after weather and equipment change',()=>{
  const s=ready();
  const id='ring',open=visit(s,id,'rain').ways.findIndex(w=>w.via);
  assert.ok(inspect(s,id,open));
  assert.ok(trace(s,id,'rain'));
  s.atlas=readAtlas(copy(s.atlas));
  assert.match(atlasInsights(s,id).join(' '),/rain/);
  const other=ready();
  const h=scouts(other,'survey').find(s=>s.id==='mara');
  assert.ok(sendAtlas(other,id,h));
  const before=atlasInsights(other,id);
  other.age.gear.standard='ward';
  other.atlas=readAtlas(copy(other.atlas));
  assert.deepEqual(atlasInsights(other,id),before);
  assert.match(before.join(' '),/Stormcaller/);
  assert.match(before.join(' '),/Survey satchel/);
});

test('A saved roll always wins over a changed formula, labels are bounded and odds never fall with more points',()=>{
  assert.equal(searchOdds(70),70);
  assert.equal(searchOdds(71),70);
  assert.equal(searchOdds(72),71);
  for(let n=1;n<170;n++)assert.ok(searchOdds(n)>=searchOdds(n-1)&&searchOdds(n)<=95);
  assert.equal(searchInsights({odds:90,roll:88,factors:[['Legacy',90]]}).length,1);
  assert.equal(readFactors([['<img>',10]]),null);
  assert.equal(readFactors(Array(20).fill(['Tess',1])),null);
});
