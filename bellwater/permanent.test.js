import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard,plan} from './board.js?v=12';
import {projects} from './projects.js';
import {route,melodies,industryTitle} from './industry.js';
import {permanent} from './permanent.js';

const find=(s,name)=>permanent(s).find(e=>e.name===name);
const game=()=>({...fresh(1,2),board:readBoard()});

test('The permanent overview only reads the town and offers navigation without purchases',()=>{
  for(const car of [null,'people','freight']){
    const s=game();
    s.car=car;
    const before=structuredClone(s);
    const rows=permanent(s);
    assert.deepEqual(s,before);
    assert.equal(new Set(rows.map(r=>r.name)).size,rows.length);
    for(const row of rows){
      for(const key of ['name','effect','source','group'])assert.ok(typeof row[key]==='string'&&row[key].length>0);
      assert.equal(typeof row.done,'boolean');
      assert.match(row.action,/^(town|chapters|weekly|family|council|neighbors|ask-\w+|scene-\w+|bo-(group-\w+|valley|talk-\w+|floor)|port-\w+)$/);
      assert.doesNotMatch(row.effect,/undefined|NaN/);
    }
    assert.equal(rows.filter(r=>r.group==='Weekly projects').length,projects.filter(p=>p.age<=(car?2:1)).length);
    assert.equal(rows.filter(r=>r.group==='Bell dedications').length,car?4:0);
    assert.equal(find(s,'First train').done,!!car);
    assert.equal(!!find(s,'Freight depot'),!!car);
  }
});

test('Wisp routes use the best actual load, independently of clues or later ages',()=>{
  const s=game();
  s.board.best={'1-ore':3,'1-flour':4,'2-flour':2};
  s.car='freight';
  const routes=permanent(s).filter(r=>r.group==='Wisp routes');
  assert.equal(routes.length,6);
  assert.deepEqual(routes.filter(r=>r.done).map(r=>r.action),['ask-flour']);
  assert.match(find(s,'Salvage iron').source,/1\/3/);
  s.board.best['2-ore']=6;
  assert.equal(find(s,'Salvage iron').done,true);
  assert.match(find(s,'Salvage iron').source,/3\/3/);
});

test('Decided sites, first services and branch choices never leave impossible upgrades',()=>{
  const s=game();
  Object.assign(s,{wheel:'patch',landing:'quay',car:'freight',power:true});
  Object.assign(s.borough,{homes:'quay',berth:'league',shift:'pipe',pipe:true});
  s.age.results.forge={tool:'lens',masterwork:true};
  s.age.results.yard={civic:'glass'};
  assert.doesNotMatch(find(s,'Waterwheel').effect,/oak/i);
  assert.doesNotMatch(find(s,'Freight depot').effect,/hoist/i);
  assert.match(find(s,'Freight depot').effect,/siding/);
  assert.equal(find(s,'Public berth').done,true);
  assert.match(find(s,'Public berth').effect,/3 for 2/);
  assert.equal(find(s,'Second pipe'),undefined);
  assert.match(find(s,'Fen’s foundry').effect,/16 points/);
  assert.doesNotMatch(find(s,'Fen’s foundry').effect,/brace/i);
  s.borough.shift='evening';s.borough.pipe=false;
  assert.equal(find(s,'Second pipe').done,false);
  s.borough.pipe=true;
  assert.equal(find(s,'Second pipe').done,true);
});

test('Weekly dedications, charters and a family lesson agree with actual field bonuses',()=>{
  const s=game();
  Object.assign(s,{car:'people',landing:'mill'});
  s.age.results.pass={road:'shelf'};
  s.borough.accords.orchard='gear';
  s.borough.accords.larkspur='gear';
  s.life.family.atlas='survey';
  s.board.built.road='public';
  s.board.built.watch='readers';
  s.board.week={id:'wire',done:['survey','ore']};
  const {factors,kit}=plan(s,'survey','mara');
  assert.equal(kit.loan,true);
  assert.equal(kit.tool,'lamp');
  assert.deepEqual(factors.filter(([name])=>name==='Civic project'),[['Civic project',10]]);
  assert.ok(factors.some(([n,v])=>n==='Nia’s lesson'&&v===5));
  assert.match(find(s,'Lantern Road').effect,/\+10/);
  assert.match(find(s,'The road home').effect,/\+5 search points/);
  assert.match(find(s,'The Orchard Keepers').effect,/\+10/);
  assert.doesNotMatch(find(s,'The Larkspur Assembly').effect,/\+10/);
  assert.doesNotMatch(find(s,'The first telegraph').source,/survey|salvage/i);
  assert.match(find(s,'The first telegraph').source,/mend a crossing/i);
});

test('Every Industry assignment and dedication reads its own first report',()=>{
  const s=game();
  s.car='people';
  for(const key of route){
    const title=industryTitle(key);
    assert.equal(find(s,title).done,false);
    s.age.results[key]=key==='exchange'?{office:'Shared dispatch office',points:[2,2]}:
      melodies[key]?{choice:'guards'}:{};
    const row=find(s,title);
    assert.equal(row.done,true);
    if(melodies[key]){
      assert.ok(row.effect.includes(melodies[key][6][0]));
      assert.match(row.effect,/\+1 guard/);
    }
    assert.doesNotMatch(row.effect,/undefined|NaN/);
  }
});
