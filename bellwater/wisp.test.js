import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,actions,act,summary,validRun,trailInsights} from './wisp.js';

const kinds=['timber','flour','ore','rescue','survey','repair'];
const tools=[null,'line','lamp','shield'];
const roles=[null,'arc','guard','hook','insulate','start','track','dispatch','mend'];
const standards=['field','rigging','ward'];
const roundTrip=x=>JSON.parse(JSON.stringify(x));
const play=(s,...ids)=>ids.forEach(id=>assert.equal(act(s,id),true,id));
const has=(s,id)=>actions(s).some(a=>a.id===id&&!a.disabled);
const action=(s,id)=>actions(s).find(a=>a.id===id);
const testKit=(seed,kit={})=>createRun(seed,'timber',{age:2,...kit});

test('Short trails across both ages have a bounded save, valid actions and no dead ends',()=>{
  const seen=new Set(),outcomes=new Set();
  for(const age of [1,2])for(const kind of kinds)for(let seed=0;seed<96;seed++){
    const kit={age,tool:tools[seed%4],specialty:roles[seed%9],standard:standards[(seed>>2)%3],bonus:seed%5===0};
    const s=createRun(seed,kind,kit);
    let pick=seed;
    while(!s.done){
      seen.add(s.phase);
      const choices=actions(s),enabled=choices.filter(a=>!a.disabled);
      assert.ok(enabled.length&&choices.length<=4);
      assert.equal(new Set(choices.map(a=>a.id)).size,choices.length);
      assert.ok(choices.every(a=>a.label&&a.detail));
      assert.ok(Object.values(summary(s)).every(t=>t&&!t.includes('undefined')));
      if(s.phase==='travel')assert.deepEqual(choices.map(a=>a.node),s.nodes[s.pos].next);
      if(seed%12===0){
        const saved=roundTrip(s);
        assert.ok(validRun(saved));
        assert.equal(act(s,'go0'),false);
        for(const a of choices)if(a.disabled)assert.equal(act(s,a.id),false);
        assert.deepEqual(s,saved);
      }
      pick=(Math.imul(pick,1664525)+1013904223)>>>0;
      play(s,enabled[(pick>>>8)%enabled.length].id);
      assert.ok(s.stamina>=0&&s.stamina<=4&&s.load>=0&&s.load<=3);
      assert.ok(s.orders.length<=21);
    }
    assert.equal(s.pos,13);
    assert.equal(s.trail.length,6);
    assert.equal(s.yield,Math.max(1,s.load));
    assert.ok(validRun(roundTrip(s)));
    assert.ok(JSON.stringify(s).length<2048);
    assert.deepEqual(actions(s),[]);
    assert.equal(act(s,'go13'),false);
    outcomes.add(s.yield);
  }
  assert.deepEqual([...seen].sort(),['camp','cargo','relic','threat','travel']);
  assert.deepEqual([...outcomes].sort(),[1,2,3]);
});

test('Every tested map has a route to a discovery without fighting, gambling or carrying tools',()=>{
  function plan(s,i=0,found=false){
    const n=s.nodes[i];
    if(n.type==='threat')return null;
    if(n.type==='home')return found?[i]:null;
    for(const j of n.next){
      assert.equal(s.nodes[j].col,n.col+1);
      assert.ok(Math.abs(n.row-s.nodes[j].row)<=1);
      const rest=plan(s,j,found||n.type==='relic');
      if(rest)return [i,...rest];
    }
    return null;
  }
  for(const age of [1,2])for(const kind of kinds)for(let seed=0;seed<64;seed++){
    const s=createRun(seed,kind,{age,standard:'ward'});
    assert.equal(s.nodes.length,14);
    assert.equal(s.nodes.filter(n=>n.type==='relic').length,1);
    assert.ok(s.nodes.some(n=>n.col===4&&n.type==='threat'));
    assert.ok(s.nodes.every(n=>n.x>20&&n.x<364&&n.y>20&&n.y<160));
    const route=plan(s);
    assert.ok(route);
    for(const i of route.slice(1)){
      play(s,'go'+i);
      if(s.phase==='camp')play(s,'rest');
      if(s.phase==='cargo')play(s,'take');
      if(s.phase==='relic')play(s,'open');
    }
    assert.ok(s.done&&s.find&&s.yield>=1);
  }
});

