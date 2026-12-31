import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {titles} from './chapters.js';
import {founders,hire,jobs,onField,readCompany} from './company.js';
import {regionalWork,roster} from './guild.js';
import {route} from './industry.js';
import {regionEnds} from './connection.js';
import {plan,prepareBoard,atlasSearch,readBoard,packBoard,leave} from './board.js';
import {upgrades} from './upgrades.js';
import {pinnedGoals,toggleGoal} from './goal-pins.js';
import {veteranMoves} from './trail-orders.js';
import {school,signSchool,masteryGoal,veteran,appoint,patron,trailTeacher,hasLegacy,graduates} from './mastery.js';
import {masteryPages,rankLine} from './mastery-ui.js';

const now=Date.UTC(2026,5,3,10);
function lean(stop='exchange'){
  const s=fresh(now,9),r=s.age.results;
  Object.assign(s,{orin:true,wheel:'oak',ending:'keeper',machine:'saw',second:true,power:true,car:'people'});
  Object.assign(r,{forge:{},reedbank:{},survey:{}});
  for(const id of route.slice(0,route.indexOf(stop)+1))r[id]={};
  prepareBoard(s,now);
  return s;
}
function finish(s){
  for(const id of regionEnds)s.age.results[id]={};
}
const done=()=>{
  const s=lean();
  finish(s);
  for(const h of founders)atlasSearch(s,h,veteranMoves[h].jobs[0]);
  return s;
};
test('Five regional projects carry lean saves to Legacy, exactly once, even without optional work',()=>{
  assert.deepEqual(Object.keys(regionalWork),regionEnds);
  for(const id of regionEnds)assert.equal(regionalWork[id],titles[id]);
  for(const train of ['people','freight']){
    const s=lean();s.car=train;
    for(const h of founders)assert.equal(roster(s)[h].xp,34);
    finish(s);
    assert.equal(s.company.masters,undefined);
    for(const h of founders){
      assert.equal(roster(s)[h].xp,39);
      assert.ok(!veteran(s,h));
      assert.match(rankLine(s,h),/Field trial/);
      const kind=veteranMoves[h].jobs[0];
      atlasSearch(s,h,kind);
      assert.equal(roster(s)[h].xp,40);
      assert.ok(masteryGoal(s,h).ready);
      assert.ok(!hasLegacy(s,h));
      atlasSearch(s,h,kind);finish(s);
      assert.equal(roster(s)[h].xp,40);
      assert.equal(roster(s)[h].level,8);
      assert.equal(plan(s,kind,h,false,now).factors.find(([k])=>k==='Experience')[1],12);
    }
  }
});

test('A trial before the first train qualifies later, including an old ledger without crew marks',()=>{
  const s=lean('convoy');
  assert.equal(roster(s).mara.xp,30);
  onField(s,'mara','survey');
  assert.equal(plan(s,'survey','mara').kit.veteran,undefined);
  s.board.xp.mara=['survey'];
  s.company=readCompany();
  assert.equal(roster(s).mara.xp,31);
  assert.equal(plan(s,'rescue','mara').kit.veteran,'mara');
  assert.equal(plan(s,'survey','mara',false,now,true).kit.veteran,undefined);
  assert.equal(plan(s,'timber','mara').kit.veteran,undefined);
  assert.ok(!signSchool(s,'mara','storm'));
  s.car=null;
  assert.equal(plan(s,'survey','mara').kit.veteran,undefined);
  assert.equal(plan(s,'survey','patrol').kit.veteran,undefined);
});

test('Research schools require proof, apply only to relevant led trips and leave every delegation roll alone',()=>{
  for(const h of founders){
    const s=done(),before=structuredClone(s);
    assert.ok(!signSchool(s,h,'study'));
    s.research.known=['optics','sluice'];s.research.active='sluice';
    assert.ok(signSchool(s,h,'study'));
    assert.ok(!signSchool(s,h,'study'));
    for(const k of jobs){
      const base=plan(before,k,'patrol',false,now),after=plan(s,k,'patrol',false,now);
      assert.equal(!!after.kit.optics,veteranMoves[h].jobs.includes(k));
      assert.deepEqual(after.evidence,base.evidence);
      assert.equal(after.odds,base.odds);
      assert.equal(plan(s,k,'patrol',false,now,true).kit.optics,undefined);
    }
    assert.equal(s.research.active,'sluice');
  }
});

