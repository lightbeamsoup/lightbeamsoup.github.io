import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,actions,act,summary,validRun,trailInsights} from './wisp.js';
import {packBoard,readBoard} from './board.js';
const run=(seed,combat=1,kit={})=>createRun(seed,'timber',{age:Math.min(combat,2),combat,duty:combat,...kit});
const play=(s,...ids)=>ids.forEach(id=>assert.ok(act(s,id),id));
const move=(s,id)=>actions(s).find(a=>a.id===id);

test('Bite can be parried at zero stamina. Slam cannot. Arc can still dispatch a worn sentry in one blow',()=>{
  const bite=run(17),heavy=run(4),worn=run(0,1,{specialty:'arc'});
  bite.stamina=heavy.stamina=0;
  assert.match(move(bite,'go1').detail,/Bite.*up to 1 log/);
  play(bite,'go1','block','hit');
  assert.equal(bite.load,1);
  assert.match(move(heavy,'go3').detail,/Slam.*No win here/);
  play(heavy,'go3');
  assert.match(move(heavy,'block').detail,/forced retreat/);
  play(heavy,'block');
  assert.equal(heavy.phase,'travel');
  assert.equal(heavy.load,0);
  assert.match(move(worn,'go1').label,/Worn sentry/);
  play(worn,'go1','hit');
  assert.deepEqual([worn.stamina,worn.load],[2,2]);
});

test('A failed stand loses only this bend, preserves the clue and cargo and records a retreat',()=>{
  const s=run(13,2,{duty:undefined});
  play(s,'go1','haul','go5','barter','go9');
  assert.deepEqual([s.stamina,s.load,s.find],[1,1,true]);
  assert.match(move(s,'hit').label,/Retreat/);
  play(s,'hit');
  assert.match(summary(s).body,/Forced retreat/);
  assert.deepEqual([s.stamina,s.load,s.find],[0,1,true]);
  assert.ok(validRun(s));
  assert.match(trailInsights(s).join(' '),/forced retreat/);
});

const hoist=['go2','rest','go4','duty-low','duty-lift1','go6','pass','go9'];
const elites=[
  [1,0,'slam',['go2','rest','go5','take','go8','take','go12'],['hit','hit','hit']],
  [1,6,'bite',['go2','rest','go5','take','go8','pass','go12'],['hit','hit']],
  [2,0,'brace',hoist,['block','hit','hit']],
  [2,2,'slam',hoist,['hit','hit','hit']],
  [3,0,'brace',['go2','rest','go4','duty-iron','go6'],['block','hit','hit']],
  [3,1,'surge',['go2','take','go4','duty-iron','go5'],['block','block','hit']]
];
test('Every elite opener across all three ages is winnable at four stamina without gear, weather or training',()=>{
  for(const [age,seed,opener,path,win] of elites){
    const s=run(seed,age,{lunch:true,bonus:true});
    play(s,...path);
    assert.equal(s.intent,opener);
    assert.equal(s.stamina,4);
    assert.match(summary(s).title,/Elite sentry/);
    assert.match(summary(s).body,/Win for .*\+ clue/);
    const before=s.load;
    play(s,win[0]);
    const b=packBoard({run:{...s,hero:'mara',follow:false}});
    const resumed=readBoard(JSON.parse(JSON.stringify(b))).run;
    assert.equal(resumed.turns,2);
    play(resumed,...win.slice(1));
    assert.ok(resumed.find&&resumed.load>before&&resumed.load<=3);
    assert.match(trailInsights(resumed).join(' '),/defeated the elite sentry/);
    assert.ok(validRun(resumed));
  }
});

test('Overcommitting against Counter can run out of turns. A feint, the hook and insulation each change the result',()=>{
  const [age,seed,,path]=elites[4];
  const exposed=run(seed,age,{bonus:true,lunch:true,standard:'ward'}),hook=run(seed,age,{tool:'grip'});
  play(exposed,...path,'hit','hit');
  assert.equal(exposed.turns,1);
  assert.match(move(exposed,'hit').detail,/out of turns/);
  play(exposed,'hit');
  assert.match(summary(exposed).body,/seals the gate/);
  assert.equal(exposed.load,0);
  play(hook,...path,'block','hit','hit');
  assert.deepEqual([hook.load,hook.find],[2,true]);
  const insulated=run(1,3,{specialty:'insulate'});
  play(insulated,...elites[5][3]);
  assert.match(move(insulated,'block').detail,/Free.*insulation/);
  const before=insulated.stamina;
  play(insulated,'block');
  assert.equal(move(insulated,'block').label,'Feint');
  play(insulated,'block','hit');
  assert.equal(insulated.stamina,before);
});

test('Unmarked saves and receipts still use the previous zero-cost parry on the old route',()=>{
  const log={version:1,seed:3,kind:'timber',kit:{age:2},hero:'mara',follow:false,orders:['go3','block']};
  const old=readBoard({run:log}).run;
  assert.equal(old.kit.combat,undefined);
  assert.equal(old.turns,undefined);
  assert.equal(old.stamina,2);
  play(old,'block','hit');
  assert.deepEqual([old.stamina,old.load],[2,1]);
  assert.match(trailInsights(old).join(' '),/parried Slam for free/);
  assert.ok(validRun(old));
});

test('An elite clue on a personally led follow-up survives a reload and counts only toward the trail record',()=>{
  const [age,seed,,path,win]=elites[5];
  const s={...run(seed,age,{bonus:true,lunch:true}),follow:true};
  play(s,...path);
  assert.match(summary(s).body,/record only/);
  play(s,...win);
  assert.ok(validRun(s));
  assert.match(trailInsights(s).join(' '),/defeated the elite sentry.*record clue/);
});
