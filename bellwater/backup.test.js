import test from 'node:test';
import assert from 'node:assert/strict';
import {archive,archiveLimit,readArchive,summary} from './backup.js';
import {checkpoints,snapshot,decide,previousCopy,clearProgress} from './checkpoint.js';
import {fresh} from './campaign.js';
import {openEpisode} from './chapters.js';
import {prepareBoard,packBoard,leave} from './board.js';

const key='bellwater.age1.1',second=key+'.second',metaKey='bellwater.checkpoint.1';
const empty={revision:0,data:null,savedAt:0,stamp:''};
const memory=()=>{
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
};
const town=seed=>JSON.stringify(fresh(150,seed));
const device=store=>checkpoints(store,()=>{},()=>{});
const bad=async data=>assert.rejects(readArchive(await archive(data)));

test('An archive keeps both towns, chapter and Wisp inputs, both battle types and no login or unrelated records',async()=>{
  const s=fresh(150,3);
  prepareBoard(s,150);
  openEpisode(s,'mill');
  assert.ok(leave(s,'timber','mara',false,150));
  s.board=packBoard(s.board);
  const fight={gear:'shield',seed:12,orders:[[0,'arc']],time:3,mode:'fight'};
  const start={...fight,gear:'rune',book:{notes:[]},trip:[],known:false};
  const data={
    'bellwater.profile':'2',[key]:JSON.stringify(s),[second]:town(6),
    'bellwater.powerhouse.1':JSON.stringify(fight),
    'bellwater.powerhouse.story.1.second':JSON.stringify(fight),
    'bellwater.belfry.4.second':JSON.stringify(start)
  };
  const raw=await archive({...data,'bellwater.tab':'token',[metaKey]:'metadata',unrelated:'unrelated'},123);
  const file=await readArchive(raw);
  assert.equal(file.createdAt,123);
  assert.deepEqual(file.data,data);
  assert.match(summary(data),/Town 2 ★.*2 paused fights/);
  assert.match(summary(data),/Wisp on trail/);
});

test('Restore fails closed on damaged files, unsupported versions, unsafe data or invalid command histories',async()=>{
  const text=await archive({[key]:town(1)});
  await assert.rejects(readArchive(text.replace('"version":1','"version":2')));
  await assert.rejects(readArchive(text.replace('seed\\":1','seed\\":0')));
  await assert.rejects(readArchive('x'.repeat(archiveLimit+1)));
  await assert.rejects(readArchive('[]'));
  await bad({[key]:'{}'});
  await bad({[key]:town(1),'bellwater.profile':'3'});
  await bad({[key]:town(1),'bellwater.belfry.4':'{"mode":"journey","trip":["bogus"]}'});
  await bad({[key]:town(1),'bellwater.powerhouse.1':'{"mode":"fight","gear":"shield","time":99999999}'});
  const s=fresh(150,2);
  await bad({[key]:JSON.stringify({...s,extra:'<img>'})});
  await bad({[key]:JSON.stringify({...s,['__proto__']:{}})});
  await bad({[key]:JSON.stringify({...s,board:{run:{version:1,orders:['illegal']}}})});
  openEpisode(s,'mill');
  s.age.files.mill.orders.push('invalid');
  await bad({[key]:JSON.stringify(s)});
});

test('Undo protects both towns, removes absent battles and stays off the wire until sign-out',async()=>{
  const store=memory(),old={[key]:town(1),[second]:town(2),'bellwater.belfry.4.second':'{}'};
  const copy={[key]:town(4)};
  const cloud={...empty,revision:4,data:old};
  const sync=device(store);
  sync.start(cloud,'cloud');
  assert.ok(sync.restore(copy));
  assert.deepEqual(snapshot(store),copy);
  assert.deepEqual(previousCopy(store).data,old);
  const after=device(store);
  assert.equal(decide(snapshot(store),after.meta,cloud),'device');
  assert.equal(decide(snapshot(store),after.meta,{...cloud,revision:5}),'conflict');
  after.start({...cloud,data:copy,revision:5},'cloud');
  assert.ok(after.restore(previousCopy(store).data));
  assert.deepEqual(snapshot(store),old);
  assert.deepEqual(previousCopy(store).data,copy);
  clearProgress(store);
  assert.equal(previousCopy(store),null);
});

