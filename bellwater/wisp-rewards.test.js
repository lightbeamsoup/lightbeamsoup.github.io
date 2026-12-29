import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {
  charted,dispatch,lastField,leave,plan,prepareBoard,readBoard,report,searchAid,site,step,tipOffer
} from './board.js';

const now=Date.UTC(2026,4,12,8);
function town(age=1){
  const s=fresh(now,1);
  s.almanac.zone='UTC';
  if(age===2)s.car='freight';
  prepareBoard(s,now);
  Object.assign(s.board,{tools:['lamp'],tool:'lamp'});
  s.board.day.offers=['timber','survey','rescue'];
  return s;
}

function logs(s,cache){
  assert.ok(leave(s,'timber','mara',false,now));
  // Same map and equipment. Swap one bundle for the cache on the river
  // or beyond the hoist. Both paths finish with three logs.
  const path=s.car?
    ['go1','take','go4','duty-low','duty-lift2',cache?'go6':'go5',cache?'open':'take','go9',cache?'take':'help','go11']:
    ['go2','take',cache?'go4':'go5',cache?'open':'take','go8','take','go11',cache?'take':'help','go13'];
  let result;
  for(const cmd of path){
    result=step(s,cmd,now);
    assert.ok(result);
  }
  return result;
}

test('Three cargo alone earns one tip in either age. A perfect trail records the extra clue even at full stores',()=>{
  for(const age of [1,2]){
    const full=town(age),perfect=town(age),key=age+'-timber';
    full.timber=perfect.timber=48;
    const a=logs(full,false),b=logs(perfect,true);
    for(const s of [full,perfect]){
      assert.equal(s.board.tip,true);
      assert.equal(charted(s,'timber'),true);
      assert.equal(s.timber,48);
    }
    assert.equal(a.stored,0);
    assert.equal(b.stored,0);
    assert.equal(full.board.best[key],6);
    assert.equal(perfect.board.best[key],7);
    assert.equal(site(full.board),null);
    assert.ok(site(perfect.board));
    assert.match(a.deliveryText,/tip saved/);
    assert.doesNotMatch(a.deliveryText,/Perfect trail/);
    assert.match(b.deliveryText,/Perfect trail.*Personal best.*No extra reward/);
    assert.deepEqual(perfect.board.xp,full.board.xp);
    assert.equal(plan(full,'survey','patrol').odds,plan(perfect,'survey','patrol').odds);
    perfect.board=readBoard(perfect.board);
    assert.match(lastField(perfect).insights.join(' '),/Perfect trail/);
  }
});

test('A tip preview leads to a real job or recovery. A miss spends it and its original odds survive a reload',()=>{
  const s=town(2);
  s.age.skills.mara='arc';
  Object.assign(s.board,{tool:null,tools:[],tip:true});
  const before=structuredClone(s),job=tipOffer(s,'mara');
  assert.match(job.action,/^ask-\w+-mara$/);
  assert.match(job.detail,/→.*find a clue/);
  assert.deepEqual(s,before);
  s.board.lead=0;
  const next=tipOffer(s,'mara'),aid=searchAid(plan(s,'survey','mara',true,now));
  assert.equal(next.action,'plan-site-mara');
  assert.ok(next.detail.includes(aid.change));
  assert.equal(aid.tip,true);
  assert.equal(aid.after-aid.before,5);
  assert.equal(searchAid(plan(s,'survey','mara',false,now,true)),null);
  assert.ok(dispatch(s,'survey','mara',true,now));
  assert.equal(s.board.tip,false);
  s.board.away.roll=100;
  s.age.gear.standard='rigging';
  s.board=readBoard(s.board);
  const result=report(s,now);
  assert.equal(result.found,false);
  assert.ok(result.spent.detail.includes(aid.change));
  assert.match(result.spent.detail,/even on a miss/);
  assert.equal(tipOffer(s,'mara'),null);
  assert.deepEqual(lastField(s).spent,result.spent);
});

test('A second clue covers its own site first, leaving one tip for another job',()=>{
  const s=town(2);
  Object.assign(s.board,{tip:true,lead:4,hint:true});
  assert.match(tipOffer(s,'patrol').action,/^ask-/);
  assert.equal(searchAid(plan(s,'ore','patrol',true,now)).tip,false);
  assert.ok(dispatch(s,'ore','patrol',true,now));
  assert.match(tipOffer(s,'mara').detail,/already fixed/);
  assert.equal(s.board.tip,true);
  assert.equal(s.board.hint,false);
  assert.match(report(s,now).spent.detail,/No tip spent/);
  assert.ok(dispatch(s,'timber','patrol',false,now));
  assert.equal(s.board.tip,false);
  assert.match(report(s,now).spent.title,/Neighborhood tip/);
});

test('A tip at the cap shows zero gain. Missing or obsolete evidence cannot claim a change',()=>{
  const factors=[['Crew',90],['Civic project',10],['Prism lamp',10],['Survey satchel',10],['Neighborhood tip',10]];
  const aid=searchAid({factors,odds:95});
  assert.equal(aid.before,95);
  assert.match(aid.change,/no gain/);
  assert.equal(searchAid({factors,odds:90}),null);
  assert.equal(searchAid({odds:95}),null);
});
