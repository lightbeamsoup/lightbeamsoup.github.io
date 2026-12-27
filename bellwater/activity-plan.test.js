import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {dispatch,leave,packBoard,prepareBoard,readBoard,report} from './board.js';
import {activityPlan,selectActivities,toggleActivity} from './activity-plan.js';
import {markSeen} from './activities.js';

const now=Date.UTC(2026,5,3,10);
function town(fields={}){
  const s=Object.assign(fresh(now,5),{wheel:'oak',orin:true,ending:'keeper',machine:'saw'},fields);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  s.board.day.offers=['repair','rescue','timber'];
  return s;
}
const pin=(s,key)=>toggleActivity(s,key,activityPlan(s));
const active=s=>activityPlan(s).pinned.map(a=>a.id);

test('Pinning, area, status and overlap filters are independent of review and upgrade pins',()=>{
  const s=town(),b=s.board;
  b.goals=['signature-charm'];
  const all=activityPlan(s).rows;
  const list=opts=>selectActivities(activityPlan(s).rows,opts).map(a=>a.id);
  assert.equal(pin(s,'episode-jobMara'),true);
  assert.equal(pin(s,'ask-timber'),true);
  assert.equal(pin(s,'scene-bank'),true);
  assert.deepEqual(b.seenActivities,[]);
  assert.deepEqual(b.goals,['signature-charm']);
  assert.deepEqual(list({area:'guild',kind:'new',multi:true,pinned:true}),['episode-jobMara']);
  for(const area of ['guild','exploration','requests'])
    assert.deepEqual(list({area,kind:'repeat',multi:true,pinned:true}),['ask-timber']);
  for(const area of ['family','town'])assert.deepEqual(list({area,pinned:true}),['scene-bank']);
  assert.deepEqual(list({area:'workshop',pinned:true}),[]);
  markSeen(b,selectActivities(activityPlan(s).rows,{kind:'new',area:'family',pinned:true}));
  assert.deepEqual(list({kind:'ready',pinned:true}),['scene-bank']);
  assert.ok(list({kind:'new'}).includes('scene-crossing'));
  assert.equal(all.length,list({}).length);
  b.day.done=['timber'];
  b.week.done=['timber'];
  assert.deepEqual(list({pinned:true,multi:true}),['episode-jobMara']);
  assert.equal(pin(s,'ask-timber'),true);
  assert.deepEqual(b.activityPins,['scene-bank','episode-jobMara']);
});

test('Saved trails and pending crews carry pins without confusing a parallel run or a new site reward',()=>{
  const s=town();
  pin(s,'ask-timber');
  assert.ok(dispatch(s,'timber','mara',false,now));
  assert.deepEqual(active(s),['return']);
  assert.ok(leave(s,'timber','tess',false,now));
  const own=activityPlan(s).rows.find(a=>a.id==='resume');
  assert.ok(!own.pinned);
  pin(s,own.key);
  s.board=readBoard(packBoard(s.board));
  assert.deepEqual(active(s),['resume','return']);
  report(s,now);
  assert.deepEqual(active(s),['resume']);
  assert.equal(activityPlan(s).pinned[0].key,'ask-timber');
  s.board.run=null;
  assert.deepEqual(active(s),['ask-timber']);
  s.board.lead=1;
  assert.ok(pin(s,'site-1-tool'));
  assert.ok(leave(s,'timber','mara',true,now));
  s.board=readBoard(packBoard(s.board));
  assert.deepEqual(active(s),['resume','ask-timber']);
  s.board.run=null;
  s.board.tools.push('line');
  const plan=activityPlan(s);
  assert.equal(plan.pinned[0].kind,'finished');
  assert.equal(plan.rows.find(a=>a.id==='site').pinned,false);
});

test('A completed family choice, charter or job stays read-only, never pins the replay or freight',()=>{
  const s=town({landing:'quay'});
  for(const id of ['episode-jobMara','scene-crossing','bo-talk-tide'])assert.ok(pin(s,id),id);
  s.age.results.jobMara={};
  s.age.files.jobMara={};
  s.borough.accords.tide='freight';
  s.life.family.crossing='tess';
  const {rows,pinned}=activityPlan(s);
  assert.equal(pinned.length,3);
  assert.ok(pinned.every(a=>a.kind==='finished'&&!a.id&&!a.targets.length));
  assert.equal(rows.find(a=>a.id==='bo-talk-tide').pinned,false);
  assert.equal(rows.find(a=>a.id==='episode-jobMara').pinned,false);
  assert.equal(pin(s,'scene-crossing'),true);
  assert.equal(pin(s,'scene-crossing'),false);
});

test('Only current board actions may be launched from old or malformed pins',()=>{
  const s=town();
  assert.deepEqual(readBoard().activityPins,[]);
  s.board=readBoard({...s.board,activityPins:['<b>','constructor','co-person-constructor','episode-jobMara-foo',
    'site-map-tool','site-0-bogus','co-list','co-list','chooseFamily-bank-bread',4]});
  assert.deepEqual(active(s),['co-list']);
  assert.equal(pin(s,'chooseFamily-bank-bread'),false);
  assert.equal(pin(s,'co-list'),true);
  assert.deepEqual(s.board.activityPins,[]);
});
