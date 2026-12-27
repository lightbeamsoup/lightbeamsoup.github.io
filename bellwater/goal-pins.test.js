import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard,packBoard,leave,plan,prepareBoard} from './board.js';
import {readGoalPins,pinnedGoals,toggleGoal} from './goal-pins.js';
import {staminaPreview,cargoOutlook,upgrades} from './upgrades.js';

const now=Date.UTC(2026,4,12,8);
function town(){
  const s=fresh(now,19);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  return s;
}

test('Old and malformed town pins are safe, deduplicated and bounded',()=>{
  assert.deepEqual(readBoard({}).goals,[]);
  assert.deepEqual(readBoard({goals:{}}).goals,[]);
  const s=town();
  s.board=readBoard({...s.board,goals:['bad key','per-mill','per-mill','unknown',{},false,'<b>','recruit-rue']});
  assert.deepEqual(s.board.goals,['per-mill','unknown','recruit-rue']);
  const rows=upgrades(s),before=structuredClone(s);
  assert.deepEqual(pinnedGoals(s,rows).map(r=>r.id),['per-mill','recruit-rue']);
  assert.equal(toggleGoal(s,'unknown',rows),false);
  assert.deepEqual(s,before);
  assert.equal(readGoalPins(Array.from({length:500},(_,i)=>'goal-'+i)).length,256);
  assert.ok(rows.length<256);
});

test('Pins follow the selected town through a saved trail, a new level and a completed goal',()=>{
  const s=town(),goals=()=>pinnedGoals(s,upgrades(s));
  assert.ok(toggleGoal(s,'per-mill',upgrades(s)));
  assert.ok(toggleGoal(s,'training-mara',upgrades(s)));
  assert.deepEqual(goals().map(r=>r.id),['training-mara','per-mill']);
  assert.equal(goals()[0].ready,false);
  const orig=goals()[0].name;
  assert.ok(leave(s,'survey','mara',false,now));
  const save=JSON.parse(JSON.stringify(packBoard(s.board)));
  assert.deepEqual(save.goals,['training-mara','per-mill']);
  s.board=readBoard(save);
  assert.equal(s.board.run.kind,'survey');
  s.wheel='oak';
  assert.ok(goals()[0].ready);
  assert.notEqual(goals()[0].name,orig);
  assert.equal(goals()[1].done,true);
  assert.ok(toggleGoal(s,'per-mill',upgrades(s)));
  assert.deepEqual(s.board.goals,['training-mara']);
  assert.deepEqual(town().board.goals,[]);
});

test('Stamina explains actual project and lunch bonuses and preserves them in the departing kit',()=>{
  const s=town();
  const start=(kind='ore')=>staminaPreview(s,kind,plan(s,kind,'mara',false,now).kit);
  assert.equal(start().total,2);
  assert.match(start().advice.flat().join(' '),/daily request.*washing beds/i);
  s.board.built.garden='rushes';
  assert.deepEqual(start().sources,['2 base','+1 The washing beds']);
  assert.equal(start('timber').total,2);
  s.board.favor=true;
  s.life.provision=true;
  s.age.results.shift={};
  s.flour=10;
  assert.equal(start().total,4);
  assert.equal(start().cost,0);
  assert.equal(start('timber').total,3);
  assert.ok(leave(s,'ore','mara',false,now));
  assert.equal(s.flour,10);
  assert.equal(s.board.favor,false);
  assert.equal(start().cost,2);
  s.board=readBoard(packBoard(s.board));
  const trip=s.board.run;
  assert.deepEqual(staminaPreview(s,'ore',trip.kit,true),{total:trip.stamina,sources:['2 base','+1 The washing beds','+1 lunch']});
  s.flour=4;
  assert.equal(start().cost,0);
  assert.equal(start().total,3);
  assert.match(start().advice.flat().join(' '),/5 flour/);
  s.research.active='heat';
  assert.equal(start().cost,1);
  assert.match(start().sources.at(-1),/automatic lunch .*1 flour/);
  s.flour=3;
  assert.equal(start().total,3);
  assert.match(start().advice.flat().join(' '),/4 flour/);
});

test('Cargo advice distinguishes route benefits from inventory, banked tips and records across ages',()=>{
  const s=town(),r={kit:{age:1},load:0,kind:'ore'};
  const advice=()=>cargoOutlook(s,r);
  assert.match(advice().storage,/timber/);
  assert.match(advice().detail,/2 cargo.*workshop.*3 cargo.*\+10/);
  s.hauled=true;s.car='people';r.kit.age=2;
  s.ore=4;
  s.board.best['1-ore']=7;
  assert.match(advice().storage,/Stores full/);
  assert.doesNotMatch(advice().detail,/charts/);
  s.board.tip=true;
  assert.match(advice().detail,/perfect record/);
  s.board.best['2-ore']=7;
  assert.match(advice().title,/No cargo/);
  r.load=3;
  assert.match(advice().title,/Full load/);
});
