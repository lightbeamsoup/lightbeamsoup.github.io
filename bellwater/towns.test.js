import test from 'node:test';
import assert from 'node:assert/strict';
import {editTown,slots,townName,towns} from './towns.js';
import {fresh,loadTown,saveTown,townKey} from './campaign.js';
import {archive,readArchive,summary} from './backup.js';
import {keys} from './checkpoint.js';

const profile='bellwater.profile',first=slots[0].key,second=slots[1].key;
const start=()=>fresh(500,11);
const original=Object.freeze({[first]:JSON.stringify(fresh(200,1))});
const edit=(data,type,slot,name)=>editTown(data,{type,slot,name},start);

test('A name survives the first morning, a reload, a backup and the comparison view',async t=>{
  const old=globalThis.localStorage;
  const store=new Map();
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  assert.equal(towns(original)[0].name,'Town 1');
  const data=edit(original,'rename',1,'  Nia’s Quay ⚓  ');
  store.set(townKey,data[first]);
  const s=loadTown(200);
  assert.equal(s.name,'Nia’s Quay ⚓');
  s.wheel='patch';
  assert.ok(saveTown(s));
  assert.equal(loadTown(200).name,s.name);
  const file=await readArchive(await archive({[first]:store.get(townKey)}));
  assert.equal(towns(file.data)[0].name,s.name);
  assert.match(summary(file.data),/Town 1 ★ · Nia’s Quay ⚓ · Age I · Rediscovery/);
});

test('Names allow Unicode and reject blank, multiline, unsafe and overlong values',async()=>{
  assert.equal(townName(' E\u0301toile 港 '),'Étoile 港');
  assert.equal(townName('🌠'.repeat(32)),'🌠'.repeat(32));
  for(const name of [undefined,null,0,'','  ','\u200b','A\nB','A\t','\u0000','<img>','A\u2028B','A\u202eB','\ud800','🌠'.repeat(33)]){
    assert.equal(townName(name),'');
    assert.throws(()=>edit(original,'rename',1,name));
    assert.throws(()=>edit(original,'new',2,name));
    assert.throws(()=>edit(original,'restart',1,name));
  }
  await assert.rejects(readArchive(await archive({[first]:JSON.stringify({...start(),name:'Impostor\nTown 2'})})));
});

test('Creating a separate town and opening the first preserve all other records',()=>{
  const {battles}=slots[0];
  const before=Object.freeze({...original,[battles[0]]:'{"mode":"fight"}'});
  const pair=edit(before,'new',2,'Dawn');
  assert.deepEqual(pair,{...before,[second]:JSON.stringify({...start(),name:'Dawn'}),[profile]:'2'});
  assert.match(towns(pair)[0].detail,/1 paused fight/);
  assert.equal(towns(pair)[1].active,true);
  assert.equal(towns(pair)[1].empty,false);
  const resumed=edit(pair,'open',1);
  assert.deepEqual(resumed,{...pair,[profile]:'1'});
  assert.equal(Object.hasOwn(before,second),false);
});

test('Renaming a parked Industry town preserves every saved field and keeps the other slot active',()=>{
  const town=fresh(200,4);
  town.car='people';town.age.results.mill={wheel:'oak'};
  town.board={away:{hero:'mara'}};
  const before={...original,[second]:JSON.stringify(town),'bellwater.belfry.4.second':'{"mode":"fight"}'};
  const renamed=edit(before,'rename',2,'Evening');
  assert.deepEqual(renamed,{...before,[second]:JSON.stringify({...town,name:'Evening'})});
  assert.match(summary(renamed),/Town 2 · Evening · Age II · Industry · 1 report · Crew out · 1 paused fight/);
  assert.equal(towns(renamed)[0].active,true);
});

test('Deleting either town removes only its battles and leaves a reusable slot',()=>{
  const both=edit(original,'new',2,'Dawn');
  for(const k of keys)if(!Object.hasOwn(both,k))both[k]='{"mode":"fight"}';
  Object.freeze(both);
  for(const {slot,key,battles} of slots){
    assert.equal(battles.length,3);
    const keep=slots[2-slot];
    const after=edit(both,'delete',slot);
    assert.deepEqual(Object.keys(after).sort(),[profile,keep.key,...keep.battles].sort());
    assert.equal(after[profile],String(keep.slot));
    for(const k of [keep.key,...keep.battles])assert.equal(after[k],both[k]);
    assert.ok(towns(after)[slot-1].empty);
    const next=edit(after,'new',slot,'Another Dawn');
    assert.equal(JSON.parse(next[key]).name,'Another Dawn');
    for(const k of battles)assert.equal(Object.hasOwn(next,k),false);
  }
});

test('Only a fresh restart can replace the single surviving town',()=>{
  for(const {slot,key,battles} of slots){
    const data={[key]:original[first],[profile]:String(slot),[battles[1]]:'{"mode":"fight"}'};
    assert.throws(()=>edit(data,'delete',slot));
    assert.throws(()=>edit(data,'new',slot,'Again'));
    const result=edit(data,'restart',slot,'Again');
    assert.deepEqual(result,{[key]:JSON.stringify({...start(),name:'Again'}),[profile]:String(slot)});
  }
});

test('Stale or invalid requests never reuse an occupied slot or select a missing town',()=>{
  const both=edit(original,'new',2,'Dawn');
  for(const slot of ['2',0,3,1.5,null])assert.throws(()=>edit(both,'open',slot));
  for(const type of ['open','delete','rename','restart'])assert.throws(()=>edit(original,type,2,'Evening'));
  for(const type of ['new','restart','overwrite'])assert.throws(()=>edit(both,type,1,'Evening'));
  assert.throws(()=>edit({...original,[profile]:'3'},'rename',1,'Evening'));
  assert.throws(()=>edit({...original,[profile]:'2'},'new',2,'Evening'));
  assert.throws(()=>edit({...both,[second]:'{}'},'delete',1));
  assert.throws(()=>edit({...original,[second]:''},'new',2,'Evening'));
});