test('An interruption between slot writes is recovered before choosing a device or cloud save',()=>{
  const store=memory(),old={[key]:town(1),[second]:town(2)};
  const meta={dirty:false,revision:12,savedAt:400,flight:''};
  store.setItem('bellwater.undo.1',JSON.stringify({data:old,meta}));
  store.setItem('bellwater.applying.1','1');
  store.setItem(key,town(6));
  store.setItem(metaKey,'not valid JSON');
  const after=device(store);
  assert.deepEqual(snapshot(store),old);
  assert.deepEqual(after.meta,meta);
  assert.equal(store.getItem('bellwater.applying.1'),null);
  store.setItem(metaKey,'not valid JSON');
  assert.equal(decide(old,device(store).meta,{...empty,data:{[key]:town(7)}}),'conflict');
});

test('No replacement with unsynced orders, and storage failures roll back both slots and earlier undo',()=>{
  const store=memory(),old={[key]:town(1),[second]:town(2)};
  const sync=device(store);
  sync.start({...empty,data:old},'cloud');
  store.setItem('bellwater.undo.1','{"createdAt":8}');
  const set=store.setItem;
  let fail=true;
  store.setItem=(k,v)=>{
    if(k===second&&fail){fail=false;throw Error('Out of space')}
    set(k,v);
  };
  assert.throws(()=>sync.restore({[key]:town(3),[second]:town(4)}));
  assert.deepEqual(snapshot(store),old);
  assert.equal(previousCopy(store).createdAt,8);
  sync.changed();
  assert.equal(sync.restore({[key]:town(5)}),false);
  assert.deepEqual(snapshot(store),old);
  sync.stop();
});

test('Two devices cannot silently replace a newer checkpoint after one restores an archive',async()=>{
  let cloud={...empty,data:{[key]:town(2)},revision:1};
  async function send(body){
    if(body.revision!==cloud.revision)throw Object.assign(Error(),{status:409});
    cloud={...body,savedAt:1500,revision:cloud.revision+1};
    return cloud;
  }
  const a=memory(),b=memory();
  const A=checkpoints(a,send,()=>{}),B=checkpoints(b,send,()=>{});
  A.start(cloud,'cloud');B.start(cloud,'cloud');
  assert.ok(A.restore({[key]:town(3)}));
  const reopened=checkpoints(a,send,()=>{});
  reopened.start(cloud,decide(snapshot(a),reopened.meta,cloud));
  assert.ok(await reopened.flush());
  b.setItem(key,town(4));B.changed();
  assert.equal(await B.flush(),false);
  assert.equal(decide(snapshot(b),B.meta,cloud),'conflict');
  assert.equal(b.getItem(key),town(4));
  assert.equal(cloud.data[key],town(3));
  B.start(cloud,'cloud');
  assert.deepEqual(snapshot(a),snapshot(b));
  B.stop();reopened.stop();
});

test('Late pagehide uploads can be recognized without overriding an unrelated device',async()=>{
  for(const ours of [true,false]){
    const store=memory();
    let cloud={...empty,revision:1,data:{[key]:town(5)}},sent;
    const prior=checkpoints(store,async body=>{sent=body;throw Error('Closed tab')},()=>{});
    prior.start(cloud,'cloud');
    store.setItem(key,town(6));prior.changed();
    assert.equal(await prior.flush(true),false);
    prior.stop();
    const attempts=[];
    const send=async body=>{
      attempts.push(body.revision);
      if(body.revision!==cloud.revision)throw Object.assign(Error(),{status:409});
      return cloud={...body,savedAt:1700,revision:3};
    };
    const next=checkpoints(store,send,()=>{},async()=>cloud);
    next.start(cloud,decide(snapshot(store),next.meta,cloud));
    store.setItem(key,town(7));next.changed();
    cloud={...sent,revision:2,savedAt:1600,stamp:ours?sent.stamp:'other'};
    assert.equal(await next.flush(),ours);
    assert.deepEqual(attempts,ours?[1,2]:[1]);
    assert.equal(cloud.data[key],town(ours?7:6));
    next.stop();
  }
});
