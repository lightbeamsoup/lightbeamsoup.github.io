import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {openEpisode} from './chapters.js';
import {route,isAssignment,preview} from './industry.js';
import {relics,blueprint,receive,outfit,equip} from './equipment.js';
import {expeditionStats,comparisons,gearComparison} from './gear-compare.js';

function equipment(){
  const s=fresh(3123,5);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',
    taught:true,second:true,hauled:true,tunnel:true,power:true,third:true,car:'people'});
  for(const id of route)s.age.results[id]={};
  for(const [id,[,,source]] of Object.entries(relics)){
    s.age.results[source]={};
    s.age.results[blueprint(id)]={};
    receive(s,blueprint(id));
  }
  s.age.results.pass={road:'gallery',discoveries:[],bearings:7};
  return s;
}

test('The next route follows campaign and dispatch. Replays do not advance a bell or start a trip',()=>{
  const s=fresh(1000,2);
  s.orin=true;
  assert.equal(comparisons(s).id,'belfry');
  s.ending='keeper';
  assert.equal(comparisons(s).id,'reedbank');
  assert.equal(comparisons(s).status,'Preview');
  s.landing='mill';
  assert.equal(comparisons(s).status,'New trip');
  s.age.results.reedbank={};
  assert.equal(comparisons(s).id,'forge');
  s.taught=true;
  assert.equal(comparisons(s).id,'survey');
  s.age.results.survey={};
  assert.equal(comparisons(s).id,'tunnel');
  s.leader='self';
  assert.equal(comparisons(s).id,'generator');
  assert.equal(comparisons(s).options.some(([k])=>k==='tunnel'),false);
  s.car='people';
  const before=structuredClone(s);
  const next=comparisons(s);
  assert.equal(next.id,'seam');
  assert.equal(next.status,'Preview');
  assert.ok(!next.options.some(([k])=>k==='convoy'));
  assert.deepEqual(s,before);
  const t=equipment();
  assert.equal(comparisons(t,'kiln','convoy').id,'kiln');
  assert.equal(comparisons(t,'kiln').status,'Replay');
});

test('Swapping signatures changes only the relevant orders in the selected encounter',()=>{
  const s=equipment(),before=structuredClone(s);
  const river=gearComparison(s,'belfry','reed');
  assert.deepEqual(river.gain,['Arc per foe 4 → 5']);
  assert.deepEqual(river.loss,['Mend (HP) 8 → 7']);
  assert.equal(river.replaces,'Reed charm');
  const v=gearComparison(s,'convoy','reed');
  assert.deepEqual(v.gain,['Arc damage 6 → 8','Gale per foe 3 → 4']);
  assert.deepEqual(v.loss,['Mend 8 → 6']);
  assert.deepEqual(gearComparison(s,'pass','hook').gain,[]);
  assert.match(gearComparison(s,'pass','hook').same,/ice crossing/);
  assert.match(gearComparison(s,'apprentice','reed').same,/No change/);
  assert.match(gearComparison(s,'belfry','gauge').same,/No change/);
  assert.deepEqual(gearComparison(s,'generator','gauge').loss,['Block first stall']);
  assert.deepEqual(s,before);
});

test('Support stacks up to two and crew kit stays separate from patterns, including stow',()=>{
  const s=equipment();
  s.age.results.ironBell={choice:'guards'};
  assert.ok(equip(s,'ward'));
  const before=structuredClone(s),v=gearComparison(s,'convoy','issue-reed');
  assert.deepEqual(v.details,['Guards 2 → 1/2','Parts 0 → 1/2']);
  assert.deepEqual(v.gain,['Spare parts 2 → 3']);
  assert.deepEqual(v.loss,['Hull per car 21 → 19']);
  const same=gearComparison(s,'convoy','issue-hook');
  assert.ok(same.same&&same.details[0].includes('+1 Guard'));
  assert.equal(preview(s,'convoy','guards').full,true);
  assert.deepEqual(gearComparison(s,'convoy','stow').loss,v.loss);
  assert.match(gearComparison(s,'gear','stow').same,/cap/);
  assert.match(gearComparison(s,'forge','issue-reed').same,/Age II/);
  assert.deepEqual(s,before);
  equip(s,'stow');
  assert.deepEqual(gearComparison(s,'convoy','issue-charm').gain,['Hull per car 19 → 21']);
});

