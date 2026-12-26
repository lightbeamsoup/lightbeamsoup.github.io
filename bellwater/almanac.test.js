import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,loadTown,saveTown,townKey,elapse,move} from './campaign.js';
import {changeZone,hang,observe,pages,readAlmanac,ready,refresh} from './almanac.js';

const places={mill:{},family:{},towers:{},arch:{}};
const before=Date.parse('2026-03-09T03:59:59.999Z'); // Sunday after the NY spring transition
const monday=before+1;
function town(){
  const a=readAlmanac({zone:'America/New_York'});
  assert.equal(refresh(a,places,before),true);
  return a;
}
function rounds(a,now=before){
  for(const id of Object.keys(places))observe(a,places,id,now);
}
test('Sunday is still Sunday at home. Completed rounds only refresh once, at home midnight',()=>{
  const a=town();
  assert.equal(a.daily.since,'2026-03-08');
  assert.equal(a.weekly.since,'2026-03-02');
  rounds(a);
  assert.equal(hang(a,'tide'),true);
  assert.equal(hang(a,'iris'),false);
  rounds(a);
  assert.equal(refresh(a,places,before-86400000),false);
  assert.deepEqual([a.days,a.weeks,a.colors],[1,1,'tide']);
  assert.equal(refresh(a,places,monday),true);
  assert.equal(refresh(a,places,monday),false);
  assert.deepEqual(a.daily.targets,['arch','towers']);
  assert.equal(a.daily.since,'2026-03-09');
  assert.equal(a.weekly.since,'2026-03-09');
  assert.deepEqual([a.daily.seen,a.weekly.seen],[[],[]]);
});
test('An unfinished sketch and even unclaimed pennants survive an extended absence',()=>{
  const later=Date.parse('2026-08-14T12:00:00Z');
  const a=town();
  assert.equal(observe(a,places,'mill',before),true);
  assert.equal(observe(a,places,'mill',before),false);
  assert.equal(observe(a,places,'unbuilt',before),false);
  assert.equal(refresh(a,places,later),false);
  assert.deepEqual(a.daily.seen,['mill']);
  assert.deepEqual(a.weekly.seen,['mill']);
  assert.equal(hang(a,'ember'),false);
  for(const id of ['arch','towers','family'])observe(a,places,id,later);
  assert.equal(ready(a.weekly),true);
  const restored=readAlmanac(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(restored,a);
  assert.equal(refresh(restored,places,later),true);
  assert.equal(restored.daily.since,'2026-08-14');
  assert.equal(restored.weekly.since,'2026-03-02');
  assert.equal(hang(restored,'unknown'),false);
  assert.equal(hang(restored,'iris'),true);
  refresh(restored,places,later);
  assert.deepEqual([restored.days,restored.weeks],[1,1]);
  assert.equal(restored.weekly.since,'2026-08-10');
  assert.deepEqual(restored.weekly.seen,[]);
});
test('Moving home preserves progress and cannot reissue a finished board by changing zones',()=>{
  const a=town();
  observe(a,places,'family',before);
  assert.equal(changeZone(a,'Invalid/Zone',before),false);
  assert.equal(changeZone(a,'Asia/Tokyo',before),true);
  assert.deepEqual(a.daily.seen,['family']);
  rounds(a);
  assert.ok(hang(a,'ember'));
  for(const zone of ['Pacific/Honolulu','Asia/Tokyo','America/New_York']){
    assert.ok(changeZone(a,zone,before));
    assert.equal(refresh(a,places,before),false);
    assert.equal(hang(a,'iris'),false);
  }
  assert.equal(a.days,1);
  assert.equal(a.weeks,1);
});
test('Every page is attainable. A bigger town never increases an assigned goal',()=>{
  const a=town(),all={...places};
  for(const [first,second] of pages){all[first]={};all[second]={}}
  for(let i=0;i<pages.length;i++){
    const now=before+i*86400000;
    refresh(a,all,now);
    assert.equal(a.weekly.goal,4);
    for(const id of a.daily.targets)observe(a,all,id,now);
  }
  assert.equal(a.album.length,pages.length);
  assert.equal(a.days,pages.length);
  assert.ok(hang(a,'iris'));
  refresh(a,all,before+100*86400000);
  assert.equal(a.weekly.goal,5);
});
test('Loading a pre-clock town preserves fractional production and the almanac survives saving',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(key,text)=>data.set(key,text),getItem:key=>data.get(key)??null
  }});
  t.after(()=>original?Object.defineProperty(globalThis,'localStorage',original):delete globalThis.localStorage);
  const old=fresh(before);
  assert.ok(move(old,'oak',before));
  delete old.almanac;
  data.set(townKey,JSON.stringify(old));
  const s=loadTown(before+3599999);
  assert.deepEqual([s.flour,s.at],[2,before]);
  changeZone(s.almanac,'Asia/Tokyo',before);
  observe(s.almanac,places,'mill',before);
  assert.ok(saveTown(s));
  const restored=loadTown(before+3600000);
  assert.deepEqual(restored.almanac,s.almanac);
  assert.equal(restored.flour,5);
  assert.equal(elapse(restored,before),0);
  assert.equal(elapse(restored,before+3*3600000),2);
  assert.equal(restored.flour,11);
});

test('Returning after the notebook fills rotates the reachable pairs without duplicating pages',()=>{
  const a=town();
  const rotation=[];
  for(let n=0;n<8;n++){
    const now=before+n*86400000;
    refresh(a,places,now);
    rotation.push(a.daily.targets.join('/'));
    for(const id of a.daily.targets)observe(a,places,id,now);
  }
  assert.equal(new Set(rotation).size,4);
  assert.deepEqual(rotation.slice(0,4),rotation.slice(4));
  assert.equal(a.days,8);
  assert.equal(a.album.length,4);
});
