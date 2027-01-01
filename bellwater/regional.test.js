import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard} from './board.js';
import {branchIds,branches,branchProgress,connectionIds,nextTrip,freeRun,connectionReady,requires,tripInfo} from './connection.js';
import {ridge,ramble,trailTools,crossingHint} from './ridge-runs.js';
import {archive,readArchive} from './backup.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {baseline,readStats,playClock,collectTime,takeStock} from './playtime.js?v=55';
import {setCouncilOrder} from './council.js';

function home(n=21){
  const s=Object.assign(fresh(Date.now(),7),{car:'people',wheel:'oak',orin:true,flour:0,timber:0,ore:0});
  s.age.results={lineBell:{choice:'scouts'},exchange:{notes:[],local:[]}};
  for(const k of connectionIds.slice(0,n))s.age.results[k]={};
  prepareBoard(s);
  return s;
}
test('Side routes join at named milestones. Old High Station towns retain every first report and unlock all routes',()=>{
  assert.equal(new Set([...branchIds,...connectionIds,freeRun]).size,54);
  assert.deepEqual(branches.map(b=>b.ids.length),[12,8,6,6]);
  const s=home(0);
  assert.equal(branchProgress(s).ready.length,0);
  assert.ok(!connectionReady(s,freeRun));
  for(const main of connectionIds){
    s.age.results[main]={};
    const next=nextTrip(s);
    let ready;
    while((ready=branchProgress(s).ready).length){
      for(const id of ready){
        assert.equal(requires(s,id),null);
        assert.ok(s.age.results[tripInfo(id).after]);
        assert.ok(openEpisode(s,id),id);
        delete s.age.files[id];s.age.active=null;
        s.age.results[id]={};
        assert.equal(nextTrip(s),next);
      }
    }
  }
  assert.deepEqual(branchProgress(s),{ready:[],done:32,total:32});
  assert.equal(branchProgress(home()).ready.length,4);
  assert.ok(connectionReady(s,freeRun));
});

function walk(ep,ctx,stock='timber'){
  const t=ep.initial(ctx),commands=[];
  function send(cmd){commands.push(cmd);ep.act(t,cmd,ctx)}
  if(t.mode==='pack')send(stock);
  while(!t.done&&commands.length<60){
    if(t.mode==='pass'){send('cross');continue}
    const route=crossingHint(t,true);
    assert.ok(route,'No parcel route on '+ctx.town.seed+' in '+ep.id+' leg '+t.leg);
    for(const cmd of route){
      const view=ep.view(t,ctx);
      assert.ok(view.actions.some(a=>a.id===cmd&&!a.disabled));
      if(cmd.startsWith('lane'))assert.ok(view.spots.some(s=>s.id===cmd));
      send(cmd);
      assert.ok(t.energy>=0&&t.rope>=0&&t.light>=0);
    }
  }
  assert.ok(t.done);
  return commands;
}
test('A complete route exists on all 6 runs plus all 3 free loads across 256 town seeds, with no equipment',()=>{
  for(let i=0;i<256;i++){
    const ctx={town:{seed:Math.imul(i,181991)>>>0},facts:{},serial:i};
    for(const ep of ridge)walk(ep,ctx);
    for(const k of ['timber','flour','ore'])walk(ramble,ctx,k);
  }
});
test('Both service rewards and field tools apply to each leg once. Lamp and service overlap',()=>{
  for(const tool of [null,...Object.keys(trailTools)]){
    const ctx={town:{seed:8,board:{tool}},facts:{brassService:'river',dedication:'passage'}};
    const t=ridge[1].initial(ctx);
    assert.equal(t.light,2);
    assert.equal(t.energy,4+Number(tool==='shield'||tool==='cell'));
    assert.equal(t.rope,1+Number(tool==='line'));
    walk(ridge[1],ctx);
    ctx.facts.dedication='freight';
    assert.equal(ridge[2].initial(ctx).rope,2+Number(tool==='line'));
  }
});
test('Pause, backup, Undo, finish, practice and free trails preserve policy limits and stock',async()=>{
  const s=home(),r=s.age.results;
  r.cCouncilCargo={};
  assert.ok(setCouncilOrder(s,'post'));
  const done=()=>{
    let cur=openEpisode(s,'cRidge1');
    const seq=walk(ridge[0],cur.ctx);
    assert.ok(play(s,cur,seq[0]));
    const next=undoTrip(s,cur);
    assert.equal(next.state.x,0);
    for(const a of seq)assert.ok(play(s,next,a));
  };
  done();
  const first=structuredClone(r.cRidge1);
  assert.equal(s.age.shipping.left,2);
  done();
  assert.deepEqual(r.cRidge1,first);
  assert.equal(s.age.shipping.left,2);
  const maps=new Set();
  for(let n=0;n<3;n++){
    let cur=openEpisode(s,freeRun);
    assert.equal(cur.ctx.serial,n);
    assert.ok(!cur.ctx.practice);
    const seq=walk(ramble,cur.ctx,'ore');
    assert.ok(play(s,cur,seq.shift()));
    const map=JSON.stringify(cur.state.map);
    maps.add(map);
    const key='bellwater.age1.1';
    await readArchive(await archive({[key]:JSON.stringify(s)}));
    cur=openEpisode(s,freeRun);
    assert.equal(JSON.stringify(cur.state.map),map);
    for(const a of seq)assert.ok(play(s,cur,a));
    assert.equal(s.ore,1);
    assert.equal(s.age.shipping.left,2);
    assert.equal(s.age.rambles,n+1);
    assert.equal(s.stats.ridge.trails,n+1);
    assert.equal(r[freeRun].ridgeStock,'ore');
    assert.equal(branchProgress(s).done,2);
  }
  assert.equal(maps.size,3);
});
test('First outing counters omit repeats, pauses, free Wisp runs and time after the report',()=>{
  const s=home(),clock=playClock();
  clock.engage(0);
  const tick=n=>{clock.engage(n);collectTime(s,clock);takeStock(s)};
  s.age.active='cBrassDoor';baseline(s);
  tick(2000);
  s.age.results.cBrassDoor={};s.age.active=null;tick(4000);
  s.age.active='cBrassDoor';tick(5000);
  s.age.active=freeRun;tick(6000);
  s.age.active='cHearthKey';tick(7000);tick(8000);
  s.stats.paused=true;tick(9000);s.stats.paused=false;
  tick(120000);
  assert.deepEqual(readStats(s.stats).firstTrips,{brass:4000,hearth:1000});
  assert.equal(s.stats.ridge.ms,8000);
  assert.equal(s.stats.ridge.jobs,1);
});
