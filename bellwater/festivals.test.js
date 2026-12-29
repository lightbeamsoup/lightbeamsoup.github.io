import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,loadTown,saveTown,townKey} from './campaign.js';
import {readChronicle,recordChronicle,memories} from './chronicle.js';
import {editions,festivals,findEdition,unlocked,festivalRecord,readFestivals,completed,keepFestival,
  seeInvitations,invitations,finale,opening,program,middle,response,postscript,festivalMemories} from './festivals.js';
import {guestTurn} from './festival-play.js';
import {answerBell} from './almanac.js';
import {titles} from './score.js';

function town(){
  const s=fresh();
  Object.assign(s,{wheel:'patch',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,
    hauled:true,leader:'self',tunnel:true,power:true,third:true,car:'people'});
  for(const e of editions)if(e.source!=='ending')s.age.results[e.source]={summary:'Reached '+e.name};
  Object.assign(s.age.results,{firstBell:{choice:'scouts'},exchange:{office:'Shared dispatch office'},seam:{vein:'spring'},trial:{link:'ironfall'}});
  return s;
}
test('Each celebration opens on a signed event. Recovered and legacy towns always retain Riverhome I',()=>{
  const s=town(),r=s.age.results;
  assert.equal(festivals.length,6);
  assert.deepEqual(festivals.map(f=>titles[f.track]),festivals.map(f=>f.title));
  assert.equal(invitations(s).length,12);
  for(const e of editions){
    assert.ok(unlocked(s,e));
    if(['ending','reedbank','departure'].includes(e.source))continue;
    const saved=r[e.source];
    delete r[e.source];s.age.files[e.source]={};
    assert.equal(unlocked(s,e),false,e.key);
    assert.equal(keepFestival(s,e,[0,1,0]),false);
    r[e.source]=saved;
  }
  const start=fresh();
  assert.equal(invitations(start).length,0);
  start.ending='lamp';
  assert.deepEqual(invitations(start).map(e=>e.key),['bell1']);
  start.age.results.reedbank={charter:'orchard'};
  assert.equal(invitations(start)[0].key,'river1');
  delete start.age.results.reedbank;
  start.car='freight';
  assert.ok(unlocked(start,findEdition('river1')));
  assert.equal(unlocked(start,findEdition('river2')),false);
  const early=town();
  delete early.age.results.exchange;
  assert.equal(invitations(early).length,6);
  delete early.age.results.trial;
  assert.equal(invitations(early)[0].id,'sparks');
});
test('Opening the book acknowledges invitations once, keeps each activity playable and preserves every old answer',()=>{
  const s=town(),e=findEdition('bell1');
  assert.ok(answerBell(s));
  recordChronicle(s);
  const first=structuredClone(s.chronicle);
  assert.equal(festivalRecord(s,e),'tower');
  assert.equal(invitations(s).length,11);
  assert.equal(seeInvitations(s),true);
  assert.equal(seeInvitations(s),false);
  assert.equal(invitations(s).length,0);
  assert.equal(keepFestival(s,e,[1,1,1]),false);
  assert.equal(keepFestival(s,findEdition('river1'),[0,0,1]),true);
  assert.equal(keepFestival(s,findEdition('river1'),[1,1,0]),false);
  assert.equal(festivalRecord(s,findEdition('river1')),'001');
  recordChronicle(s);
  assert.deepEqual(s.chronicle.slice(0,first.length),first);
  assert.equal(memories(s).filter(x=>x.id==='answeringBell').length,1);
  assert.equal(memories(s)[0].age,1);
  assert.equal(memories(s)[0].id,'feast-river1');
  assert.equal(recordChronicle(s),null);
  s.festivals=readFestivals(s.festivals);
  assert.equal(invitations(s).length,0);
  assert.equal(s.festivals.seen.length,10);
});
test('Every variation of every guest activity can succeed without a handoff, time or sound',()=>{
  function solve(e,c){
    const queue=[[]],seen=new Set();
    while(queue.length){
      const moves=queue.shift();
      const view=guestTurn(e,c,moves);
      if(view.done)return moves;
      if(view.miss||seen.has(view.status)&&e.id!=='river')continue;
      seen.add(view.status);
      assert.ok(moves.length<15,e.key);
      view.buttons.forEach((b,i)=>{if(!b.disabled)queue.push(moves.concat(i))});
    }
  }
  for(const e of editions){
    assert.ok(opening(e).length>15&&program(e).length===5&&middle(e).length===3);
    for(const a of [0,1])for(const b of [0,1]){
      const moves=solve(e,[a,b]);
      assert.ok(moves?.length,e.key);
      assert.notEqual(finale(e,[a,0,1]),finale(e,[a,1,1]));
    }
  }
});
test('The first performance and the festival page survive actual save and load with no stock, quest, XP or attendance farming',t=>{
  const local=new Map(),old=globalThis.localStorage;
  globalThis.localStorage={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  const s=town();
  const progress=()=>JSON.stringify([s.company,s.board,s.timber,s.ore,s.flour,s.age,s.almanac.album,s.almanac.weekly]);
  const baseline=progress();
  for(const e of [...editions].reverse()){
    assert.equal(keepFestival(s,e,[1,0,1]),true);
    if(e.key!=='bell1')assert.equal(s.almanac.answered,false);
    for(const variant of [[],[0,0],[2,0,0],[true,1,1],[1,0,0,0],[0,0,0]])assert.equal(keepFestival(s,e,variant),false);
    assert.equal(s.festivals[e.key],'101');
    assert.ok(response(s,e).length>10);
  }
  assert.ok(s.almanac.answered);
  assert.equal(progress(),baseline);
  recordChronicle(s);
  assert.ok(saveTown(s));
  const reloaded=loadTown();
  assert.equal(invitations(reloaded).length,0);
  assert.deepEqual(reloaded.festivals,s.festivals);
  assert.equal(festivalMemories(reloaded).length,11);
  assert.ok(local.has(townKey));
  assert.deepEqual(readChronicle(reloaded.chronicle,reloaded),reloaded.chronicle);
  assert.ok(JSON.stringify(reloaded.festivals).length<255);
  assert.ok(editions.every(e=>completed(reloaded,e)));
});
test('Optional school and council decisions add a postscript and leave first choices alone',()=>{
  const s=town(),e=findEdition('invention3'),g=findEdition('rivers3');
  keepFestival(s,e,[0,1,0]);keepFestival(s,g,[1,0,1]);
  const original=festivalMemories(s);
  assert.equal(postscript(s,e),'');
  s.age.results.cHearthKey={hearthHeir:'nia'};
  s.age.results.cCouncilExchange={councilService:'ward'};
  assert.match(postscript(s,e),/Nia/);
  assert.match(postscript(s,g),/nurse/);
  assert.deepEqual(festivalMemories(s),original);
  const old=response(s,findEdition('sparks2'));
  s.age.results.seam.vein='yield';
  assert.notEqual(response(s,findEdition('sparks2')),old);
});
test('A bad or stale festival receipt cannot make a locked celebration available',()=>{
  const raw={bell1:'10',river2:'0010',sparks2:5,moon5:'111',jubilee3:'101',seen:['fake','river1','river1','jubilee3']};
  const data=readFestivals(raw),s=fresh();
  assert.deepEqual(data,{jubilee3:'101',seen:['river1']});
  s.festivals=data;
  assert.deepEqual(festivalMemories(s),[]);
  assert.equal(festivalRecord(s,findEdition('jubilee3')),null);
});
