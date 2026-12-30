import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,saveTown,loadTown} from './campaign.js';
import {readBoard,plan,prepareBoard} from './board.js';
import {census,decide} from './borough.js';
import {townForks} from './town-forks.js';
import {decision} from './decisions.js';
import {boroughPages} from './borough-ui.js';
import {permanent} from './permanent.js';
import {activityPlan} from './activity-plan.js';
import {trailHelp} from './civic-trail.js';
import {passMeasure,reviewOptions,hearingPreview,confirmHearing,restoreHearing} from './town-votes.js';
import {recordChronicle,memories} from './chronicle.js';
import {launchPolicy} from './launch-policy.js';

const now=Date.now();
function town(){
  const s=fresh(now,125);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',worked:true,landing:'quay',taught:true,second:true,hauled:true,leader:'self',tunnel:true,power:true,third:true,car:'people',board:readBoard(),ore:24,timber:45,flour:24});
  Object.assign(s.age.results,{firstBell:{choice:'parts'},seam:{vein:'spring'},kiln:{salvage:'flux'},gear:{drive:'torque'},ironBell:{choice:'parts'},yard:{civic:'baths',requests:4,summary:'Evening baths'}});
  Object.assign(s.life,{heat:'share',home:'bank'});
  Object.assign(s.borough,{square:'green',homes:'hill',depot:'quay'});
  s.atlas.log.chain={choice:0,open:true,way:0};
  s.atlas.log.orchard={choice:1,open:true,way:1};
  return s;
}
function storage(t){
  const old=globalThis.localStorage,store=new Map();
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
}
const reload=s=>{assert.ok(saveTown(s));return loadTown(now)};
function preUpdate(s){
  delete s.borough.hearing;
  return reload(s);
}
const ui=()=>{
  const text=(...a)=>a.join(' ');
  return boroughPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,stash:text,done:text,esc:text});
};
test('The spare shift still helps when Drowned Belfry and Reedbank cover both searches',()=>{
  const s=town(),pages=ui();
  const offer=pages.views.floor(s);
  assert.match(offer,/× No/);
  assert.match(offer,/Fen ×/);
  assert.match(offer,/Drowned Belfry/);
  assert.match(offer,/Reedbank/);
  assert.match(offer,/Only a pipe chosen first/);
  for(const [id,kind] of [['evening','rescue'],['trial','ore'],['pipe','repair']]){
    const view=townForks(s,'bo-vote-'+id),o=view.options.find(t=>t.id==='bo-vote-'+id);
    const next=o.after;
    assert.match(o.extra,/Once per led/);
    assert.equal(plan(next,kind,'mara').points,plan(s,kind,'mara').points);
    assert.equal(plan(next,kind,'mara').kit.trailAid,id);
    assert.equal(plan(next,kind,'mara',false,now,true).kit.trailAid,undefined);
    assert.equal(decide(next,id),false);
    if(id!=='pipe'){
      assert.match(pages.views.floor(next),/Install the second pipe/);
      assert.equal(decide(next,'pipe'),true);
      assert.equal(trailHelp(next,'repair'),undefined);
    }
    assert.equal(next.ore,19);
    assert.equal(next.borough.shift,id);
    assert.equal(trailHelp(next,kind),id);
    assert.match(pages.views.floor(next),/Fen/);
    assert.equal(decide(next,'pipe'),false);
  }
});
test('New votes unlock independently. Previews, actual effects, records and reload agree',t=>{
  storage(t);
  const s=town();
  s.life.home=null;
  for(const id of ['yard','pilots','relays','kitchens'])assert.equal(passMeasure(s,id),false);
  s.life.home='row';
  s.age.results.cPostbag={};
  for(const [field,ids] of [['quayVote',['yard','pilots']],['valleyVote',['kitchens','relays']]]){
    for(const id of ids){
      const copy=structuredClone(s),action='bo-pass-'+id;
      assert.equal(decision(action),'Permanent');
      assert.equal(ui().select(copy,action),field);
      const proposal=townForks(s,action);
      assert.deepEqual(copy,proposal.options.find(o=>o.id===action).after);
      assert.equal(proposal.options.length,2);
      for(const other of ids)assert.equal(passMeasure(copy,other),false);
      assert.equal(townForks(copy,action),null);
      assert.equal(permanent(copy).find(p=>p.id==='per-'+field).done,true);
      recordChronicle(copy,now);
      const saved=reload(copy);
      assert.equal(saved.borough[field],id);
      assert.equal(memories(saved).filter(e=>e.id==='civic-'+id).length,1);
      assert.deepEqual(reviewOptions(saved),{});
    }
  }
});
test('Returning towns get one joint proposal for existing decisions only, never later votes',t=>{
  storage(t);
  const freshTown=town();
  assert.deepEqual(reviewOptions(reload(freshTown)),{});
  let s=preUpdate(freshTown);
  const base=reviewOptions(s);
  assert.deepEqual(base,{home:'bank',square:'green',heat:'share'});
  assert.ok(decide(s,'trial'));
  assert.ok(passMeasure(s,'pilots'));
  s=reload(s);
  assert.deepEqual(reviewOptions(s),base);
  assert.ok(hearingPreview(s,base).blocked);
  assert.equal(hearingPreview(s,{...base,shift:'evening'}),null);
  assert.equal(hearingPreview(s,{...base,home:'prototype'}),null);
  assert.match(hearingPreview(s,{...base,heat:'keep'}).blocked,/short/);
  const draft={...base,home:'row',square:'market'};
  const old=structuredClone(s),p=hearingPreview(s,draft);
  assert.deepEqual(s,old);
  assert.equal(confirmHearing(s,draft,null),false);
  assert.equal(confirmHearing(s,draft,p.check),true);
  assert.equal(s.borough.shift,'trial');
  assert.equal(s.borough.quayVote,'pilots');
  assert.equal(s.borough.square,'market');
  assert.equal(confirmHearing(s,draft,p.check),false);
  assert.deepEqual(reviewOptions(reload(s)),{});
});
test('One signature preserves yesterday’s records and the paid pipe, including in Age III',t=>{
  storage(t);
  let s=town();
  decide(s,'trial');
  decide(s,'pipe');
  s.age.results.cCouncilExchange={councilService:'ward',summary:'First clinic'};
  s.age.results.exchange={office:'Both'};
  recordChronicle(s,now);
  const first=memories(s).filter(t=>['home','square','steam','pipe','vote','fenShift'].includes(t.id));
  assert.equal(first.length,6);
  s=preUpdate(s);
  const draft={...reviewOptions(s),home:'row',square:'market',heat:'keep',shift:'evening',launch:'library'};
  s.age.shipping={policy:'civic',left:1};
  assert.match(hearingPreview(s,draft).blocked,/dispatch/);
  s.age.shipping={policy:'pause',left:0};
  const p=hearingPreview(s,draft);
  assert.equal(p.blocked,'');
  assert.ok(confirmHearing(s,draft,p.check));
  assert.equal(s.ore,19);
  recordChronicle(s,now);
  s=reload(s);
  recordChronicle(s,now);
  assert.equal(s.borough.pipe,true);
  assert.equal(s.borough.shift,'evening');
  assert.equal(s.age.results.cCouncilExchange.councilService,'ward');
  assert.equal(launchPolicy(s),'library');
  assert.equal(memories(s).filter(t=>t.id==='hearing').length,1);
  for(const e of first)assert.deepEqual(memories(s).find(t=>t.id===e.id),e);
});
test('New pipe is re-priced on confirmation. A staged choice can be backed out without cost',t=>{
  storage(t);
  const a=town();
  decide(a,'evening');
  const s=preUpdate(a),pages=ui();
  pages.select(s,'bo-hearing');
  pages.select(s,'bo-propose-shift-pipe');
  assert.match(pages.views.hearing(s),/24 → 19 ore/);
  assert.equal(pages.select(s,'bo-terms'),'terms');
  pages.select(s,'bo-hearing');
  pages.select(s,'bo-ratify');
  assert.equal(s.ore,24);
  pages.select(s,'bo-propose-shift-pipe');
  pages.select(s,'bo-terms');
  s.research.active='heat';
  pages.select(s,'bo-ratify');
  assert.equal(s.ore,24);
  assert.ok(s.borough.hearing.eligible);
  assert.equal(pages.select(s,'bo-terms'),'terms');
  assert.match(pages.views.terms(s),/24 → 21 ore/);
  pages.select(s,'bo-ratify');
  assert.equal(s.ore,21);
  assert.equal(s.borough.pipe,true);
  assert.equal(s.borough.shift,'pipe');
  pages.select(s,'bo-ratify');
  assert.equal(s.ore,21);
  assert.equal(census(s).late,true);
});
test('Rejected proposals still identify the motion, preserve residents and leave the hearing open',t=>{
  storage(t);
  const a=town();
  a.borough.square='market';
  decide(a,'evening');
  const s=preUpdate(a),base=reviewOptions(s),old=structuredClone(s);
  const unheated={...base,heat:'keep',shift:'trial'};
  const opposed=hearingPreview(s,unheated);
  assert.match(opposed.blocked,/Test Tess’s design.*short/);
  assert.match(opposed.lines.join(' '),/Protect an evening → Test Tess’s design/);
  assert.doesNotMatch(opposed.lines.join(' '),/undefined/);
  assert.equal(confirmHearing(s,unheated,opposed.check),false);
  const hungry={...base,square:'green'};
  const fewer=hearingPreview(s,hungry);
  assert.match(fewer.blocked,/displace families/);
  assert.equal(confirmHearing(s,hungry,fewer.check),false);
  assert.deepEqual(s,old);
  const paid={...base,shift:'pipe'};
  const p=hearingPreview(s,paid);
  assert.match(p.lines.join(' '),/Give up · Rescue.*Gain · Once per led Wisp trip · Repair/);
  assert.ok(confirmHearing(s,paid,p.check));
});
test('Activity pins for the vote and ordinary second pipe have distinct identities',()=>{
  const s=town();
  prepareBoard(s,now);
  const row=()=>activityPlan(s).rows.find(t=>t.id==='bo-floor');
  assert.equal(row().key,'bo-floor');
  decide(s,'trial');
  assert.equal(row().key,'bo-pipe');
  decide(s,'pipe');
  assert.equal(row(),undefined);
});
test('Malformed hearing fields cannot supply extra keys or entries',()=>{
  const s=town();
  restoreHearing(s,{hearing:{eligible:['unknown','home','home','toString','shift']}});
  assert.deepEqual(reviewOptions(s),{home:'bank'});
});