test('Two missed risks can still lead to a sentry discovery and a log on the way home',()=>{
  const s=testKit(59);
  play(s,'go2','risk','go5','try');
  assert.equal(s.load,0);
  assert.equal(s.find,false);
  const resume=roundTrip(s);
  play(s,'go9','block');
  assert.equal(s.intent,'wind');
  assert.equal(s.foe,3);
  play(s,'core','go11','pass','go13');
  play(resume,'go9','block','core','go11','pass','go13');
  assert.deepEqual(resume,s);
  assert.deepEqual([s.done,s.find,s.load,s.yield],[true,true,0,1]);
  assert.match(summary(s).quote,/1 log.*Discovery/);
});

test('Strike quickly for two, parry to save stamina, or recover a core instead of cargo',()=>{
  const s=testKit(3);
  play(s,'go3');
  assert.equal(s.intent,'slam');
  assert.equal(act(s,'core'),false);
  const duel=roundTrip(s),salvage=roundTrip(s),avoid=roundTrip(s);
  play(s,'hit','hit');
  assert.deepEqual([s.stamina,s.load],[0,2]);
  play(duel,'block','block','hit');
  assert.deepEqual([duel.stamina,duel.load],[1,1]);
  play(salvage,'hit','core');
  assert.deepEqual([salvage.find,salvage.load],[true,0]);
  play(avoid,'pass');
  assert.deepEqual([avoid.stamina,avoid.load,avoid.find],[3,0,false]);
});

test('The outfit and current guild specialty are snapshotted at departure',()=>{
  const kit={age:2,tool:'shield',bonus:true};
  const s=createRun(3,'timber',kit);
  kit.tool='lamp';
  play(s,'go3','hit');
  assert.deepEqual([s.kit.tool,s.stamina,s.shield],['shield',3,false]);
  for(const option of [{specialty:'guard'},{specialty:'insulate'},{standard:'ward'}]){
    const trial=testKit(3,option);
    play(trial,'go3','hit');
    assert.equal(trial.stamina,1);
  }
  const arc=testKit(3,{specialty:'arc'});
  play(arc,'go3','hit');
  assert.equal(arc.foe,1);
  const shield=testKit(3);
  play(shield,'go2','charge','go5','hit');
  assert.equal(shield.stamina,2);
  assert.equal(shield.shield,false);
  const early=createRun(3,'timber');
  play(early,actions(early).find(a=>early.nodes[a.node].type==='camp').id);
  assert.equal(has(early,'charge'),false);
});

test('Hauling, resting and finding a cache use different kit bonuses',()=>{
  for(const [kit,stamina] of [[{},0],[{specialty:'hook'},2],[{tool:'line'},2],[{standard:'rigging'},1],[{specialty:'start'},1]]){
    const s=testKit(8,kit);
    play(s,'go1','haul');
    assert.deepEqual([s.stamina,s.load],[stamina,2]);
  }
  const mend=testKit(8,{specialty:'mend'});
  play(mend,'go1','haul','go4','rest');
  assert.equal(mend.stamina,3);
  const short=testKit(10);
  play(short,'go3','haul','go6');
  assert.equal(act(short,'open'),false);
  play(short,'barter');
  assert.deepEqual([short.load,short.find],[1,true]);
  for(const kit of [{tool:'lamp'},{specialty:'dispatch'},{specialty:'track'}]){
    const s=testKit(10,kit);
    play(s,'go3','haul','go6','open');
    assert.deepEqual([s.stamina,s.load,s.find],[0,2,true]);
  }
  const key=testKit(3);
  play(key,'go2','key','go5','core','go7','salvage');
  assert.deepEqual([key.stamina,key.load,key.find],[2,1,true]);
});

test('Resume replays legal orders and rejects fabricated state without losing board metadata',()=>{
  const s={...testKit(0xffffffff),hero:'mara',follow:true};
  assert.match(summary(s).body,/Extra clues are optional/);
  play(s,'go2');
  assert.ok(validRun(roundTrip(s)));
  for(const change of [{seed:-1},{kind:'toString'},{kit:null},{nodes:[]},{orders:['go13']},
    {orders:['go2',null]}, {orders:Array(80).fill('pass')},{load:3},{yield:3},{find:true},{done:true}]){
    assert.equal(validRun({...s,...change}),false);
  }
  assert.equal(validRun(null),false);
  assert.equal(validRun({}),false);
  assert.throws(()=>createRun(1,'unknown'),RangeError);
});

