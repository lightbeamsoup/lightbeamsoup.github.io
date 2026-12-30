import test from 'node:test';
import assert from 'node:assert/strict';
import {launchPolicy} from './launch-policy.js';
import {branches,currentFacts,history,departurePlan,freeRun} from './connection.js';
import {council,councilOrders,setCouncilOrder} from './council.js';
import {postscript,findEdition} from './festivals.js';

function town(original){
  const results={cJunction:{}};
  for(const id of branches[0].ids)results[id]={};
  results.cCouncilExchange={councilService:original,summary:'First charter'};
  return {age:{results},borough:{accords:{}},life:{},landing:'mill',car:'people',third:true,flour:15,timber:2,ore:0};
}
test('A review cannot unlock a civic service in a town without an original charter',()=>{
  const s=town(null);
  s.borough.launchOverride='ward';
  for(const record of [{councilService:'constructor'},null]){
    s.age.results.cCouncilExchange=record;
    assert.equal(launchPolicy(s),undefined);
    assert.equal(setCouncilOrder(s,'civic'),false);
    assert.equal(postscript(s,findEdition('rivers3')),'');
  }
  s.age.results.cCouncilExchange={councilService:'library'};
  s.borough.launchOverride='constructor';
  assert.equal(launchPolicy(s),'library');
});

test('The current launch reaches the quay, festival and future dispatches without rewriting a departure or the first report',()=>{
  for(const [original,policy] of [['ward','library'],['library','ward']]){
    const s=town(original),before=structuredClone(s.age.results),first=departurePlan(s,freeRun,'none');
    s.borough.launchOverride=policy;
    assert.equal(history(s).councilService,original);
    assert.equal(first.ctx.facts.councilService,original);
    assert.equal(currentFacts(s).councilService,policy);
    assert.equal(departurePlan(s,freeRun,'none').ctx.facts.councilService,policy);
    assert.equal(departurePlan(s,'cCouncilExchange','none').ctx.facts.councilService,undefined);
    assert.match(postscript(s,findEdition('rivers3')),policy==='library'?/library boat/:/clinic launch/);
    const option=councilOrders(s).policies.find(o=>o.id==='civic');
    assert.match(option.label,policy==='library'?/library/:/clinic/);
    assert.ok(setCouncilOrder(s,'civic'));
    assert.ok(setCouncilOrder(s,'run'));
    assert.match(s.age.shipping.last,policy==='library'?/copybook/:/nurse/);
    assert.equal(s.age.shipping.left,2);
    assert.deepEqual(s.age.results,before);
  }
});

test('The agreed valley service colors the exchange and its three free visits',()=>{
  const exchange=council.find(m=>m.id==='councilExchange');
  for(const policy of ['ward','library'])for(const valley of ['kitchens','relays']){
    const s=town(policy),pattern=valley==='kitchens'?/soup/i:/lantern/i;
    s.borough.valleyVote=valley;
    const ctx=departurePlan(s,'cCouncilExchange','none').ctx;
    const final={...exchange.initial(ctx),level:2,order:[0,2,1,3,1,2]};
    const choice=exchange.view(final,ctx).actions.find(a=>a.id===policy);
    assert.match(choice.detail,pattern);
    assert.match(councilOrders(s).policies.find(o=>o.id==='civic').detail,pattern);
    assert.ok(setCouncilOrder(s,'civic'));
    for(let i=0;i<3;i++){
      assert.ok(setCouncilOrder(s,'run'));
      assert.match(s.age.shipping.last,pattern);
    }
    assert.equal(setCouncilOrder(s,'run'),false);
    assert.deepEqual([s.flour,s.timber,s.ore],[15,2,0]);
  }
});