test('Changing equipment leaves a running expedition’s provisions, order history and resources alone',()=>{
  const s=equipment();
  const trip=openEpisode(s,'convoy'),packed=structuredClone(trip.ctx);
  assert.equal(comparisons(s).status,'Next run');
  assert.match(comparisons(s).note,/Already packed.*Woven dressings/);
  const before=structuredClone(s);
  for(const [id] of comparisons(s).options){
    const base=expeditionStats(s,id);
    assert.ok(Object.values(base).every(v=>Number.isFinite(v)||typeof v==='boolean'),id);
    for(const k of Object.keys(relics)){
      assert.doesNotMatch(JSON.stringify(gearComparison(s,id,'issue-'+k)),/NaN|undefined/);
    }
  }
  assert.deepEqual(before,s);
  assert.ok(equip(s,'issue-lantern'));
  assert.ok(equip(s,'gauge'));
  assert.notEqual(outfit(s).pattern,trip.ctx.kit.pattern);
  assert.deepEqual(openEpisode(s,'convoy').ctx,packed);
});

test('Pattern tradeoffs reflect each Industry assignment’s own rules',()=>{
  const s=equipment();
  for(const id of route.filter(isAssignment)){
    const gains=gearComparison(s,id,'issue-anchor');
    const first=expeditionStats(s,id);
    assert.ok(gains.gain.length,id);
    assert.ok(equip(s,'issue-anchor'));
    const second=expeditionStats(s,id);
    assert.notDeepEqual(first,second);
    assert.ok(equip(s,'issue-charm'));
  }
  assert.ok(gearComparison(s,'seam','issue-anchor').loss[0].includes('Starting oil'));
  assert.ok(gearComparison(s,'kiln','issue-anchor').loss[0].includes('Hull'));
  assert.ok(gearComparison(s,'trial','issue-anchor').loss[0].includes('stops'));
  assert.ok(gearComparison(s,'exchange','issue-anchor').loss[0].includes('Guards'));
});

test('Brass comparisons preserve discoveries, count overlapping gear once, and keep the packed loadout',()=>{
  const s=equipment(),r=s.age.results;
  Object.assign(r,{cCount:{},cBrassDoor:{brassShield:true},cBrassSoundings:{brassHelmet:true,brassFlute:true},
    cBrassVoice:{brassReader:'Tess'}});
  equip(s,'stow');
  equip(s,'field');
  const id='cBrassWarden',before=structuredClone(s);
  for(const key of ['cBrassDoor','cBrassSoundings',id]){
    assert.ok(comparisons(s).options.some(([k])=>k===key));
    assert.equal(comparisons(s,key).id,key);
  }
  assert.deepEqual(gearComparison(s,'cBrassDoor','lantern').gain,['Hinge revealed on arrival']);
  assert.deepEqual(gearComparison(s,'cBrassDoor','issue-lantern').gain,[]);
  assert.deepEqual(gearComparison(s,'cBrassSoundings','ward').loss,['Lamp capacity 7 → 6']);
  assert.deepEqual(expeditionStats(s,id),{'Hull':13,'Automatic blocks of 3':2,'Next strike visible':true,
    'Skip a lane':false,'Arc damage':3,'Hull per patch':5,'Starting charge':2,'First answer free':true});
  assert.match(comparisons(s,id).note,/13 hull, 2 blocks/);
  assert.deepEqual(gearComparison(s,id,'ward').gain,['Hull 13 → 15']);
  assert.deepEqual(gearComparison(s,id,'ward').loss,['Next strike visible']);
  assert.deepEqual(gearComparison(s,id,'rigging').gain,['Skip a lane']);
  assert.deepEqual(gearComparison(s,id,'reed').gain,['Arc damage 3 → 4']);
  assert.deepEqual(gearComparison(s,id,'reed').loss,['Hull per patch 5 → 4']);
  assert.deepEqual(gearComparison(s,id,'issue-reed').loss,[]);
  assert.deepEqual(gearComparison(s,id,'issue-reed').gain,['Arc damage 3 → 4']);
  assert.deepEqual(gearComparison(s,id,'gauge').loss,['Automatic blocks of 3 2 → 1']);
  assert.deepEqual(gearComparison(s,id,'issue-lining').gain,[]);
  assert.deepEqual(gearComparison(s,id,'issue-hook').gain,['Skip a lane']);
  assert.deepEqual(s,before);
  equip(s,'hook');
  assert.deepEqual(gearComparison(s,id,'rigging').gain,[]);
  equip(s,'issue-reed');
  assert.deepEqual(gearComparison(s,id,'reed').gain,[]);
  const trip=openEpisode(s,id),packed=structuredClone(trip.ctx);
  equip(s,'ward');equip(s,'issue-lining');
  assert.equal(comparisons(s,id).status,'Next run');
  assert.match(comparisons(s,id).note,/Already packed.*15 hull/);
  assert.deepEqual(openEpisode(s,id).ctx,packed);
});
