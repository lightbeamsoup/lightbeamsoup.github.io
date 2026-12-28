import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {equip} from './equipment.js';
import {projects,route,preview,industryTitle} from './industry.js';
import {episode as exchange,timetableCount} from './exchange.js';
import {decisionPreview,optionalRecord,bellLine,industryLedger,bellJobs} from './industry-choices.js';
import {shipmentEffect,gearComparison} from './gear-compare.js';
import {observe,placeStatus,readAlmanac,refresh} from './almanac.js';
import {waterfront} from './waterfront.js';
import {recordChronicle,memories} from './chronicle.js';
import {readBoard} from './board.js';

const now=Date.parse('2026-02-10T03:13:00Z');
function town(){
  const s=fresh(now,11);
  Object.assign(s,{orin:true,car:'people',ending:'keeper',machine:'saw',taught:true,third:true,second:true,wheel:'oak',landing:'mill',board:readBoard()});
  s.age.results.reedbank={charter:'school'};
  return s;
}
test('A shipment previews the actual kit, including limits even when the store is empty',()=>{
  const s=town(),r=s.age.results;
  Object.assign(r,{seam:{vein:'yield'},kiln:{salvage:'flux'},jobTess:{},jobMara:{}});
  s.flour=s.ore=s.timber=0;
  equip(s,'ward');
  const before=structuredClone(s);
  for(const key of ['guards','scouts']){
    const v=shipmentEffect(s,'gear',key);
    assert.ok(!v.ok&&v.capped&&!v.full);
    assert.match(v.detail,/already/);
  }
  const short=shipmentEffect(s,'gear','parts');
  assert.ok(!short.ok&&!short.capped);
  assert.match(short.detail,/Flux 5 → 6 .*Need 4 more ore/);
  assert.deepEqual(before,s);
  s.ore=4;
  const order=shipmentEffect(s,'gear','parts');
  assert.ok(order.ok);
  assert.match(order.detail,/4 → 0 ore/);
  assert.deepEqual(short.gain,order.gain);
  assert.equal(s.ore,4);
  assert.ok(shipmentEffect(s,'pass','guards').ok);
});

test('All four dedications compare the correct phases and keep previous reports intact',()=>{
  const s=town();
  assert.equal(industryLedger(fresh(now,1)),'');
  const expected=[['seam','yard','pass'],['kiln','apprentice','convoy'],['gear','shift','trial'],['exchange']];
  for(const [i,{bell,ids}] of projects.entries()){
    assert.match(bellLine(s,bell),/^Pending/);
    assert.deepEqual(bellJobs(bell),expected[i]);
    const state={choice:'guards'},before=structuredClone(s);
    const v=decisionPreview(s,{id:bell,state},'ring');
    assert.equal(v.rows.length,3);
    for(const [,name,text] of v.rows){
      assert.ok(name);
      for(const id of expected[i])assert.ok(text.includes(industryTitle(id)));
    }
    if(i===3)assert.ok(v.rows.every(row=>row[3].includes('Age III plan')));
    assert.deepEqual(s,before);
    s.age.results[bell]={choice:'guards'};
    assert.equal(decisionPreview(s,{id:bell,state},'ring'),null);
    for(const id of ids)s.age.results[id]={};
    assert.doesNotMatch(bellLine(s,bell),/Pending/);
  }
  assert.match(industryLedger(s),/4\/4/);
  assert.match(industryLedger(s),/practice is free/);
  delete s.age.results.exchange;
  assert.match(industryLedger(s),/10 timber/);
});
test('Preview only appears when the choice is about to stick, including adoption after the test run',()=>{
  const s=town(),yard={id:'yard',state:{found:[],delivered:[1,2,3]}};
  assert.equal(decisionPreview(s,yard,'open'),null);
  assert.match(decisionPreview(s,yard,'finish').rows[0][2],/3 of 5 deliveries/);
  const trial={id:'trial',state:{link:'ironfall'}};
  assert.equal(decisionPreview(s,trial,'ironfall'),null);
  const partner=decisionPreview(s,trial,'sign');
  assert.match(partner.rows[0][3],/4 to 2 timber/);
  s.age.results.gear={drive:'torque'};
  assert.match(decisionPreview(s,trial,'sign').rows[0][3],/Already at the local/);
  const pass={id:'pass',state:{road:'gallery',found:[],notes:[]}};
  assert.match(decisionPreview(s,pass,'file').note,/3 for 2/);
  s.borough.depot='hill';s.borough.accords.ironfall='gear';
  assert.match(decisionPreview(s,pass,'file').note,/Joint lift ready/);
  assert.match(decisionPreview(s,{id:'exchange',state:{points:[1,1],local:[1,2]}},'sign').rows[0][1],/Seasonal/);
});

