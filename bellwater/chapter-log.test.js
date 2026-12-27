import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,slotKey} from './campaign.js';
import {notes} from './expedition.js';
import {readBoard} from './board.js';
import {belfryProgress,standaloneProgress,episodeStatus,riverChapters} from './chapter-log.js';

test('All six atlas entries and a practice win cannot award a chapter. Both campaign endings do.',()=>{
  const data={mode:'report',book:{notes:Object.keys(notes)},outcome:'keeper'};
  for(const outcome of ['keeper','lamp']){
    const s=fresh();
    s.board=readBoard();
    const practice=belfryProgress(s,data);
    assert.equal(practice.notes,6);
    assert.equal(practice.status,'Practice');
    assert.equal(practice.done,false);
    assert.match(practice.detail,/6\/6 complete/);
    assert.equal(move(s,outcome),false);
    assert.ok(move(s,'oak'));
    assert.ok(move(s,'loaves'));
    const waiting=belfryProgress(s,data);
    assert.equal(waiting.paused,false);
    assert.equal(waiting.done,false);
    assert.equal(riverChapters(s)[0],false);
    assert.equal(belfryProgress(s,{mode:'choice',book:data.book}).status,'Resume');
    assert.ok(move(s,outcome));
    assert.equal(riverChapters(s)[0],true);
    const done=belfryProgress(s,null);
    assert.equal(done.notes,0);
    assert.equal(done.done,true);
    assert.match(done.status,/Complete · Replay/);
    const repeat=belfryProgress(s,{mode:'journey',book:data.book,trip:['lead']});
    assert.equal(repeat.done,true);
    assert.match(repeat.status,/Resume replay/);
    assert.match(repeat.detail,outcome==='keeper'?/Pipkin came home/:/beacon is lit/);
  }
});

test('A completed river story remains complete with old town milestones and separately saved replays',()=>{
  const s=fresh();
  Object.assign(s,{ending:'lamp',taught:true,second:true,tunnel:true,car:'people'});
  assert.deepEqual(riverChapters(s),[true,true,true,true,true]);
  assert.equal(episodeStatus(s,'trial',false,false),'Locked');
  assert.equal(episodeStatus(s,'seam',true,true),'Up next');
  assert.equal(episodeStatus(s,'jobPip',true,false),'New · Optional');
  s.age.files.seam={orders:[]};
  assert.equal(episodeStatus(s,'seam',true,true),'Resume');
  s.age.results.seam={summary:'First report'};
  assert.match(episodeStatus(s,'seam',true,false),/Resume replay/);
});

test('Town progress uses the correct defense save and reads expedition checkpoints without advancing them',t=>{
  const store=new Map(),prior=globalThis.localStorage;
  globalThis.localStorage={getItem:key=>store.get(key)};
  t.after(()=>{if(prior)globalThis.localStorage=prior;else delete globalThis.localStorage});
  const s=fresh();
  store.set(slotKey('bellwater.belfry.4'),'{');
  store.set(slotKey('bellwater.powerhouse.1'),JSON.stringify({mode:'fight'}));
  assert.equal(standaloneProgress(s).belfry.notes,0);
  assert.equal(standaloneProgress(s).generator.status,'Resume practice');
  s.tunnel=true;
  assert.equal(standaloneProgress(s).generator.status,'Up next');
  store.set(slotKey('bellwater.powerhouse.story.1'),JSON.stringify({mode:'fight'}));
  assert.equal(standaloneProgress(s).generator.status,'Resume');
  s.power=true;
  assert.match(standaloneProgress(s).generator.status,/Resume replay/);
});
