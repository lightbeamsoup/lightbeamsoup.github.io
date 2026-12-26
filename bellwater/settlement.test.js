import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,elapse} from './campaign.js';
import {readLife,fieldLimits,deposit,trade,provision,lunchCost,vote,setPriority,neighbors,festivalLine} from './settlement.js';
import {prepareBoard,dispatch,report,plan,leave,step,packBoard,readBoard} from './board.js';
import {actions} from './wisp.js';
import {forecast} from './weather.js';

const hour=3600000;
function town(){
  const s=fresh(0,9);
  s.almanac.zone='UTC';
  prepareBoard(s,0);
  return s;
}
function landing(){
  const s=town();
  for(const cmd of ['patch','loaves','keeper','winch','work','quay'])assert.ok(move(s,cmd,0));
  return s;
}
function complete(s,k,now=0){
  assert.ok(leave(s,k,'mara',false,now));
  while(s.board.run){
    const choices=actions(s.board.run).filter(a=>!a.disabled);
    const cmd=choices.find(a=>a.id==='haul')||choices[0];
    assert.ok(step(s,cmd.id,now));
  }
}

test('Unlimited fieldwork alone cannot build the landing, ring the bell or buy Industry shipments',()=>{
  const s=town();
  for(const id of ['oak','loaves','keeper','saw'])assert.ok(move(s,id,0));
  for(let i=0;i<60;i++)complete(s,['timber','rescue','repair','ore','survey','flour'][i%6]);
  assert.deepEqual([s.flour,s.timber,s.ore],[3,6,0]);
  assert.equal(move(s,'mill',0),false);
  assert.ok(move(s,'work',0));
  assert.ok(move(s,'mill',0));
  for(const k of ['timber','flour','ore'])complete(s,k);
  assert.equal(s.hauled,false);
  assert.deepEqual([s.flour,s.timber,s.ore],[1,2,0]);
  assert.ok(move(s,'haul',0));assert.equal(s.ore,2);
  s.car='people';s.flour=s.timber=s.ore=0;
  for(let n=0;n<30;n++)complete(s,['timber','flour','ore'][n%3]);
  assert.deepEqual([s.flour,s.timber,s.ore],[1,1,1]);
  assert.equal(trade(s,'river','tide'),false);
  s.timber=48;
  complete(s,'timber');
  assert.equal(s.timber,48);
  assert.match(s.board.log[0],/for neighbors/);
});

test('Results use remaining room on return. One tip travels with the next crew and cannot stack with a second clue',()=>{
  const s=town(),b=s.board;
  assert.ok(dispatch(s,'timber','patrol',false,0));
  s.timber=15;
  assert.match(report(s,0).text,/neighbors/);
  assert.equal(s.timber,15);
  for(let i=0;i<30&&!b.tip;i++)complete(s,'timber');
  assert.ok(b.tip);
  b.lead=0;b.hint=true;
  const a=plan(s,'survey','patrol',false,0);
  assert.equal(plan(s,'survey','patrol',true,0).odds,a.odds);
  assert.ok(dispatch(s,'survey','patrol',true,0));
  assert.equal(b.away.odds,a.odds);
  assert.equal(b.hint,false);
  assert.equal(b.tip,true);
  report(s,0);
  assert.ok(dispatch(s,'rescue','patrol',false,0));
  assert.equal(b.tip,false);
  assert.equal(report(s,0).kind,'rescue');
  assert.equal(report(s,0),false);
});

