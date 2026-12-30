import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {chapterShelves,archiveShelves} from './chapter-shelves.js';
import {route} from './industry.js';
import {connectionIds,branches,freeRun} from './connection.js';

function sign(s,keys){
  for(const id of keys)s.age.results[id]={summary:'Signed '+id};
}
function railway(){
  const s=fresh(0,42);
  Object.assign(s,{wheel:'oak',orin:true,ending:'lamp',machine:'winch',landing:'mill',taught:true,
    second:true,leader:'self',tunnel:true,power:true,third:true,car:'freight'});
  sign(s,['mill','reedbank','forge','survey','signal','departure','jobMara']);
  return s;
}
const ids=items=>items.map(i=>i.id);

test('New stories show one main step and keep practice apart from optional work and replays',()=>{
  const s=fresh(0,1);
  let page=chapterShelves(s);
  assert.equal(page.next,'mill');
  assert.deepEqual(ids(page.practice),['belfry','generator']);
  assert.equal(page.optional.length,0);
  assert.equal(archiveShelves(s).selected.count,0);
  s.wheel='oak';s.orin=true;sign(s,['mill']);
  page=chapterShelves(s);
  assert.equal(page.next,'belfry');
  assert.ok(!page.fight.done&&!page.fight.practice);
  assert.deepEqual(ids(page.practice),['generator']);
  assert.deepEqual(ids(page.optional),['jobMara','jobOrin']);
  assert.equal(archiveShelves(s).selected.count,1);
});

test('The landing, crew jobs and unlearned patterns remain available after the train',()=>{
  const s=railway(),before=structuredClone(s);
  const page=chapterShelves(s);
  assert.equal(page.age,2);
  assert.equal(page.next,'firstBell');
  assert.deepEqual(ids(page.earlier).sort(),['copyCharm','jobOrin','jobPip','jobTess','order']);
  assert.deepEqual(page.optional,[]);
  assert.equal(archiveShelves(s).selected.age,1);
  assert.deepEqual(s,before);
  sign(s,['firstBell','seam']);
  const first=chapterShelves(s);
  assert.equal(first.next,'kiln');
  assert.deepEqual(ids(first.optional),['copyLantern']);
  assert.equal(archiveShelves(s).selected.age,2);
  assert.equal(first.progress[0].count,2);
  assert.equal(first.progress[0].done,false);
});

test('The traveling bell completes Industry. Signing the exchange starts a fresh Connection list',()=>{
  const s=railway();
  sign(s,route.slice(0,-1));
  const before=chapterShelves(s);
  assert.equal(before.next,'exchange');
  assert.ok(before.progress.every(p=>p.done));
  sign(s,['exchange']);
  const after=chapterShelves(s);
  assert.equal(after.next,connectionIds[0]);
  assert.ok(after.progress.every(p=>!p.done));
  assert.equal(archiveShelves(s).selected.age,2);
});

test('Paused first runs and replays surface once, including older jobs, side branches and free trails',()=>{
  const s=railway();
  sign(s,[...route,...connectionIds]);
  const [first,second]=branches[0].ids;
  sign(s,[first,freeRun]);
  const files=['seam','jobOrin','copyCharm',second,freeRun];
  for(const key of files)s.age.files[key]={orders:['old']};
  const before=structuredClone(s);
  const book=chapterShelves(s);
  assert.equal(book.next,null);
  assert.ok(book.progress.every(p=>p.done));
  assert.deepEqual(ids(book.saved).sort(),files.sort());
  assert.deepEqual(ids(book.saved.filter(t=>t.done)),['seam']);
  assert.ok(book.earlier.every(t=>!files.includes(t.id)));
  assert.equal(book.optional.length,0);
  const archive=archiveShelves(s);
  assert.equal(archive.selected.age,2);
  assert.equal(archive.selected.paused,1);
  assert.equal(archiveShelves(s,1).selected.age,1);
  const linked=archiveShelves(s,undefined,0);
  assert.equal(linked.selected.age,3);
  assert.equal(linked.target,branches[0].name);
  const replayIds=ids(linked.selected.projects.flatMap(p=>p.entries));
  assert.ok(replayIds.includes(first)&&!replayIds.includes(second)&&!replayIds.includes(freeRun));
  assert.deepEqual(s,before);
});

test('A paused main expedition has one story card. Standalone saved fights remain reachable.',()=>{
  const s=railway();
  sign(s,['firstBell']);
  s.age.files.seam={};
  const page=chapterShelves(s,{belfry:{done:true,paused:true},generator:{done:true,paused:false}});
  assert.equal(page.next,'seam');
  assert.deepEqual(ids(page.saved),['belfry']);
  assert.match(page.step.title,/Resume/);
});
