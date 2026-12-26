import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {snapshot,deletedCopy,previousCopy,checkpoints,clearProgress} from './checkpoint.js';
import {planEdit,readDeleted} from './recovery.js';
import {slots} from './towns.js';

const [a,b]=slots;
const profile='bellwater.profile',meta='bellwater.checkpoint.1';
const town=(name,seed)=>JSON.stringify({...fresh(500,seed),name});
const journey=JSON.stringify({mode:'journey',book:{notes:[],name:false},trip:[]});
const first={[a.key]:town('Dawn',55),[a.battles[0]]:journey,[profile]:'1'};
const pair={...first,[b.key]:town('Dusk',62),[b.battles[0]]:journey};
const make=()=>fresh(800,99);
function session(data=pair){
  let cloud={revision:12,savedAt:1000,data};
  const map=new Map([['unrelated','untouched']]);
  const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const sync=checkpoints(store,async payload=>{
    assert.equal(payload.revision,cloud.revision);
    return cloud={...payload,revision:cloud.revision+1,savedAt:2000};
  },()=>{});
  sync.start(cloud,'cloud');
  async function change(job){
    const copy=deletedCopy(store,job.slot);
    const plan=await planEdit(snapshot(store),{...job,copy},make);
    assert.equal(sync.changeTown(plan),true);
    assert.ok(await sync.flush());
    assert.deepEqual(cloud.data,snapshot(store));
    assert.equal(Object.keys(cloud.data).some(k=>k.includes('deleted')),false);
  }
  return {store,sync,change};
}

test('Delete & recover is scoped to one town, preserves later progress, and stays off the wire',async()=>{
  const {change,store}=session();
  store.setItem('bellwater.belfry.2','legacy');
  store.setItem('bellwater.belfry.3.second','other');
  store.setItem('bellwater.undo.1',JSON.stringify({data:pair}));
  await change({slot:1,type:'delete'});
  assert.equal(store.getItem('bellwater.belfry.2'),null);
  assert.equal(store.getItem('bellwater.belfry.3.second'),'other');
  assert.equal(store.getItem(a.key),null);
  const raw=deletedCopy(store,1);
  assert.deepEqual((await readDeleted(raw,1)).data,first);
  await assert.rejects(readDeleted(raw,2));
  await change({slot:2,type:'rename',name:'Sunset'});
  assert.equal(deletedCopy(store,1),raw);
  const other=store.getItem(b.key);
  await change({slot:1,type:'recover'});
  assert.equal(store.getItem(b.key),other);
  assert.equal(store.getItem(a.key),first[a.key]);
  assert.equal(store.getItem(a.battles[0]),journey);
  assert.equal(deletedCopy(store,1),null);
  assert.deepEqual(previousCopy(store).data,pair);
});

test('Each slot keeps an independent backup, including on a restart or replacing a new game',async()=>{
  const {change,store}=session();
  await change({type:'delete',slot:2});
  const second=deletedCopy(store,2);
  await change({type:'restart',slot:1,name:'Morning'});
  assert.equal(deletedCopy(store,2),second);
  const replacement=store.getItem(a.key);
  await change({type:'recover',slot:1});
  assert.equal(store.getItem(a.key),pair[a.key]);
  assert.equal((await readDeleted(deletedCopy(store,1),1)).data[a.key],replacement);
  await change({type:'new',slot:2,name:'Rain'});
  assert.equal(deletedCopy(store,2),second);
  await change({type:'recover',slot:2});
  assert.equal(store.getItem(b.key),pair[b.key]);
  assert.equal((await readDeleted(deletedCopy(store,2),2)).town.name,'Rain');
  clearProgress(store);
  for(const slot of [1,2])assert.equal(deletedCopy(store,slot),null);
  assert.deepEqual(snapshot(store),{});
  assert.equal(store.getItem('unrelated'),'untouched');
});

test('Invalid backups and stale plans cannot be applied',async()=>{
  const {store,sync}=session();
  const plan=await planEdit(pair,{type:'delete',slot:1},make);
  const damaged=plan.backup.replace('Dawn','Noon');
  await assert.rejects(planEdit(pair,{type:'recover',slot:1,copy:damaged},make));
  await assert.rejects(planEdit({...pair,[a.battles[0]]:'{}'},{type:'delete',slot:1},make));
  store.setItem(b.key,town('After midnight',8));
  assert.equal(sync.changeTown(plan),false);
  store.setItem(b.key,pair[b.key]);
  sync.changed();
  assert.equal(sync.changeTown(plan),false);
  sync.stop();
  assert.equal(deletedCopy(store,1),null);
  assert.deepEqual(snapshot(store),pair);
});

test('Failures before and during a deletion leave the original records and earlier backup intact',async()=>{
  const plan=await planEdit(pair,{type:'delete',slot:1},make);
  for(const failAt of ['bellwater.applying.1','bellwater.deleted.1',profile,meta]){
    const {store,sync}=session();
    store.setItem('bellwater.deleted.1','earlier');
    const set=store.setItem;
    let failed=false;
    store.setItem=(key,value)=>{
      if(!failed&&key===failAt){failed=true;throw Error('Quota')}
      set(key,value);
    };
    assert.throws(()=>sync.changeTown(plan),/Quota/);
    assert.deepEqual(snapshot(store),pair);
    assert.equal(deletedCopy(store,1),'earlier');
    assert.equal(store.getItem('bellwater.applying.1'),null);
    assert.equal(sync.meta.dirty,false);
  }
});

test('Closing midway through slot replacement rolls back before sync on reopening',()=>{
  const {store,sync}=session();
  const journal={slot:1,meta:sync.meta,data:pair,deleted:'prior',legacy:{'bellwater.belfry.2':'legacy'}};
  store.setItem('bellwater.applying.1',JSON.stringify(journal));
  store.setItem('bellwater.deleted.1','temporary');
  store.removeItem(a.key);store.removeItem(a.battles[0]);
  store.setItem(profile,'2');store.setItem(meta,'invalid');
  const reopened=checkpoints(store);
  assert.deepEqual(snapshot(store),pair);
  assert.equal(deletedCopy(store,1),'prior');
  assert.equal(store.getItem('bellwater.belfry.2'),'legacy');
  assert.deepEqual(reopened.meta,sync.meta);
});
