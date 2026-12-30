import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard,plan} from './board.js?v=12';
import {projects} from './projects.js';
import {route,melodies,industryTitle} from './industry.js';
import {permanent} from './permanent.js';

const find=(s,name)=>permanent(s).find(e=>e.name===name);
const entry=(s,id)=>permanent(s).find(e=>e.id==='per-'+id);
const game=()=>({...fresh(1,2),board:readBoard()});

test('The permanent overview only reads the town and offers navigation without purchases',()=>{
  for(const car of [null,'people','freight']){
    const s=game();
    s.car=car;
    const before=structuredClone(s);
    const rows=permanent(s);
    assert.deepEqual(s,before);
    assert.equal(new Set(rows.map(r=>r.name)).size,rows.length);
    assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
    for(const row of rows){
      assert.match(row.id,/^per-[A-Za-z0-9-]{1,48}$/);
      assert.equal(typeof row.ready,'boolean');
      if(row.done){assert.equal(row.ready,false);assert.equal(row.next,'');}
      else assert.ok(row.next);
      assert.doesNotMatch(row.next,/undefined|NaN/);
      for(const key of ['name','effect','source','group'])assert.ok(typeof row[key]==='string'&&row[key].length>0);
      assert.equal(typeof row.done,'boolean');
      assert.match(row.action,/^(town|chapters|fab-tab-build|weekly|wisp|family|council|neighbors|ask-\w+|scene-\w+|bo-(group-\w+|valley|talk-\w+|floor|quayVote|valleyVote)|port-\w+)$/);
      assert.doesNotMatch(row.effect,/undefined|NaN/);
    }
    assert.equal(rows.filter(r=>r.group==='Weekly projects').length,projects.filter(p=>p.age<=(car?2:1)).length);
    assert.equal(rows.filter(r=>r.group==='Bell dedications').length,car?4:0);
    assert.equal(find(s,'First train').done,!!car);
    assert.equal(!!find(s,'Freight depot'),!!car);
  }
});

test('Workshop buildings join the permanent goals at the train and the regional exchanges at the signed timetable',()=>{
  const s=game(),plans=()=>permanent(s).filter(r=>r.group==='Industry workshop');
  assert.equal(plans().length,0);
  Object.assign(s,{car:'people',works:{parts:1,kits:1,built:[]}});
  assert.equal(plans().length,3);
  assert.deepEqual(plans().filter(r=>r.ready).map(r=>r.name),['Guild teaching bench']);
  s.works.built.push('bench');
  s.age.results.exchange={};
  assert.equal(plans().length,5);
  assert.ok(entry(s,'workshop-bench').done);
  assert.equal(entry(s,'workshop-bench').action,'fab-tab-build');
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
    assert.deepEqual(permanent(s).filter(r=>r.ready&&r.id.startsWith('per-industry-')).map(r=>r.name),[title]);
    s.age.results[key]=key==='exchange'?{office:'Shared dispatch office',points:[2,2]}:
      melodies[key]?{choice:'guards'}:{};
    const row=find(s,title);
    assert.equal(row.done,true);
    assert.equal(row.ready,false);
    if(melodies[key]){
      assert.ok(row.effect.includes(melodies[key][6][0]));
      assert.match(row.effect,/\+1 guard/);
    }
    assert.doesNotMatch(row.effect,/undefined|NaN/);
  }
});

test('Story, family and shipments keep the same keys as they open, resume and resolve',()=>{
  const s=game();
  assert.ok(entry(fresh(1,2),'mill').ready);
  s.age.files.mill={};
  assert.match(entry(s,'mill').next,/Resume/);
  assert.equal(entry(s,'family-bank').ready,false);
  s.wheel='oak';
  s.flour=1;
  assert.ok(entry(s,'family-bank').ready);
  assert.equal(entry(s,'orin').ready,false);
  s.life.family.bank='eddies';
  s.flour=2;
  assert.ok(entry(s,'family-bank').done);
  assert.ok(entry(s,'orin').ready);
  Object.assign(s,{orin:true,ending:'keeper',machine:'saw',flour:4,timber:7});
  assert.equal(entry(s,'landing').ready,false);
  assert.ok(entry(s,'order').ready);
  s.timber=8;
  assert.ok(entry(s,'landing').ready);
  assert.equal(entry(s,'trade-river').action,'neighbors');
  s.landing='mill';
  assert.equal(entry(s,'trade-river').action,'port-river');
  assert.ok(entry(s,'trade-river').ready);
  s.life.river='tide';
  assert.ok(entry(s,'trade-river').done);
  Object.assign(s,{second:true,ore:1});
  assert.equal(entry(s,'key').ready,false);
  s.age.results.survey={};
  assert.ok(entry(s,'key').ready);
  s.power=true;
  s.age.results.signal={};
  assert.equal(entry(s,'third').ready,false);
  s.ore=2;
  assert.ok(entry(s,'third').ready);
});

