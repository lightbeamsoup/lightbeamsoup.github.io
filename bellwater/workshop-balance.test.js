// Throughput probes, not forecasts of play. Assume successful requests,
// full starting stock, continuous hourly shifts and no other spending.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {hour,HOUR} from './resource-ledger.js';
import {readWorks,useProvision,worksLimits} from './fabrication.js';

const start=Date.UTC(2026,4,11,7);
function model(stage,lean){
  const s=Object.assign(fresh(start,53),{
    wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,
    second:true,hauled:true,tunnel:true,power:true,third:true,car:'people',flour:24,timber:48,ore:24
  });
  s.almanac.zone='UTC';
  s.age.results.reedbank={charter:'school'};
  if(lean)Object.assign(s,{wheel:'patch',machine:'winch',landing:'quay',car:'freight'});
  const built=[];
  if(stage!=='early'){
    built.push('siding','bench','canteen');
    Object.assign(s.age.results,{gear:{drive:'torque'},seam:{},apprentice:{},pass:{}});
  }
  if(stage==='regional'){
    Object.assign(s.age.results,{exchange:{},yard:{},copyGauge:{}});
    built.push('ironfall','larkspur');
  }
  s.works=readWorks({order:'both',parts:4,kits:4,built,supply:{limit:2}});
  return s;
}

for(const stage of ['early','late','regional'])for(const lean of [false,true]){
  const name=stage+(lean?' · patch and winch':' · oak and saw');
  test(name+' · the two permitted crew supplies each take one stocked shift to replace',()=>{
    const s=model(stage,lean),cap=worksLimits(s);
    for(let h=0;h<168;h++){
      if(h%24===0){
        const paid=useProvision(s,h?'timber':'repair',start+h*HOUR);
        assert.equal(!!paid,h<48);
      }
      hour(s);
      assert.equal(s.works.parts,cap.parts);
      assert.equal(s.works.kits,cap.kits);
    }
  });
  if(stage==='early')continue;
  test(name+' · stress case of two parts and two kits per day still leaves mature shelves mostly full',()=>{
    const s=model(stage,lean),cap=worksLimits(s);
    let full=0;
    for(let h=0;h<168;h++){
      if(h%24===0){
        // Hypothetical drawdown. There is no recurring charge in the game.
        s.works.parts-=2;
        s.works.kits-=2;
        assert.ok(s.works.parts>=1&&s.works.kits>=1);
      }
      hour(s);
      if(s.works.parts===cap.parts&&s.works.kits===cap.kits)full++;
    }
    assert.equal(full,147);
  });
}