test('One permanent choice per founder. Goals pin, preview, settle, reload and keep XP and old gear',()=>{
  const s=done(),h='mara',key='master-mara';
  const list=()=>upgrades(s),view=masteryPages({heading:String,tag:String,para:String,small:String,done:String,esc:String,
    cols:(a,b)=>a+b,btn:(id,title,detail)=>[id,title,detail].join(' ')});
  assert.ok(toggleGoal(s,key,list()));
  const goal=()=>pinnedGoals(s,list()).find(g=>g.id===key);
  assert.ok(goal().ready);
  const before=structuredClone(s);
  assert.equal(view.select(s,goal().action),'schoolRecord');
  assert.match(view.views.schoolRecord(s),/Fieldwork · Survey/);
  view.select(s,'school-sign-mara-storm');
  assert.deepEqual(s,before);
  assert.equal(view.select(s,'school-preview-mara-storm'),'schoolPreview');
  const preview=view.views.schoolPreview(s);
  assert.match(preview,/You would give up.*Riverkeeper.*Arcane scholar/);
  assert.doesNotMatch(preview,/undefined|NaN/);
  view.select(s,'school-sign-mara-haven');
  assert.deepEqual(s,before);
  assert.ok(!signSchool(s,h,'haven'));
  view.select(s,'school-preview-mara-haven');
  assert.match(view.views.schoolPreview(s),/Requires this school/);
  view.select(s,'school-preview-mara-storm');
  view.select(s,'school-sign-mara-storm');
  assert.equal(school(s,h),'storm');
  assert.ok(!signSchool(s,h,'haven'));
  assert.deepEqual(s.age,before.age);
  assert.deepEqual(roster(s),roster(before));
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
  assert.equal(school(s,h),'storm');
  assert.ok(goal().done&&!goal().ready);
  assert.match(goal().name,/Stormweaver/);
});

test('Two reversible appointments with no extra seats. Cover reaches reserves and a running trail keeps its teacher',()=>{
  const s=done(),a='crewRiver',b='crewRail';
  hire(s,'rue');
  s.company.teams[a]=['tess','pip'];
  const start=structuredClone(s.company.teams);
  assert.ok(signSchool(s,'mara','storm'));
  assert.ok(signSchool(s,'orin','sling'));
  assert.ok(appoint(s,a,'mara'));
  assert.ok(!appoint(s,b,'mara'));
  assert.ok(appoint(s,b,'orin'));
  assert.deepEqual(s.company.teams,start);
  assert.equal(plan(s,'survey',a).kit.veteran,'mara');
  s.board.away={hero:'mara'};
  assert.equal(plan(s,'survey',a).kit.veteran,'pip');
  onField(s,'rue','survey');
  assert.deepEqual(graduates(s,'mara'),['rue']);
  assert.deepEqual(trailTeacher(s,a,'survey'),{founder:'mara',teacher:'rue'});
  s.board.away=null;
  assert.ok(leave(s,'survey',a,false,now));
  assert.ok(!appoint(s,a,null));
  s.board=readBoard(JSON.parse(JSON.stringify(packBoard(s.board))));
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
  assert.equal(patron(s,a),'mara');
  assert.equal(s.board.run.kit.veteran,'mara');
  s.board.run=null;
  assert.ok(appoint(s,a,null));
  assert.equal(patron(s,a),null);
  delete s.age.results.exchange;
  assert.ok(!appoint(s,a,'mara'));
  assert.equal(patron(s,b),null);
});
test('Bad and duplicate appointment keys cannot create a third post or change a founder’s school',()=>{
  const c=readCompany({masters:{mara:'storm',orin:'light',pip:'__proto__',rue:'study'},students:{rue:99},
    patrons:{crewRiver:'mara',crewRail:'mara',extra:'mara'}});
  assert.deepEqual(c.masters,{mara:'storm'});
  assert.deepEqual(c.patrons,{crewRiver:'mara'});
  assert.equal(c.students,undefined);
});