test('Sentry previews match the exact stamina, load and clue trade before and after parrying',()=>{
  const s=testKit(3);
  assert.match(action(s,'go3').detail,/Slam.*up to 2 logs or core for clue/);
  play(s,'go3');
  assert.match(summary(s).body,/Win for 2 logs.*core.*clue/);
  assert.match(action(s,'hit').detail,/Spend 2 stamina.*core opens/);
  assert.equal(action(s,'block').label,'Dodge');
  assert.match(action(s,'block').detail,/Spend 1 stamina.*Next Bite.*drops to 1 log/);
  assert.match(action(s,'pass').detail,/regain 1 stamina/);
  assert.match(action(s,'core').detail,/2 HP or when exposed/);
  play(s,'block');
  assert.equal(has(s,'core'),false);
  assert.equal(action(s,'block').label,'Parry');
  assert.match(action(s,'block').detail,/Free.*core opens/);
  play(s,'block');
  assert.match(action(s,'hit').detail,/Free.*Win.*\+1 log/);
  assert.match(action(s,'core').detail,/Clue.*Free.*no cargo/);
  assert.match(actions(s,'Site search +10').find(o=>o.id==='core').detail,/Site search \+10.*no cargo/);
  const clue=roundTrip(s);
  play(s,'hit');
  play(clue,'core');
  assert.deepEqual([s.load,s.stamina,s.find],[1,1,false]);
  assert.deepEqual([clue.load,clue.stamina,clue.find],[0,1,true]);
  assert.match(trailInsights(s).join(' '),/Parry.*defeated the sentry.*1 log/);
  assert.match(trailInsights(clue).join(' '),/for a clue.*no sentry cargo/);
});

test('Preview accounts for spare space, ratchet hook, a charged shield and finding the same clue twice',()=>{
  const full=testKit(59);
  play(full,'go2','take','go5','open','go9');
  assert.match(summary(full).body,/clue already held/);
  assert.equal(action(full,'core'),undefined);
  play(full,'hit','hit','go11');
  assert.equal(full.load,3);
  assert.match(summary(full).body,/Cargo full and clue secured/);
  assert.ok(action(full,'pass').primary&&!action(full,'hit').primary);
  const one=testKit(0);
  play(one,'go1','haul','go5');
  assert.match(summary(one).body,/Win for 1 log/);
  assert.doesNotMatch(action(one,'block').detail,/drops/);
  const tired=testKit(13);
  play(tired,'go1','haul','go5','barter');
  assert.equal(tired.load,1);
  assert.match(action(tired,'go9').detail,/up to 1 log/);
  play(tired,'go9');
  assert.match(action(tired,'hit').detail,/Need 2 stamina.*retreat/);
  assert.match(summary(tired).body,/Dodge.*Win for 1 log/);
  play(tired,'block','block','hit');
  assert.equal(tired.load,2);
  const gear=testKit(3,{tool:'grip'});
  play(gear,'go3');
  assert.match(action(gear,'block').detail,/Ratchet hook keeps both/);
  play(gear,'block','hit','hit');
  assert.equal(gear.load,2);
  for(const lunch of [true,false]){
    const jar=testKit(3,{tool:'cell',bonus:true,lunch});
    play(jar,'go3');
    assert.equal(action(jar,'hit').detail.includes('+1 stamina'),!lunch);
    play(jar,'hit');
    assert.equal(jar.stamina,4);
    assert.match(trailInsights(jar).join(' '),/2 base.*civic project \+1/);
  }
});

test('One clue per trail, including record-only clues at guaranteed sites and separate iron cargo',()=>{
  const ore=createRun(0,'ore',{age:2,tool:'lamp'});
  play(ore,'go3');
  assert.match(summary(ore).body,/2 nuggets/);
  assert.match(action(ore,'core').label,/core.*Lamp/);
  const s={...testKit(3),follow:true};
  play(s,'go2','key','go5');
  assert.match(summary(s).body,/core for record only/);
  assert.match(action(s,'core').label,/core.*Key/);
  assert.match(action(s,'core').detail,/Record clue/);
  play(s,'core');
  assert.match(action(s,'go7').detail,/No new clue.*\+1 log/);
  play(s,'go7');
  assert.match(summary(s).body,/same clue/);
  play(s,'salvage');
  assert.match(trailInsights(s).join(' '),/trail record.*side drawer held 1 log/);
  assert.equal(s.load,1);
  assert.ok(validRun(s));
});
