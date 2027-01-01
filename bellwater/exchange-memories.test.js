import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {route} from './industry.js';
import {openEpisode,play} from './chapters.js';
import {localJourneyIds,localJourney,recoverLocalJourneys} from './exchange.js';
import {waterfront} from './waterfront.js';
import {departurePlan} from './connection.js';
const now=Date.UTC(2026,6,4,10);
const light={phase:'morning',weather:'clear'};
const stocks=s=>[s.flour,s.timber,s.ore,s.works,s.company];
function town(t){
  const old=globalThis.localStorage,bank=new Map();
  globalThis.localStorage={getItem:k=>bank.get(k),setItem:(k,v)=>bank.set(k,v)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  const s=fresh(now,81);
  for(const cmd of ['patch','loaves','keeper','saw','work','mill','teach','cast','haul','send-orin','power','ring','people'])
    assert.ok(move(s,cmd,now));
  for(const id of route.slice(0,-1))s.age.results[id]={choice:'parts',summary:'Done'};
  return s;
}
function run(s,trip,...commands){
  for(const cmd of commands)assert.ok(play(s,trip,cmd),cmd);
}
const reload=s=>{assert.ok(saveTown(s));return loadTown(now)};
const local=['town','local','next'];
test('An older two-and-two town can recover all four local stories on a free replay and keep its signed line',t=>{
  let s=town(t);
  const first=openEpisode(s,'exchange');
  for(const id of [0,1,0,1])run(s,first,'pick'+id,'send','next');
  run(s,first,'sign');
  s=reload(s);
  const original=structuredClone(s.age.results.exchange);
  assert.equal(original.office,'Shared dispatch office');
  assert.equal(waterfront(s,light).local,undefined);
  const prior=structuredClone(stocks(s));
  run(s,openEpisode(s,'exchange'),...local);
  s=reload(s);
  const trip=openEpisode(s,'exchange');
  assert.deepEqual(s.age.results.exchange,original);
  for(let i=1;i<4;i++)run(s,trip,...local);
  run(s,trip,'sign');
  s=reload(s);
  assert.equal(s.age.notice,'localJourneys');
  assert.deepEqual(s.age.results.exchange,{...original,supplement:[0,1,2,3]});
  assert.deepEqual(stocks(s),prior);
  assert.equal(waterfront(s,light).local.line,localJourney(3).text);
  assert.deepEqual(localJourneyIds(s.age.results.exchange),[0,1,2,3]);
  assert.equal(new Set(localJourneyIds(s.age.results.exchange).map(i=>localJourney(i).text)).size,4);
  assert.equal(departurePlan(s,'cPostbag','none').ctx.town.age.results.exchange.supplement,undefined);
  const repeat=openEpisode(s,'exchange');
  for(let i=0;i<4;i++)run(s,repeat,...local);
  run(s,repeat,'sign');
  assert.equal(s.age.notice,'replay');
  assert.deepEqual(s.age.results.exchange,{...original,supplement:[0,1,2,3]});
  assert.deepEqual(stocks(s),prior);
});
test('Previously earned local journeys, new replays and invalid entries stay distinct',t=>{
  let s=town(t);
  s.age.results.exchange={office:'Ironfall workshop',points:[3,0],notes:[['a','b','Town record']],local:[0],supplement:[0,2,2,8]};
  s=reload(s);
  const report=s.age.results.exchange;
  assert.deepEqual(report.supplement,[2]);
  assert.deepEqual(recoverLocalJourneys(report,{local:[1,3,1,0]}),[1,3]);
  assert.deepEqual(report.supplement,[2,1,3]);
  assert.deepEqual(report.local,[0]);
  assert.deepEqual(report.notes,[['a','b','Town record']]);
  assert.deepEqual(localJourneyIds({local:[2],supplement:['2',-1,null,9]}),[2]);
});
