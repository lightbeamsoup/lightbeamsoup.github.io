import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {harborPlan,crossing,clockHands} from './harbor.js';
import {makeTown} from './town.js';
import {agreements} from './agreement.js';

function settlement(){
  const s=fresh(Date.UTC(2027,0,1),4);
  Object.assign(s,{wheel:'oak',second:true,third:true,ending:'keeper',orin:true,landing:'mill',car:'freight'});
  Object.assign(s.age.results,{exchange:{office:agreements.shared.name},cContract:{train:'freight'},
    cCouncilExchange:{councilService:'library'},cStation:{dedication:'passage'}});
  return s;
}

test('The same bank is rebuilt on the first car, signed exchange and ascent in an existing town',()=>{
  const s=fresh(Date.UTC(2027,0,1),4);
  assert.equal(harborPlan(s).roof,'wharf');
  assert.equal(crossing(harborPlan(s),'morning',0),null);
  s.car='people';
  assert.equal(harborPlan(s).roof,'shed');
  for(const [key,roof] of Object.entries({shared:'vault',ironfall:'truss',larkspur:'garden',seasonal:'awning'})){
    s.age.results.exchange={office:agreements[key].name};
    assert.equal(harborPlan(s).roof,roof);
    s.ascent={done:[]};
    assert.equal(harborPlan(s).roof,'pavilion');
    assert.equal(harborPlan(s).office,key);
    delete s.ascent;
  }
});

test('Only built services cross. Daylight changes the first boat and gaps leave the water empty',()=>{
  const s=settlement(),plan=harborPlan(s);
  assert.equal(crossing(plan,'morning',0).kind,'school');
  assert.equal(crossing(plan,'dusk',0).kind,'library');
  assert.equal(crossing(plan,'night',0).kind,'ferry');
  assert.equal(crossing(plan,'night',10),null);
  s.age.results.cContract.train='people';
  s.borough.launchOverride='ward';
  const next=harborPlan(s);
  assert.equal(crossing(next,'afternoon',0).kind,'barge');
  assert.equal(crossing(next,'dusk',0).kind,'ward');
  const seen=new Set();
  for(let i=0;i<17*next.hulls.length*10;i++){
    const boat=crossing(next,'morning',i/10);
    if(!boat)continue;
    assert.ok(boat.x>=131&&boat.x<=227&&boat.alpha>=0&&boat.alpha<=1);
    seen.add(boat.kind);
  }
  assert.deepEqual(seen,new Set(['ferry','barge','ward']));
  const frozen=harborPlan(s,{train:'freight',councilService:'library',dedication:'freight'});
  assert.deepEqual(frozen.hulls,plan.hulls);
  assert.ok(frozen.goods&&!next.goods);
});

test('The terminal shows local or preview time with both hands meeting at noon',()=>{
  const hands=m=>clockHands(m).map(pair=>pair.map(n=>n||0));
  assert.deepEqual(hands(0),[[0,-6],[0,-9]]);
  assert.deepEqual(hands(720),hands(0));
  assert.deepEqual(hands(570),[[-6,-2],[0,9]]);
});

test('Main, Visit and returning saves can repaint in place without changing the game',t=>{
  const original=globalThis.document;
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document});
  // A browser rejects a malformed color during the first paint, before
  // the sign-in screen releases the town. Validate the stops here too.
  const stops=new Set();
  const gradient=()=>({addColorStop(offset,color){
    assert.match(color,/^(?:transparent|#[0-9a-f]{6}(?:[0-9a-f]{2})?)$/i);
    stops.add(color);
  }});
  let calls=0;
  const context={createLinearGradient:gradient,createRadialGradient:gradient,drawImage(){},clearRect(){},
    scale(){},translate(){},save(){},restore(){},beginPath(){},rect(){},clip(){},fillText(){},strokeText(){},
    fillRect(...rect){if(!rect.every(Number.isFinite))assert.fail('Non-finite rectangle');calls++}};
  const canvas=()=>({getContext:()=>context});
  globalThis.document={createElement:canvas};
  const s=settlement(),draw=makeTown(canvas()),light={phase:'morning',season:'winter',minutes:560,weather:'sun'};
  function frame(t=0){
    calls=0;
    const before=structuredClone(s);
    draw(s,t,light);
    assert.deepEqual(s,before);
    return calls;
  }
  const first=frame(),cached=frame();
  assert.ok(first>cached&&cached>0);
  light.minutes++;
  assert.ok(frame()>cached);
  s.age.results.exchange.office=agreements.larkspur.name;
  assert.ok(frame()>cached);
  s.ascent={done:['lift4','crew4','route5','return5'],lane:'river'};
  assert.ok(frame()>cached);
  for(const t of [1,3,10,17,34,52])frame(t);

  // Returning saves after the landing vote can open on any of these banks.
  Object.assign(light,{phase:'dusk',minutes:18*60+21});
  for(const age of [4,3,2]){
    if(age===3)delete s.ascent;
    if(age===2)s.age.results={};
    for(const vote of ['pilots','yard',null]){
      s.borough.quayVote=vote;
      stops.clear();
      frame();
      assert.equal(stops.has('#77fadc66'),vote==='pilots',`Age ${age} · ${vote}`);
    }
  }
});
