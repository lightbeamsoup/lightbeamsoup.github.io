import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,saveTown,loadTown} from './campaign.js';
import {route} from './industry.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {exchangeCargo} from './exchange-cargo.js';
import {orderStrip} from './field-ui.js';
import {guidance} from './field-hints.js';
import {missionRows} from './mission-help.js';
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

function funded(t){
  const s=town(t);
  return Object.assign(s,{flour:24,timber:48,ore:24});
}
test('A major load follows the bid type, including the free pass. Reviewing either bid or asking for help spends nothing',t=>{
  const fares=[['parts','guards'],['scouts','parts'],['guards','scouts'],['parts','guards']];
  const base=funded(t);
  for(const kind of ['parts','guards','scouts']){
    const id='load-'+kind;
    const s=structuredClone(base),trip=openEpisode(s,'exchange',id);
    for(const pair of fares){
      for(const [i,k] of pair.entries()){
        run(s,trip,'pick'+i);
        const before=structuredClone(s.age.files.exchange);
        const c=exchangeCargo(trip);
        assert.equal(c.action?.id,k===kind?id:undefined);
        assert.ok(c.tickets[i].toLowerCase().includes(k));
        assert.equal(c.tickets[i].includes('free pass'),i===trip.state.partner);
        assert.equal(missionRows(trip)[0][0],c.label);
        assert.ok(guidance(trip).observation.includes(c.line));
        assert.deepEqual(s.age.files.exchange,before);
        assert.deepEqual(trip.used,[]);
        run(s,trip,'back');
      }
      run(s,trip,...local);
    }
    assert.match(exchangeCargo(trip).line,/No later matches/);
    assert.equal(trip.state.local.length,4);
  }
});
test('The load card survives the last gear use, save restoration, a new service and a timetable retry',t=>{
  const node=tag=>({tag,children:[],dataset:{},classList:{add(){}},setAttribute(){},
    append(n){this.children.push(n)},replaceChildren(){this.children=[]}});
  const bar=node('section'),prior=globalThis.document;
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  globalThis.document={createElement:node,getElementById:()=>bar};
  let s=funded(t),trip=openEpisode(s,'exchange','load-parts');
  const card=()=>{
    orderStrip(trip,cmd=>run(s,trip,cmd),()=>{trip=undoTrip(s,trip)});
    assert.equal(bar.hidden,false);
    return bar.children.find(n=>n.className==='localLoad');
  };
  run(s,trip,'pick0');
  const fares=trip.state.stock.parts;
  trip.state.stock.parts=0;
  assert.match(exchangeCargo(trip).line,/Use gear → Sell a survey/);
  trip.state.stock.parts=fares;
  run(s,trip,'use:gauge');
  assert.equal(card().dataset.tactic,'load-parts');
  card().onclick();
  assert.match(card().children[0].textContent,/attached/);
  bar.children.find(n=>n.className==='orderResult').children[1].onclick();
  assert.deepEqual(trip.used,['gauge']);
  card().onclick();
  run(s,trip,'send','next');
  const file=structuredClone(s.age.files.exchange),paid=structuredClone(stocks(s));
  s=reload(s);
  trip=openEpisode(s,'exchange');
  assert.deepEqual(s.age.files.exchange,file);
  assert.deepEqual(stocks(s),paid);
  assert.match(card().children[1].textContent,/Used on service 1 · The first school run/);
  assert.equal(bar.children.length,1);
  assert.deepEqual(trip.state.local,[0]);
  assert.deepEqual(trip.state.points,[1,0]);
  run(s,trip,...local,...local,...local,'restart','pick0');
  assert.match(card().children[1].textContent,/previous timetable/);
  assert.equal(play(s,trip,'use:load-parts'),false);
});
test('An unused load survives resuming a different bid, shows the next match and needs a fare or pass',t=>{
  let s=funded(t);
  run(s,openEpisode(s,'exchange','load-scouts'),'pick0');
  const paid=structuredClone(stocks(s));
  s=reload(s);
  const trip=openEpisode(s,'exchange','load-parts');
  assert.deepEqual(stocks(s),paid);
  assert.match(exchangeCargo(trip).label,/Scouts load · unused/);
  assert.match(exchangeCargo(trip).line,/service 2 with Ironfall/);
  run(s,trip,'send','next','pick0');
  trip.state.stock.scouts=0;
  assert.equal(exchangeCargo(trip).action,null);
  assert.match(exchangeCargo(trip).line,/needs 1 scout/);
  run(s,trip,'back','town','local','next','pick1');
  assert.match(exchangeCargo(trip).line,/Last match/);
  run(s,trip,'use:load-scouts','send');
  assert.equal(trip.state.pass,false);
  assert.deepEqual(trip.state.points,[1,1]);
  assert.deepEqual(trip.state.local,[1,2]);
});
test('Small shipments, regular kit and old timetables explain their lack of cargo and retain local service',t=>{
  const base=funded(t);
  for(const [load,line] of [['guards',/Small shipment/],[null,/Regular kit/],['older',/older departure/]]){
    const s=structuredClone(base);
    const trip=openEpisode(s,'exchange',load==='older'?null:load);
    if(load==='older'){delete trip.ctx.fieldPlan;delete trip.ctx.ordersV}
    const c=exchangeCargo(trip);
    assert.equal(c.label,'No major load');
    assert.match(c.line,line);
    assert.match(c.local,/Run the local train/);
    assert.equal(c.action,null);
    run(s,trip,...local);
    assert.deepEqual(trip.state.local,[0]);
  }
});
