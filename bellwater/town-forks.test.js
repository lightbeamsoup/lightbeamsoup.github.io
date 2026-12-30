import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard,plan} from './board.js';
import {nations} from './neighbors.js';
import {boroughPages} from './borough-ui.js';
import {townPages} from './life-ui.js';
import {townForks} from './town-forks.js';

function town(){
  const s=fresh(0,1);
  Object.assign(s,{wheel:'oak',landing:'quay',ending:'keeper',machine:'saw',board:readBoard(),
    timber:24,flour:18,ore:14});
  return s;
}
function later(){
  const s=town();
  Object.assign(s,{taught:true,second:true,power:true,third:true,car:'people'});
  Object.assign(s.age.results,{gear:{},yard:{civic:'glass'},apprentice:{}});
  s.life.home='row';
  return s;
}
function review(s,id){
  const before=structuredClone(s),preview=townForks(s,id);
  assert.ok(preview,id);
  for(const o of preview.options){
    assert.ok(o.label&&o.detail);
    if(o.disabled){
      assert.equal(townForks(s,o.id),null,o.id);
      continue;
    }
    const ui=o.id.startsWith('bo-')?boroughPages({}):townPages({});
    const copy=structuredClone(s);
    assert.ok(ui.select(copy,o.id));
    assert.deepEqual(o.after,copy,o.id);
    assert.notDeepEqual(o.after,s);
    assert.equal(townForks(o.after,o.id),null);
  }
  assert.deepEqual(s,before);
  return preview;
}

test('Family comparisons protect unopened memories. Only Nia’s field lesson adds search points',()=>{
  const s=later();
  for(const id of ['bank-bread','crossing-orin','bench-notes','lesson-swap']){
    const story=review(s,'chooseFamily-'+id);
    assert.match(story.note,/Story only/);
    assert.ok(story.options.every(o=>o.stats.length===0));
  }
  assert.equal(townForks(s,'chooseFamily-atlas-rescue'),null);
  s.age.results.pass={};
  s.borough.square='green';
  const lesson=review(s,'chooseFamily-atlas-rescue');
  for(const {after,stats:[{kind}]} of lesson.options){
    const score=town=>plan(town,kind,'mara').points;
    assert.equal(score(after)-score(s),5);
  }
});

test('Council previews follow the actual petition order, charter rate, nursery and shared help',()=>{
  const s=later();
  s.life.home=null;
  assert.equal(townForks(s,'vote-heat-share'),null);
  const home=review(s,'vote-home-bank');
  assert.match(home.options[1].extra,/4 → 2 flour/);
  s.life.home='row';
  const heat=()=>review(s,'vote-heat-keep').options[1];
  assert.match(heat().detail,/Repair · \+5/);
  s.age.results.yard.civic='baths';
  s.borough.square='market';
  assert.match(heat().detail,/Grain · \+5/);
  assert.match(heat().extra,/\+4 food capacity/);
  s.atlas.log.orchard={choice:0};
  assert.match(heat().detail,/Grain · \+0 extra/);
});

test('Standing agreements compare next-hour net, interests and one-time payments including shortfalls',()=>{
  const s=town();
  s.timber=9;
  s.flour=4;
  const {options,note,intro}=review(s,'trade-river-orchard');
  assert.match(intro,/one partner/);
  assert.doesNotMatch(intro,/2-for-2/);
  for(const o of options){
    assert.match(o.cue,/runs low/);
    assert.doesNotMatch(o.cue,/below|[+]\d|charter/);
  }
  assert.match(note,/before restoring power/);
  assert.match(options[0].extra,/food capacity/);
  assert.match(options[1].extra,/timber \+2 → \+3/);
  s.flour=2;
  assert.equal(townForks(s,'trade-river-tide'),null);
  assert.equal(review(s,'trade-river-orchard').options[1].disabled,true);
  assert.equal(townForks(s,'trade-rail-larkspur'),null);
  review(later(),'trade-rail-larkspur');
});

test('Only the drafted location can be confirmed. Aid and spare parcel limits survive previews',()=>{
  const s=later();
  assert.equal(townForks(s,'bo-build-green'),null);
  s.borough.draft='green';
  const {options}=review(s,'bo-build-green');
  assert.equal(options[1].disabled,true);
  assert.equal(options[1].after.borough.square,'market');
  s.borough.draft='lofts';
  s.timber=3;
  assert.equal(townForks(s,'bo-build-lofts'),null);
  assert.equal(townForks(s,'bo-aid-build-lofts'),null);
  s.board.best['1-timber']=4;
  const loft=review(s,'bo-aid-build-lofts').options[1];
  assert.equal(loft.after.timber,2);
  assert.match(loft.extra,/3 timber directly/);
  const next=loft.after;
  next.borough.draft='siding';
  assert.equal(review(next,'bo-build-siding').options.length,1);
});

test('The shift preview distinguishes an ineligible vote, a deferred pipe and a spent shift',()=>{
  const s=later();
  s.life.heat='keep';
  assert.equal(townForks(s,'bo-vote-trial'),null);
  const {options}=review(s,'bo-vote-evening');
  assert.equal(options[1].disabled,true);
  const after=options[0].after;
  after.ore=1;
  after.board.best['2-repair']=7;
  const pipe=review(after,'bo-aid-vote-pipe').options;
  assert.equal(pipe.length,1);
  assert.equal(pipe[0].after.borough.shift,'evening');
  assert.match(pipe[0].detail,/Repair · \+5/);
  s.life.heat='share';
  assert.match(review(s,'bo-vote-trial').options[2].extra,/no search or food bonus/);
});

test('All charters compare the actual borrowed tool and freight price. Only first agreements qualify',()=>{
  for(const id of nations){
    const s=later();
    s.borough.berth=s.borough.lift='joint';
    const [gear,freight]=review(s,'bo-gear-'+id).options;
    assert.match(freight.detail,/2 \w+ for 2/);
    const kind=gear.stats[0].kind,score=t=>plan(t,kind,'mara').points;
    assert.equal(score(gear.after)-score(s),id==='larkspur'?0:10);
    assert.equal(townForks(freight.after,'bo-ship-'+id),null);
    assert.equal(townForks(freight.after,'bo-gear-'+id),null);
    Object.assign(s,{flour:0,ore:0,timber:0});
    assert.equal(townForks(s,'bo-gear-'+id),null);
    s.board.best['1-'+kind]=4;
    assert.match(review(s,'bo-aid-freight-'+id).note,/supply/);
  }
});

test('Outdated and incomplete actions cannot reopen a comparison or spend a reserve',()=>{
  const s=later();
  s.life.heat='keep';
  const before=structuredClone(s);
  for(const id of [null,'vote','bo-build-constructor','trade-rail-ironfall-x','bo-aid-vote-trial','bo-ship-orchard','chooseFamily-missing-bread'])
    assert.equal(townForks(s,id),null);
  assert.deepEqual(s,before);
});
