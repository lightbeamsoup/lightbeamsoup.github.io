import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,activeProject,nextProject,moreWork,dedicate,deed,readBoard,plan} from './board.js';
import {projects} from './projects.js';
import {permanent} from './permanent.js';
import {fieldPreview,staminaPreview} from './upgrades.js';
import {activityPlan,toggleActivity} from './activity-plan.js';
import {bonusPreview} from './bonus-preview.js';
import {waterfront} from './waterfront.js';
import {readAlmanac,observe,refresh,placeStatus} from './almanac.js';
import {memories,recordChronicle,readChronicle} from './chronicle.js';
import {civicArt} from './projects-art.js';

const now=Date.UTC(2026,5,29,6),monday=now+7*86400000;
const regional=projects.filter(p=>p.age===3);
function town(age=3){
  const s=fresh(now,6);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,
    second:true,hauled:true,tunnel:true,power:true,third:true,car:age===1?null:'people'});
  s.almanac.zone='UTC';
  if(age===3)s.age.results.exchange={};
  prepareBoard(s,now);
  return s;
}
function finish(s,index=0){
  const p=activeProject(s.board);
  for(const {kind} of p.steps)deed(s,'project',now,kind);
  assert.ok(dedicate(s,p.choices[index].id,now));
}
const row=s=>activityPlan(s).rows.find(r=>r.id==='weekly');
const civic=s=>permanent(s).filter(r=>r.group==='Weekly projects');

test('Signing the exchange protects the open board. Work ahead offers Connection before older unfinished projects',()=>{
  for(const age of [1,2])for(const started of [false,true]){
    const s=town(age);
    if(started)deed(s,'project',now,activeProject(s.board).steps[0].kind);
    const saved=structuredClone(s.board.week);
    assert.equal(civic(s).length,age*3);
    s.car='people';
    s.age.results.exchange={};
    prepareBoard(s,now);
    assert.deepEqual(s.board.week,saved);
    assert.equal(nextProject(s).id,'beacon');
    assert.equal(civic(s).length,9);
    finish(s);
    for(const p of regional){
      assert.equal(nextProject(s).id,p.id);
      assert.equal(row(s).key,'project-'+p.id);
      assert.ok(civic(s).find(c=>c.name===p.name).ready);
      assert.ok(toggleActivity(s,row(s).key,activityPlan(s)));
      assert.ok(moreWork(s));
      assert.equal(activeProject(s.board).id,p.id);
      assert.equal(row(s).pinned,true);
      assert.ok(civic(s).find(c=>c.name===p.name).ready);
      finish(s);
      assert.equal(activityPlan(s).pinned.find(a=>a.key==='project-'+p.id).kind,'finished');
    }
    assert.ok(nextProject(s).age<3);
  }
});

test('A returning town with six prior dedications can start immediately or on Monday',()=>{
  for(const automatic of [false,true]){
    const s=town(2);
    for(const p of projects.filter(p=>p.age<3))s.board.built[p.id]=p.choices[0].id;
    Object.assign(s.board.week,{done:activeProject(s.board).steps.map(t=>t.kind),closed:true});
    assert.equal(nextProject(s),undefined);
    s.age.results.exchange={};
    if(automatic)prepareBoard(s,monday);
    else assert.ok(moreWork(s));
    assert.equal(s.board.week.id,'beacon');
    assert.equal(Object.keys(s.board.built).length,6);
  }
});

test('Each regional choice has a unique quay view, readable local story and one dated Chronicle entry before the postbag',()=>{
  const pictures=new Set(),lines=new Set();
  for(const p of regional)for(const [i,c] of p.choices.entries()){
    const s=town();
    s.board.week.id=p.id;
    finish(s,i);
    s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
    recordChronicle(s,now);
    s.chronicle=readChronicle(s.chronicle,s);
    assert.equal(recordChronicle(s,monday),null);
    const receipt=memories(s).find(m=>m.id==='c-'+p.id);
    assert.equal(receipt.age,3);
    assert.ok(receipt.title.includes(c.name));
    const [id]=p.place,quay=waterfront(s,{phase:'morning'});
    refresh(s.almanac,quay,now);
    assert.equal(quay[id].label,c.name);
    assert.equal(placeStatus(s.almanac,id,quay[id]).story,'new');
    assert.ok(observe(s.almanac,quay,id,now));
    const a=readAlmanac(JSON.parse(JSON.stringify(s.almanac)));
    assert.equal(placeStatus(a,id,quay[id]).story,'read');
    lines.add(quay[id].line);
    const calls=[],paint=(...args)=>calls.push(args);
    civicArt({box:paint,line:paint,disc:paint,star:paint,glow:paint,shadow:x=>x})(s.board,0,1);
    assert.ok(calls.length>12);
    pictures.add(JSON.stringify(calls));
  }
  assert.equal(pictures.size,9);
  assert.equal(lines.size,9);
});

test('Regional previews offer only new coverage. A second dedication for the same job keeps the full story',()=>{
  const s=town();
  const kind='rescue',kit=plan(s,kind,'mara',false,now).kit;
  assert.ok(staminaPreview(s,kind,kit).advice.some(([id,line])=>id==='weekly'&&line.includes('Harbor of refuge')));
  assert.ok(fieldPreview(s,kind,'mara',false,now).changes.some(r=>r.title==='Harbor of refuge'));
  finish(s);
  assert.ok(moreWork(s));
  finish(s);
  assert.ok(moreWork(s));
  for(const {kind} of activeProject(s.board).steps)deed(s,'project',now,kind);
  const before=plan(s,kind,'mara',false,now);
  const result=bonusPreview(s,'choose-relief',{now,leader:'mara'});
  const duplicate=result.options.find(o=>o.id==='choose-relief');
  assert.match(duplicate.extra,/Harbor of refuge/);
  assert.equal(duplicate.changes[0].points,0);
  assert.ok(dedicate(s,'relief',now));
  const after=plan(s,kind,'mara',false,now);
  assert.equal(before.odds,after.odds);
  assert.equal(before.kit.bonus,after.kit.bonus);
  const map=waterfront(s,{phase:'morning'});
  assert.ok(map.foglight&&map.fair&&map.charts);
});