test('Families, one house, one heat vote and two finite agreements survive round trips',()=>{
  const s=town();
  assert.equal(vote(s,'home','row'),false);
  assert.equal(trade(s,'river','orchard'),false);
  assert.equal(setPriority(s,'ore'),false);
  const a=landing();
  const before=festivalLine(a);
  assert.ok(vote(a,'home','row'));
  assert.notEqual(festivalLine(a),before);
  assert.equal(vote(a,'home','bank'),false);
  assert.equal(vote(a,'heat','keep'),false);
  a.age.results.gear={};a.age.results.yard={civic:'glass'};
  assert.ok(vote(a,'heat','share'));
  assert.equal(vote(a,'heat','keep'),false);
  assert.match(neighbors(a).at(-1)[1],/night wash/);
  a.timber=12;a.ore=0;
  assert.equal(trade(a,'rail','larkspur'),false);
  assert.ok(trade(a,'river','orchard'));
  assert.ok(trade(a,'rail','ironfall'));
  assert.equal(trade(a,'river','tide'),false);
  assert.equal(trade(a,'rail','ironfall'),false);
  assert.equal(a.timber,1);
  elapse(a,hour);
  assert.equal(a.flour,2);
  assert.equal(a.ore,4);
  assert.ok(setPriority(a,'ore'));
  assert.deepEqual(readLife(JSON.parse(JSON.stringify(a.life))),a.life);
  assert.deepEqual(readLife({home:'false',river:42,priority:'soup'}),readLife());
});

test('All 1080 reachable production combinations preserve food, bell ore and the catch-up bound',()=>{
  let checks=0;
  for(const wheel of ['patch','oak'])for(const machine of ['saw','winch','saw-paired','winch-paired'])
  for(const bank of ['mill','quay'])for(const charter of ['freight','school','orchard'])
  for(const river of [null,'tide','orchard'])for(const rail of machine.endsWith('paired')?[null,'ironfall','larkspur']:[null])
  for(const priority of machine.endsWith('paired')?['mill','flour','timber','ore']:['mill','flour','timber']){
    const s=landing();
    s.wheel=wheel;s.landing=bank;s.machine=machine.split('-')[0];
    s.age.results.reedbank={charter};
    if(machine.endsWith('paired'))s.age.results.gear={};
    Object.assign(s.life,{priority,river,rail});
    elapse(s,hour);
    assert.ok(s.ore>=2);
    elapse(s,hour*4);
    assert.ok(s.flour>=3);
    elapse(s,hour*168);
    const stock=[s.flour,s.timber,s.ore];
    assert.ok(s.flour<=24&&s.timber<=48&&s.ore<=24);
    elapse(s,hour*169);
    assert.deepEqual([s.flour,s.timber,s.ore],stock);
    checks++;
  }
  assert.equal(checks,1080);
});

test('A forecast is frozen at departure. Legacy routes continue with their original kit',()=>{
  const s=town();
  assert.ok(leave(s,'survey','mara',false,0));
  const r=s.board.run,weather=r.kit.weather;
  assert.equal(weather,forecast(s,0));
  step(s,actions(r)[0].id,0);
  let time=24*hour;
  while(time<24*hour*30&&forecast(s,time)===weather)time+=24*hour;
  assert.notEqual(forecast(s,time),weather);
  prepareBoard(s,time);
  assert.deepEqual(readBoard(packBoard(s.board)).run,r);
  const old=structuredClone(packBoard(s.board));delete old.run.kit.weather;
  assert.equal(readBoard(old).run.kit.weather,undefined);
  assert.deepEqual(fieldLimits(s),{timber:6,flour:3,ore:0});
  assert.match(deposit(s,'timber',3),/2 timber in store.*1 for neighbors/);
});


test('Independent shifts can feed Wisp. One paid lunch, never a second charge or a missing relief reserve',()=>{
  const s=landing(),b=s.board;
  assert.equal(provision(s),false);
  s.age.results.shift={operator:'ivo'};
  s.car='freight';s.flour=5;
  assert.equal(lunchCost(s),0);
  assert.ok(provision(s));
  b.favor=true;
  assert.equal(lunchCost(s),0);
  complete(s,'timber');
  assert.equal(s.flour,5);
  b.favor=false;
  assert.equal(lunchCost(s),2);
  assert.ok(leave(s,'survey','tess',false,0));
  assert.equal(b.run.kit.lunch,true);
  assert.equal(s.flour,3);
  s.board=readBoard(packBoard(b));
  assert.equal(leave(s,'survey','tess',false,0),false);
  assert.equal(s.flour,3);
  assert.equal(lunchCost(s),0);
  s.board.run=null;
  complete(s,'flour');
  assert.equal(s.flour,3);
  assert.ok(setPriority(s,'flour'));
  elapse(s,hour*8);
  assert.ok(s.flour>=5);
  assert.ok(provision(s));
  assert.equal(lunchCost(s),0);
});
