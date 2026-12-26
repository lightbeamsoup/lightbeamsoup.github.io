import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkpoints,decide,snapshot,clearProgress} from './checkpoint.js';

function memory(){
  const map=new Map();
  return {
    getItem:k=>map.has(k)?map.get(k):null,
    setItem:(k,v)=>map.set(k,v),
    removeItem:k=>map.delete(k)
  };
}
const key='bellwater.age1.1';
const other=key+'.second';
const empty={revision:0,data:null,savedAt:0,stamp:''};
const tick=()=>new Promise(resolve=>queueMicrotask(resolve));

test('A burst of combat saves makes one checkpoint, then no requests while idle',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const store=memory(),writes=[];
  const sync=checkpoints(store,async payload=>{
    writes.push(payload);
    return {revision:writes.length,savedAt:1000};
  },()=>{});
  sync.start(empty,'cloud');
  store.setItem('other.app','other');
  store.setItem('bellwater.profile','1');
  store.setItem(other,'{"saved":2}');
  for(let i=0;i<=300;i++){
    store.setItem(key,JSON.stringify({order:i}));
    sync.changed();
  }
  t.mock.timers.tick(44999);
  assert.equal(writes.length,0);
  t.mock.timers.tick(1);
  await tick();
  assert.equal(writes.length,1);
  assert.deepEqual(writes[0].data,{[key]:'{"order":300}',[other]:'{"saved":2}','bellwater.profile':'1'});
  t.mock.timers.tick(6*3600000);
  await sync.flush();
  assert.equal(writes.length,1);
  clearProgress(store);
  assert.deepEqual(snapshot(store),{});
  assert.equal(store.getItem('other.app'),'other');
});

test('Newer local moves survive an earlier acknowledgement or a reload before it arrives',async()=>{
  const store=memory();
  let complete,payload;
  const sync=checkpoints(store,body=>new Promise(done=>{complete=done;payload=body}),()=>{});
  sync.start(empty,'cloud');
  store.setItem(key,'{"step":1}');sync.changed();
  const saving=sync.flush();
  store.setItem(key,'{"step":2}');sync.changed();
  const after={...payload,revision:1};
  const fromDisk=checkpoints(store,null,null);
  assert.equal(decide(snapshot(store),fromDisk.meta,after),'device');
  assert.equal(decide(snapshot(store),fromDisk.meta,{...after,stamp:'different'}),'conflict');
  complete(after);
  assert.equal(await saving,false);
  assert.equal(sync.meta.dirty,true);
  assert.equal(sync.meta.revision,1);
  assert.equal(store.getItem(key),'{"step":2}');
  sync.stop();
});

test('Conflict and offline responses keep local orders. A clean device can restore both slots',async()=>{
  const store=memory(),states=[];
  const cloud={revision:7,savedAt:1500,stamp:'prior',data:{[key]:'{}',[other]:'{}'}};
  store.setItem('bellwater.belfry.4','{}');
  const sync=checkpoints(store,async()=>{throw Object.assign(Error(),{status:409})},(...args)=>states.push(args));
  assert.equal(decide(snapshot(store),null,cloud),'conflict');
  sync.start(cloud,'cloud');
  assert.deepEqual(snapshot(store),cloud.data);
  store.setItem(other,'{"step":3}');sync.changed();
  assert.equal(await sync.flush(),false);
  assert.equal(states.at(-1)[1],409);
  assert.equal(sync.meta.dirty,true);
  assert.equal(sync.meta.revision,7);
  assert.equal(decide(snapshot(store),sync.meta,{...cloud,revision:8}),'conflict');
  const retry=checkpoints(store,async()=>{throw Error()},()=>{});
  assert.equal(await retry.flush(),false);
  assert.equal(retry.meta.dirty,true);
  assert.equal(store.getItem(other),'{"step":3}');
  sync.stop();retry.stop();
});
