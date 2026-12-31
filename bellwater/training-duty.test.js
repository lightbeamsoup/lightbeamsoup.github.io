import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard} from './board.js';
import {firstOuting,hire,onField,seats} from './company.js';
import {commissions} from './industry.js';
import {appoint,signSchool} from './mastery.js';
import {directChapter} from './guild-command.js';
import {standingLessons} from './crew-orders.js';
import {fieldTraining,trainField} from './field-training.js';
import {lastClass,mentoringPlan,teachRecruits,trainingDuty} from './mentoring.js';

const river='crewRiver',rail='crewRail';
function town(age=3){
  const s=Object.assign(fresh(0,21),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',
    second:true,tunnel:true,leader:'self',power:true,board:readBoard()});
  if(age>1)s.car='freight';
  if(age>2)for(const id of Object.keys(commissions))s.age.results[id]={};
  Object.assign(s.age.results,{reedbank:{charter:'school'},forge:{masterwork:true},survey:{hamlet:true},order:{},jobTess:{hero:'tess'}});
  for(const h of ['rue','noll','fen','sol'])assert.ok(hire(s,h));
  s.company.teams[river]=['tess','pip'];
  if(age>1)s.company.teams[rail]=['orin','fen'];
  s.board.service.operations={posts:{home:'training'},squads:{}};
  return s;
}

test('The training bench can redirect one class place across all chapters, within the existing subject and seat caps',()=>{
  for(const age of [1,2,3]){
    const s=town(age);
    if(age===3){
      s.age.results.cJunction={stop:'market'};
      s.company.posting={crewRail:'crossing'};
      s.board.service.operations.posts.crossing='training';
      assert.ok(trainingDuty(s,rail));
    }
    onField(s,'mara','timber');
    onField(s,'tess','timber');
    onField(s,'pip','ore');
    onField(s,'orin','rescue');
    onField(s,'rue','repair');
    const before=structuredClone(s);
    const lessons=fieldTraining(s,'mara','timber').lessons;
    assert.equal(lessons.length,age);
    assert.deepEqual(lessons[0],age===1?['noll','tess','timber']:['noll','pip','ore']);
    assert.ok(lessons.slice(1).every(([,m,k])=>m==='mara'&&k==='timber'));
    assert.deepEqual(s,before);
    trainField(s,'mara','timber',false);
    assert.deepEqual(lastClass(s),lessons);
    assert.ok(firstOuting(s,lessons[0][0],lessons[0][2]));
    for(const key of ['teams','bonds','pupil'])assert.deepEqual(s.company[key],before.company[key]);
    for(const key of ['flour','timber','ore','works','seed'])assert.deepEqual(s[key],before[key]);
    assert.deepEqual(s.board.xp,before.board.xp);
  }
});

test('Overrides and absent trainers leave the ordinary lesson plan alone',()=>{
  const s=town(2),ops=s.board.service.operations;
  onField(s,'mara','timber');
  onField(s,'tess','ore');
  const normal=()=>mentoringPlan({...s,board:{...s.board,service:{}}},'timber',['mara']);
  const plan=()=>mentoringPlan(s,'timber',['mara']);
  assert.notDeepEqual(plan(),normal());
  ops.squads[river]='reserve';
  assert.equal(trainingDuty(s,river),false);
  assert.deepEqual(plan(),normal());
  ops.posts.home='community';ops.squads[river]='training';
  assert.equal(trainingDuty(s,river),true);
  delete ops.posts.home;
  assert.equal(trainingDuty(s,river),false);
  assert.deepEqual(plan(),normal());
  ops.posts.home='training';
  s.board.run={hero:'pip'};
  assert.equal(trainingDuty(s,river),false);
  assert.deepEqual(plan(),normal());
  s.board.run=null;
  s.company.teams[river]=['tess'];
  assert.equal(trainingDuty(s,river),false);
  assert.deepEqual(plan(),normal());
});

test('Captain and Master keep their places. A separate teaching squad can use the final seat on standing duty',()=>{
  const s=town();
  onField(s,'tess','timber');
  onField(s,'mara','survey');
  onField(s,'orin','ore');
  assert.ok(signSchool(s,'mara','storm'));
  assert.ok(appoint(s,river,'mara'));
  const party=seats(s,river),order=['rue','tess','timber'];
  const lessons=mentoringPlan(s,'timber',party,true,order);
  assert.deepEqual(lessons,[order,['noll','mara','survey'],['sol','orin','ore']]);
  assert.equal(lessons[0],order);
  assert.equal(new Set(lessons.map(([p])=>p)).size,3);
  const other=standingLessons(s,'timber',river);
  assert.ok(other.some(([,t,k])=>t==='orin'&&k==='ore'));
  assert.deepEqual(lastClass(s),[]);
  teachRecruits(s,lessons);
  assert.ok(firstOuting(s,'sol','ore'));
});

test('Training favors the proven chapter teacher and never treats a returning squad as the home tutor',()=>{
  const s=town();
  onField(s,'tess','survey');
  onField(s,'mara','survey');
  onField(s,'orin','timber');
  assert.ok(signSchool(s,'mara','storm'));
  assert.ok(directChapter(s,'home','master','mara'));
  assert.ok(directChapter(s,'home','focus','survey'));
  s.board.service.operations.squads[rail]='reserve';
  assert.deepEqual(mentoringPlan(s,'timber',['orin'])[0],['rue','mara','survey']);
  s.board.away={hero:'mara'};
  assert.deepEqual(mentoringPlan(s,'timber',['orin'])[0],['rue','tess','survey']);
  s.board.away=null;
  const plan=()=>mentoringPlan(s,'timber',seats(s,river));
  const returning=plan();
  delete s.board.service.operations;
  assert.deepEqual(returning,plan());
});
