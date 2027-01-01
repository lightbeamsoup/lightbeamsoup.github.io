import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './chapters.js';
import {fresh} from './campaign.js';
import {roster} from './guild.js';
import {outfit} from './equipment.js';
import {benefits} from './industry.js';
import {festivals} from './festivals.js';
import {createRun} from './wisp.js';
import {shownReserves} from './works-orders.js';
import {episodeTips} from './help-episodes.js';
import {extraHelp} from './help-extras.js';
import {deskRows} from './help-pages.js';
import {missionRows,shipmentRows,trailRows} from './mission-help.js';
import {hallPages} from './hall-ui.js';
import {hallbookPages} from './hallbook.js';
import {heritagePages} from './heritage-ui.js';
import {servicePages} from './service-ui.js';
import {reportPages} from './report-ui.js';
import {chroniclePages} from './chronicle-ui.js';
import {mandatePages} from './mandate-ui.js';
import {methodsPages} from './methods-ui.js';
import {flightPages} from './flight-ui.js';
import {watchLogPages} from './watch-log-ui.js';
import {operationPages} from './operations-ui.js';
import {commandPages} from './command-ui.js';
import {masteryPages} from './mastery-ui.js';
import {companyPages} from './company-ui.js';
import {atlasPages} from './atlas-ui.js';
import {researchPages} from './research-ui.js';
import {boroughPages} from './borough-ui.js';
import {upgradePages} from './upgrades-ui.js';
import {townPages} from './life-ui.js';

const town=()=>fresh(Date.UTC(2026,11,5),125);
function context(s=town()){
  return {town:s,crew:roster(s),results:{},kit:outfit(s),support:{parts:1,scouts:1,guards:1},
    cart:'none',facts:{},wardenRules:3,convoyRules:2,combatRules:2,serial:0};
}
function verify(rows,name){
  assert.ok(rows?.length,name);
  for(const row of rows){
    assert.equal(row?.length,2,name);
    for(const part of row){
      assert.equal(typeof part,'string',name);
      assert.ok(part.trim(),name);
      assert.doesNotMatch(part,/\b(undefined|null|NaN)\b|\[object Object\]/,name);
    }
  }
}
const body=rows=>rows.flat().join(' ');

test('Every chapter and optional expedition has a guide that leaves the saved kit alone',()=>{
  assert.deepEqual(Object.keys(episodeTips).sort(),Object.keys(episodes).sort());
  for(const [id,m] of Object.entries(episodes)){
    const ctx=context(),state=m.initial(ctx),trip={id,state,ctx};
    const before=structuredClone(trip);
    const rows=missionRows(trip);
    verify(rows,id);
    assert.ok(rows.length>=2,id);
    assert.deepEqual(trip,before,id);
  }
});

test('All desk pages, subviews, festival games and journal tabs have their own rules',()=>{
  const s=town();
  const pages=['directory','routes','daily','weekly','wisp','kit','brief','result','sent','quit'];
  for(const section of [hallPages,hallbookPages,heritagePages,servicePages,reportPages,chroniclePages,
    mandatePages,methodsPages,flightPages,watchLogPages,operationPages,commandPages,masteryPages,companyPages,atlasPages,researchPages,boroughPages,upgradePages,townPages]){
    pages.push(...Object.keys(section({},{}).views));
  }
  for(const name of pages)verify(deskRows(name,name,s),name);
  for(const key of ['stats-field','stats-town','stats-goals','stats-battle','bonusReview','hallbook-picture','scouts'])
    verify(deskRows(key,'desk',s),key);
  assert.match(body(deskRows('activities','activities',s,{training:true})),/Train with/);
  for(const discovery of ['glass','tide','oven'])verify(deskRows('discoveries','discoveries',s,{discovery,puzzle:true}),discovery);
  const games=festivals.map(({id})=>extraHelp('performance',{playing:true,performance:id})[0][0]);
  assert.equal(new Set(games).size,festivals.length);
  for(const tab of ['overview','review','stores','quay'])verify(extraHelp('journal',{tab}),tab);
  for(const key of ['gate','standalone','guide','almanac','sketches','sketch','festivals','firstBellPreview','notebook','soundPanel'])
    verify(extraHelp(key),key);
});

test('Support costs and works supplies follow the assignment and current phase',()=>{
  const s=town();
  s.age.results.ironBell={choice:'scouts'};
  const before=structuredClone(s);
  for(const id of Object.keys(benefits))verify(shipmentRows(s,id),id);
  assert.match(body(shipmentRows(s,'apprentice')),/Scouts · 1\/2 Each scout adds 1 Map. Maps can run a route/);
  assert.match(body(shipmentRows(s,'yard')),/locate homes/);
  assert.match(body(shipmentRows(s,'shift')),/weather forecast/);
  assert.deepEqual(s,before);
  const mine={id:'seam',ctx:context(s),state:{phase:'mine',oil:-2,drills:0,pings:3}};
  assert.match(body(missionRows(mine)),/Oil 0 · Braces 0 · Soundings 3/);
  delete mine.state.oil;
  verify(missionRows(mine),'partial mine');
  const ctx=context(s),id='yard',state=episodes[id].initial(ctx);
  const read=()=>body(missionRows({id,state,ctx},{},true));
  assert.match(read(),/Locate a home spends 1 Map/);
  state.phase='rush';state.cover=0;
  assert.match(read(),/Cover 0/);
  assert.match(read(),/automatically spends 1 Cover/);
  assert.match(read(),/Reading the forecast is free/);
  state.phase='test';
  assert.match(read(),/1 Cover for 1 heat/);
});

test('A new shift shows the next plan, the active shift and a log entry each use their own stock',()=>{
  const ctx=context(),id='shift',state=episodes[id].initial(ctx);
  Object.assign(state,{phase:'desk',parts:80,cover:70,maps:60,operator:'fen',pledges:[0]});
  const plan=shownReserves(state);
  assert.equal(plan.supplyLabel,'Planned');
  assert.equal(plan.parts,state.resource.parts+4);
  assert.equal(plan.cover,state.resource.cover+1);
  const read=()=>body(missionRows({id,state,ctx}));
  assert.match(read(),new RegExp('Planned reserves Parts '+plan.parts+' · Cover '+plan.cover));
  assert.doesNotMatch(read(),/Parts 80/);
  state.phase='strategy';
  episodes[id].act(state,'steady',ctx);
  assert.equal(state.cover,plan.cover+2);
  assert.equal(state.parts,plan.parts);
  assert.equal(state.maps,plan.maps);
  Object.assign(state,{phase:'review',log:[{parts:3,cover:0},{parts:2,cover:1}],review:0});
  assert.match(read(),/After bell 1 Parts 3 · Cover 0/);
  state.review=1;
  assert.match(read(),/After bell 2 Parts 2 · Cover 1/);
});

test('Wisp distinguishes access from a clue, tracks protection and changes duties with the age',()=>{
  const r=createRun(10,'timber',{specialty:'dispatch',tool:'shield',age:2,duty:2});
  const before=structuredClone(r);
  assert.match(body(trailRows(r,true)),/^Stamina · 2\/4/);
  assert.match(body(trailRows(r)),/Brass key · held/);
  assert.match(body(trailRows(r)),/Clue · open/);
  assert.match(body(trailRows(r)),/Shield · ready/);
  assert.deepEqual(r,before);
  for(const phase of ['travel','threat','camp','cargo','relic','duty']){
    r.phase=phase;
    verify(trailRows(r),phase);
  }
  const crane=trailRows(r);
  r.kit.duty=3;
  assert.notDeepEqual(trailRows(r),crane);
});