test('Exchange forecasts match all 81 real itineraries for both partners and never sell unusable supplies',()=>{
  const s=town(),r=s.age.results;
  s.ore=s.flour=24;s.timber=48;
  r.signal={mail:true};
  function actual(ctx,t){
    if(t.day===4)return 1;
    let n=0;
    for(const action of ['pick0','pick1','town']){
      const v=structuredClone(t);
      exchange.act(v,action,ctx);
      const send=exchange.view(v).actions[0];
      if(send.disabled)continue;
      exchange.act(v,send.id,ctx);
      exchange.act(v,'next',ctx);
      n+=actual(ctx,v);
    }
    return n;
  }
  for(const link of ['ironfall','larkspur']){
    r.trial={link};
    for(const civic of ['glass','baths'])for(const kit of ['rigging','field','ward']){
      equip(s,kit);r.yard={civic};
      const count=key=>{
        const ctx={...preview(s,'exchange',key),results:r},v=exchange.initial(ctx);
        const n=actual(ctx,v);
        assert.equal(timetableCount(v),n);
        return n;
      };
      const base=count(null);
      for(const k of ['scouts','parts','guards']){
        const offer=shipmentEffect(s,'exchange',k);
        assert.equal(offer.ok,count(k)>base);
      }
      assert.match(shipmentEffect(s,'exchange','scouts').detail,/no new timetables/);
    }
  }
});
test('Pass notes and name-reading equipment agree about known names',()=>{
  const s=town(),r=s.age.results;
  r.seam={};r.pass={discoveries:[0,1,2],bearings:9};r.jobPip={};
  assert.match(optionalRecord('pass',r.pass),/Pip knows the name · \+3 spares/);
  equip(s,'seal');
  const v=gearComparison(s,'convoy','lantern');
  assert.equal(v.gain.length,1);
  assert.match(v.gain[0],/Forecast turns/);
  assert.deepEqual(v.loss,[]);
});
test('The quay recognizes Jo and the night shift separately without issuing duplicate pennants',()=>{
  const s=town(),a=s.almanac=readAlmanac({zone:'UTC'}),r=s.age.results;
  const read=(id,phrase)=>{
    const map=waterfront(s,{phase:'morning',weather:'clear'});
    refresh(a,map,now);
    assert.match(map[id].line,phrase);
    assert.equal(placeStatus(a,id,map[id]).story,'new');
    assert.ok(observe(a,map,id,now));
    assert.equal(placeStatus(readAlmanac(a),id,map[id]).story,'read');
  };
  r.seam={vein:'spring'};read('landing',/cistern/);
  r.kiln={salvage:'wax'};read('mill',/wax/);
  r.apprentice={method:'adapt'};read('workshop',/Jo/);
  r.shift={operator:'fen'};read('workshop',/third bell/);
  assert.equal(a.weekly.seen.filter(k=>k==='workshop').length,1);
  r.yard={civic:'glass'};read('yard',/tomatoes/);
  s.life.heat='share';read('yard',/seedlings/);
  s.borough.pipe=true;read('yard',/valves/);
  r.trial={link:'ironfall'};read('station',/Ironfall/);
  r.lineBell={choice:'scouts'};read('station',/atlas/);
  r.exchange={office:'Shared dispatch office',points:[2,2]};read('station',/inkpots/);
});
test('Each Industry milestone has a separate illustration and a single first memory',()=>{
  const s=town();
  for(const id of route)s.age.results[id]={choice:'parts',summary:id};
  recordChronicle(s,now);
  const list=memories(s).filter(m=>route.includes(m.id));
  assert.equal(list.length,14);
  for(const m of list)assert.equal(m.art,'industry-'+m.id);
  assert.match(list.find(m=>m.id==='apprentice').story,/Fen goes home/);
  assert.equal(recordChronicle(s,now),null);
});
