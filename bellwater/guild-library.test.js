import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {currentAge,episodeAge,activityAge,replayGroups,crossingStatus} from './guild-library.js';
import {prepareBoard,packBoard,readBoard,leave,step,work,lastField} from './board.js';
import {actions} from './wisp.js';
const now=Date.UTC(2026,4,12,8);

test('The archive shows signed work at its original age, keeps paused replays and skips unsigned trips',()=>{
  const s=fresh(now,2);
  assert.equal(currentAge(s),1);
  assert.deepEqual(replayGroups(s,{}),[]);
  s.orin=true;s.age.results.jobMara={summary:'First choice.'};
  s.age.files.jobMara={};s.age.files.jobOrin={};
  assert.equal(crossingStatus(s).done,2);
  s.car='people';
  assert.equal(currentAge(s),2);
  s.age.results.exchange={};s.age.results.jobMara.watchStar=true;
  assert.equal(currentAge(s),3);
  const saved=structuredClone(s),g=replayGroups(s,{}).find(g=>g.name==='Guild crossings');
  assert.equal(g.age,1);
  assert.equal(g.entries.length,1);
  assert.equal(g.entries[0].paused,true);
  assert.match(g.entries[0].reward,/★ Night watch/);
  assert.equal(episodeAge('convoy'),2);
  assert.equal(activityAge('episode-cPosts'),3);
  assert.equal(activityAge('ask-survey'),0);
  assert.deepEqual(s,saved);
});

test('Every Wisp job can be saved between orders and paid once, with separate records across three ages',()=>{
  for(const kind of Object.keys(work))for(const age of [1,2,3]){
    const s=fresh(now,3);
    if(age>=2)s.car='people';
    if(age===3)s.age.results.exchange={};
    prepareBoard(s,now);
    assert.ok(leave(s,kind,'mara',false,now));
    assert.equal(s.board.run.kit.combat,age);
    let clicks=0,choice,receipt;
    while(s.board.run){
      const run=s.board.run;
      s.board=readBoard(JSON.parse(JSON.stringify(packBoard(s.board))));
      assert.deepEqual(s.board.run,run);
      const opts=actions(run).filter(a=>!a.disabled);
      choice=opts.find(a=>run.phase==='travel'&&run.nodes[a.node].type==='cargo')?.id||
        opts.find(a=>a.primary)?.id||opts[0].id;
      receipt=step(s,choice,now);
      assert.ok(receipt&&++clicks<=21);
    }
    assert.ok(receipt.load);
    assert.equal(step(s,choice,now),false);
    s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
    assert.equal(s.board.firstRun[age].kind,kind);
    assert.deepEqual(Object.keys(s.board.best),[age+'-'+kind]);
    assert.deepEqual(lastField(s).insights,receipt.insights);
  }
});