test('Wisp and weekly readiness distinguish busy crews, the current trail and the next dedication',()=>{
  const s=game(),b=s.board;
  b.run={kind:'timber',hero:'mara'};
  assert.ok(entry(s,'trail-timber').ready);
  assert.match(entry(s,'trail-timber').next,/Resume/);
  assert.equal(entry(s,'trail-ore').ready,false);
  assert.equal(entry(s,'trail-ore').action,'wisp');
  b.best['1-timber']=4;
  assert.equal(entry(s,'trail-timber').ready,false);
  b.week={id:'road',done:[],closed:false};
  assert.ok(entry(s,'project-road').ready);
  b.away={kind:'repair',hero:'tess'};
  b.run.kind='ore';
  assert.equal(entry(s,'project-road').ready,false);
  b.day={offers:[],done:[]};
  s.timber=10;
  assert.ok(entry(s,'project-road').ready);
  assert.match(entry(s,'project-road').next,/Supply 2 timber/);
  s.landing='mill';s.timber=2;
  assert.equal(entry(s,'project-road').ready,false);
  s.timber=3;
  assert.match(entry(s,'project-road').next,/Supply 3 timber/);
  b.away.kind='survey';
  assert.match(entry(s,'project-road').next,/crew report/);
  b.week.done=projects[0].steps.map(t=>t.kind);
  assert.ok(entry(s,'project-road').ready);
  assert.match(entry(s,'project-road').next,/dedication/);
  b.week.closed=true;
  b.built.road='public';
  assert.ok(entry(s,'project-garden').ready);
  assert.equal(entry(s,'project-watch').ready,false);
  s.car='people';
  assert.ok(entry(s,'project-wire').ready);
  assert.equal(entry(s,'project-garden').ready,false);
});

test('Construction uses reserves, route help and the live order of council decisions',()=>{
  const s=game();
  Object.assign(s,{landing:'mill',timber:5});
  assert.equal(entry(s,'plot-homes').ready,false);
  assert.match(entry(s,'plot-homes').next,/Short by 1/);
  s.timber=6;
  assert.ok(entry(s,'plot-homes').ready);
  s.timber=2;
  s.board.best['1-timber']=4;
  assert.ok(entry(s,'plot-homes').ready);
  assert.match(entry(s,'plot-homes').next,/Carpenters/);
  s.borough.homes='quay';
  Object.assign(s,{ending:'keeper',car:'people',third:true,ore:0});
  s.age.results.yard={civic:'glass'};
  assert.ok(entry(s,'home').ready);
  assert.equal(entry(s,'heat').ready,false);
  s.life.home='row';
  assert.ok(entry(s,'heat').ready);
  assert.equal(entry(s,'vote').ready,false);
  s.life.heat='keep';
  assert.ok(entry(s,'vote').ready);
  s.borough.shift='evening';
  assert.equal(entry(s,'pipe').ready,false);
  s.board.best['1-repair']=4;
  assert.ok(entry(s,'pipe').ready);
  s.borough.pipe=true;
  assert.ok(entry(s,'pipe').done);
});

test('Joint services follow the available partner and close once the first service runs',()=>{
  const s=game();
  Object.assign(s,{landing:'quay',flour:4,timber:0});
  assert.equal(entry(s,'accord-tide').ready,false);
  assert.ok(entry(s,'berth').ready);
  assert.equal(entry(s,'berth').action,'port-river');
  s.life.river='orchard';
  assert.equal(entry(s,'berth').ready,false);
  s.board.best['1-rescue']=4;
  assert.ok(entry(s,'accord-tide').ready);
  assert.ok(entry(s,'berth').ready);
  s.borough.accords.tide='gear';
  assert.equal(entry(s,'berth').ready,false);
  s.tunnel=true;
  assert.ok(entry(s,'berth').ready);
  s.power=true;
  assert.ok(entry(s,'berth').done);
  Object.assign(s,{car:'people',third:true,ore:0});
  assert.equal(entry(s,'lift').ready,false);
  s.board.best['2-ore']=4;
  assert.ok(entry(s,'lift').ready);
  s.borough.depot='hill';
  s.borough.accords.ironfall='freight';
  assert.equal(entry(s,'lift').ready,false);
  for(const id of route.slice(0,route.indexOf('pass')))s.age.results[id]={};
  assert.ok(entry(s,'lift').ready);
  s.age.results.pass={};
  assert.ok(entry(s,'lift').done);
});
