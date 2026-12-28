import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {actions} from './wisp.js';
import {arrange,choosePath,hire,lesson,onField,recorded} from './company.js';
import {trainingOffer,prepareBoard,readBoard,packBoard,leave,step,dispatch,report,lastField,atlasSearch} from './board.js';
import {fieldTraining} from './field-training.js';

const now=Date.UTC(2026,5,3,10),river='crewRiver',rail='crewRail';
function setup(team,...names){
  const s=fresh(now,31);
  s.almanac.zone='UTC';
  if(team===rail){
    Object.assign(s,{wheel:'oak',machine:'saw',taught:true,car:'people'});
    s.age.results.apprentice={};
  }
  prepareBoard(s,now);
  s.board.day.offers=['repair','survey','timber'];
  for(const h of names){
    if(!['mara','tess'].includes(h))assert.ok(hire(s,h));
    assert.ok(arrange(s,team,h,'add'));
  }
  return s;
}
function finish(s){
  let receipt;
  while(s.board.run){
    const action=actions(s.board.run).find(o=>!o.disabled);
    receipt=step(s,action.id,now);
    assert.ok(receipt);
  }
  return receipt;
}
const roundTrip=b=>readBoard(JSON.parse(JSON.stringify(b.run?packBoard(b):b)));

test('Rue and Noll earn practice and a shared memory, then need a different job for a technique',()=>{
  const s=setup(river,'rue','noll'),before=structuredClone(s);
  const first=fieldTraining(s,river,'timber');
  assert.deepEqual(s,before);
  assert.deepEqual(first,{kind:'timber',members:['rue','noll'],learners:['rue','noll'],bonus:2,
    pairs:[{id:'lunch',stage:1}],trial:false,wishes:[]});
  assert.ok(leave(s,'timber',river,false,now));
  s.board=roundTrip(s.board);
  assert.deepEqual(fieldTraining(s,river,'timber'),first);
  assert.deepEqual(finish(s).training,first);
  assert.deepEqual(recorded(s.company.fields.rue),['timber']);
  assert.deepEqual(recorded(s.company.fields.noll),['timber']);
  assert.deepEqual(s.board.xp.mara,[]);
  assert.ok(leave(s,'timber',river,false,now));
  assert.deepEqual(finish(s).training,{...first,learners:[],pairs:[],bonus:0});
  const second=fieldTraining(s,river,'flour');
  assert.deepEqual(second.pairs,[{id:'lunch',stage:2}]);
  assert.ok(leave(s,'flour',river,false,now));
  assert.deepEqual(finish(s).training,second);
  assert.deepEqual(fieldTraining(s,river,'ore').pairs,[]);
  assert.ok(arrange(s,river,'noll','drop'));
  assert.deepEqual(fieldTraining(s,river,'ore').learners,[]);
  s.board=roundTrip(s.board);
  assert.deepEqual(lastField(s).training,second);
});

test('Industry credits only new learners while preserving the field trial, pair and craft on a delegated job',()=>{
  const s=setup(rail,'tess','fen','jo','ida');
  onField(s,'fen','repair');
  assert.ok(lesson(s,'tess'));
  assert.ok(lesson(s,'bearing'));
  assert.ok(choosePath(s,'tess','gauge'));
  const before=structuredClone(s);
  const pre=fieldTraining(s,rail,'repair');
  assert.deepEqual(s,before);
  assert.deepEqual(pre,{kind:'repair',members:['tess','fen','jo','ida'],learners:['tess','jo','ida'],
    pairs:[{id:'relay',stage:1}],wishes:['tess'],trial:true,bonus:0});
  assert.ok(dispatch(s,'repair',rail,false,now));
  s.board.away.roll=100;
  s.board=roundTrip(s.board);
  assert.deepEqual(fieldTraining(s,rail,'repair'),pre);
  const receipt=report(s,now);
  assert.equal(receipt.found,false);
  assert.deepEqual(receipt.training,pre);
  assert.match(receipt.deliveryText,/Field experience \+1 XP/);
  assert.doesNotMatch(receipt.deliveryText,/shared memory|wish ·|Fen heard/);
  assert.match(receipt.text,/wish · read the letter.*shared memory.*Fen heard/);
  assert.equal(s.board.log[0],receipt.text);
  assert.equal(report(s,now),false);
  assert.equal(s.company.pupil.stage,'trial');
  assert.ok(lesson(s,'belt'));
  assert.deepEqual(s.board.xp.tess,['repair']);
  s.board=roundTrip(s.board);
  assert.deepEqual(lastField(s).training,pre);
});

test('A failed marked search, cancelled run and patrol add no guild practice. A successful retry does.',()=>{
  const s=setup(river,'rue','noll'),before=structuredClone(s.company);
  assert.ok(leave(s,'timber',river,false,now));
  s.board.run=null;
  assert.ok(leave(s,'timber','patrol',false,now));
  assert.equal(finish(s).training,null);
  assert.equal(fieldTraining(s,'patrol','timber').learners.length,0);
  s.board.lead=0;
  assert.ok(dispatch(s,'survey',river,true,now));
  s.board.away.roll=100;
  const miss=report(s,now);
  assert.equal(miss.training,null);
  assert.deepEqual(s.company,before);
  assert.equal(lastField(s).training,null);
  assert.ok(dispatch(s,'survey',river,true,now));
  Object.assign(s.board.away,{roll:100,retry:1});
  const expected=fieldTraining(s,river,'survey');
  assert.deepEqual(report(s,now).training,expected);
  s.board=roundTrip(s.board);
  assert.deepEqual(lastField(s).training,expected);
});

