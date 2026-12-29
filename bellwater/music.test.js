import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {fresh} from './campaign.js';
import {recordChronicle} from './chronicle.js';
import {keys} from './checkpoint.js';
import {townMusic,boardMusic,fightMusic,memoryMusic,preferences,titles} from './score.js';
import {loopWindow} from './music.js';

test('The first train changes daylight. Rain, night and lantern visits take priority in either age',()=>{
  for(const car of [null,'people','freight']){
    assert.equal(townMusic({car,phase:'day'}),car?'rail':'mill');
    for(const phase of ['dusk','night']){
      assert.equal(townMusic({car,phase}),'night');
      assert.equal(townMusic({car,phase,weather:'rain'}),'rain');
      assert.equal(townMusic({car,phase,weather:'rain',visiting:true,festival:true}),'festival');
    }
  }
});

test('Story music follows threats, exploration and bell dedications, including a visit during a chapter',()=>{
  const scene=(id,state,visiting=false)=>townMusic({phase:'night',current:{id,state},visiting});
  assert.equal(scene('survey',{phase:'map'}),'field');
  assert.equal(scene('survey',{phase:'battle'}),'battle');
  assert.equal(scene('survey',{phase:'battle'},true),'night');
  assert.equal(scene('jobMara',{stage:'travel',enemies:[7]}),'battle');
  assert.equal(scene('jobMara',{stage:'travel',enemies:[]}),'field');
  assert.equal(townMusic({tunnel:true}),'field');
  assert.equal(scene('kiln',{phase:'fight'}),'battle');
  assert.equal(scene('yard',{phase:'rush'}),'battle');
  for(const phase of ['orders','skill','target'])assert.equal(scene('convoy',{phase}),'battle');
  assert.equal(scene('convoy',{phase:'rest'}),'field');
  assert.equal(scene('gear',{}),'rail');
  for(const id of ['firstBell','ironBell','crewBell','lineBell'])assert.equal(scene(id,{}),'festival');
});

test('Wisp and the Atlas temporarily cover the town or story score',()=>{
  for(const page of ['atlas','wisp','brief','run'])assert.equal(boardMusic(page),'field');
  for(const page of ['run','quit'])assert.equal(boardMusic(page,{phase:'threat'}),'battle');
  assert.equal(boardMusic('festival'),'festival');
  assert.equal(boardMusic('report'),null);
  assert.equal(boardMusic('result'),null);
});

test('Real-time battles distinguish a homecoming from a retreat',()=>{
  assert.equal(fightMusic('journey'),'field');
  assert.equal(fightMusic('kit'),'rail');
  assert.equal(fightMusic('fight'),'battle');
  assert.equal(fightMusic('choice'),'night');
  assert.equal(fightMusic('report',true),'night');
  assert.equal(fightMusic('report',false),'field');
});

test('The chronicle celebrates firsts once and leaves routine saves quiet',()=>{
  const s=fresh();
  s.wheel='oak';
  assert.equal(memoryMusic(recordChronicle(s)),'victory');
  s.orin=true;
  assert.equal(memoryMusic(recordChronicle(s)),'discovery');
  s.second=true;
  assert.equal(memoryMusic(recordChronicle(s)),'victory');
  assert.equal(memoryMusic(recordChronicle(s)),null);
  assert.equal(memoryMusic({id:'ironBell',rank:3}),'victory');
  assert.equal(memoryMusic({id:'train',rank:6}),'victory');
  assert.equal(memoryMusic({id:'signal',rank:1}),null);
});

test('Preferences are bounded and independent of both cloud save slots',()=>{
  assert.deepEqual(preferences(),{enabled:true,volume:25});
  for(const volume of [-1,101,NaN,'20',null])assert.equal(preferences({volume}).volume,25);
  for(const volume of [0,23,100])assert.deepEqual(preferences({enabled:false,volume}),{enabled:false,volume});
  assert.ok(!keys.includes('bellwater.music.1'));
});

test('All fourteen MP3s have the same musical duration with or without decoder padding',()=>{
  // Seconds observed in WebKit and the length of the unpadded master.
  const tracks={battle:[41.184,288/7],discovery:[1.692,1.65],festival:[36.036,36],
    river:[20.052,20],sparks:[20.052,20],jubilee:[20.052,20],rivers:[20.052,20],invention:[21.060,21],
    field:[40.068,40],mill:[60.048,60],night:[64.044,64],rail:[50.040,50],
    rain:[60.048,60],victory:[2.340,2.28]};
  assert.deepEqual(Object.keys(titles).sort(),Object.keys(tracks).sort());
  for(const [name,[padded,master]] of Object.entries(tracks)){
    assert.ok(statSync(new URL('./music/'+name+'.mp3',import.meta.url)).size>0);
    assert.deepEqual(loopWindow(name,master),{start:0,end:master});
    const range=loopWindow(name,padded);
    assert.equal(range.start,1105/32000);
    assert.ok(range.end<=padded);
    assert.ok(Math.abs(range.end-range.start-master)<1/32000);
  }
});