test('Training is a bounded field receipt. Old receipts stay readable and cannot grant new credit',()=>{
  const s=setup(river,'rue','noll');
  assert.ok(leave(s,'timber',river,false,now));
  const a=finish(s),before=structuredClone(s.company);
  s.board.review.training={learners:['rue','constructor','mara','rue'],trial:true,bonus:2,
    pairs:[{id:'lunch',stage:7},{id:'steel',stage:1}],wishes:['rue','tess'],html:'<script>'};
  s.board=roundTrip(s.board);
  assert.deepEqual(lastField(s).training,{...a.training,learners:['rue'],trial:false,bonus:0,pairs:[],wishes:[]});
  assert.equal(s.board.review.training.html,undefined);
  delete s.board.review.training;
  s.board=roundTrip(s.board);
  assert.equal(lastField(s).training,null);
  assert.deepEqual(lastField(s).insights,a.insights);
  assert.deepEqual(s.company,before);
});

test('Atlas awards practice immediately. Existing solo practice does not prevent a new pair memory',()=>{
  const s=setup(river,'mara','tess');
  s.board.xp.mara=['survey'];
  s.wheel='oak';
  assert.ok(choosePath(s,'mara','trace'));
  const first=atlasSearch(s,'mara','survey');
  assert.deepEqual(first.learners,['mara']);
  assert.equal(first.bonus,0);
  assert.deepEqual(first.wishes,[]);
  atlasSearch(s,'tess','survey');
  const pre=fieldTraining(s,river,'survey');
  assert.deepEqual(pre.learners,[]);
  assert.deepEqual(pre.pairs,[{id:'steel',stage:1}]);
  assert.deepEqual(atlasSearch(s,river,'survey'),pre);
  assert.deepEqual(fieldTraining(s,river,'survey').pairs,[]);
  assert.equal(lastField(s),null);
});

test('Coaching is an optional Age II guide swap. The paid lunch survives a save and never multiplies practice or XP',()=>{
  const early=setup(river,'rue','noll');
  early.flour=24;
  assert.equal(trainingOffer(early,'timber',river),null);
  assert.equal(leave(early,'timber',river,false,now,'noll'),false);
  assert.equal(early.flour,24);
  const s=setup(rail,'rue','noll','ida','tess');
  s.flour=6;
  const free=structuredClone(s),before=structuredClone(s);
  const offer=trainingOffer(s,'timber',rail);
  assert.deepEqual(offer.trainees,[{id:'noll',skill:'mend'},{id:'ida',skill:'track'}]);
  assert.equal(trainingOffer(s,'timber','tess'),null);
  assert.equal(offer.cost,3);
  assert.ok(offer.ok);
  assert.deepEqual(s,before);
  assert.equal(leave(s,'timber',rail,false,now,'rue'),false);
  assert.equal(s.flour,6);
  assert.ok(leave(s,'timber',rail,false,now,'ida'));
  assert.equal(s.flour,3);
  assert.equal(leave(s,'timber',rail,false,now,'ida'),false);
  s.board=roundTrip(s.board);
  assert.equal(s.board.run.kit.guide,'ida');
  assert.equal(s.board.run.kit.specialty,'track');
  assert.equal(s.board.run.stamina,3);
  assert.deepEqual(s.company,before.company);
  assert.ok(leave(free,'timber',rail,false,now));
  assert.equal(free.flour,6);
  assert.equal(free.board.run.kit.guide,'rue');
  assert.equal(free.board.run.stamina,2);
  assert.deepEqual(finish(s).training,finish(free).training);
  assert.deepEqual(s.company,free.company);
  assert.deepEqual(s.board.xp,free.board.xp);
  assert.equal(trainingOffer(s,'timber',rail),null);
  assert.ok(trainingOffer(s,'ore',rail));
});

test('Coaching leaves three flour and charges at most one meal, including packed and automatic lunches',()=>{
  for(const packed of [false,true])for(const heat of [false,true])for(const provision of [false,true]){
    const s=setup(rail,'rue','noll');
    s.research.active=heat?'heat':null;
    s.age.results.shift={};
    s.life.provision=provision;
    s.board.favor=packed;
    const cost=packed?1:heat?2:3;
    s.flour=2+cost;
    const quote=trainingOffer(s,'ore',rail);
    assert.equal(quote.cost,cost);
    assert.equal(quote.ok,false);
    assert.equal(leave(s,'ore',rail,false,now,'noll'),false);
    assert.equal(s.flour,2+cost);
    assert.equal(s.board.favor,packed);
    s.flour++;
    assert.ok(leave(s,'ore',rail,false,now,'noll'));
    assert.equal(s.flour,3);
    assert.equal(s.board.favor,false);
    assert.equal(s.board.run.stamina,3);
    s.board.run=null;
    assert.deepEqual(recorded(s.company.fields.noll),[]);
    assert.equal(s.flour,3);
  }
});
