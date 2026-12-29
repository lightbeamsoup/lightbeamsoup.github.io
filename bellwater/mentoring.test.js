import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {arrange,crewPlan,hire,jobs,lesson,onField,readCompany,recorded} from './company.js';
import {atlasSearch,dispatch,lastField,leave,packBoard,prepareBoard,readBoard,report,routineReady,setRoutine,step,trainingOffer} from './board.js';
import {actions} from './wisp.js';
import {fieldTraining} from './field-training.js';
import {trainingPanel,trainingSummary} from './training-ui.js';
import {lastClass,mentoringPlan,nextLesson} from './mentoring.js';

const now=Date.UTC(2026,5,3,10),team='crewRiver';
function town(age,...recruits){
  const s=fresh(now,31);
  s.almanac.zone='UTC';
  s.taught=true;
  s.age.results.reedbank={};
  if(age>1){
    Object.assign(s,{wheel:'oak',machine:'saw',car:'people'});
    Object.assign(s.age.results,{apprentice:{},seam:{},pass:{}});
  }
  if(age>2)s.age.results.exchange={};
  prepareBoard(s,now);
  s.board.day.offers=['repair','survey','timber'];
  for(const h of recruits)assert.ok(hire(s,h));
  return s;
}
const practice=(s,h)=>recorded(s.company.fields[h]);
const reload=s=>{
  s.board=readBoard(JSON.parse(JSON.stringify(s.board.run?packBoard(s.board):s.board)));
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
};

test('A real return creates a teacher. Further Wisp work mentors reserves once, without touching seats, XP or memories',()=>{
  const s=town(1,'noll','rue');
  assert.deepEqual(lastClass(s),[]);
  assert.match(nextLesson(s,'rue'),/No free mentor/);
  assert.ok(leave(s,'timber','mara',false,now));
  while(s.board.run)assert.ok(step(s,actions(s.board.run).find(o=>!o.disabled).id,now));
  assert.deepEqual(lastClass(s),[]);
  assert.match(nextLesson(s,'rue'),/Woodcutting with Mara/);
  const before=structuredClone(s),preview=fieldTraining(s,'mara','timber');
  assert.deepEqual(s,before);
  assert.deepEqual(preview.lessons,[['rue','mara','timber']]);
  assert.match(trainingPanel(preview,String),/Automatic lessons.*Mara → Rue · Woodcutting/);
  // Reopen the request as if on another day. A failed clue roll still completes a daily outing.
  s.board.day.done=[];
  assert.ok(dispatch(s,'timber','mara',false,now));
  assert.deepEqual(lastClass(s),[]);
  s.board.away.roll=100;
  const receipt=report(s,now);
  assert.deepEqual(receipt.training,preview);
  assert.match(trainingPanel(receipt.training,String,'earned'),/At the guildhall.*Mara → Rue/);
  assert.deepEqual(lastClass(s),preview.lessons);
  assert.deepEqual(s.company.teams,before.company.teams);
  assert.deepEqual(s.company.bonds,{});
  assert.deepEqual(s.board.xp,before.board.xp);
  assert.equal(s.company.fields.rue,1);
  assert.equal(s.company.fields.noll,undefined);
  reload(s);
  assert.equal(report(s,now),false);
  assert.deepEqual(lastClass(s),preview.lessons);
  assert.deepEqual(lastField(s).training,preview);
  assert.ok(arrange(s,team,'rue','add'));
  assert.ok(arrange(s,team,'noll','add'));
  assert.ok(crewPlan(s,team,'survey').factors.some(([key,value])=>key==='Practice'&&value===2));
});

test('Practice grows across the six jobs with 1/2/3 places and 0/1/2 alternative lessons on familiar work',()=>{
  const recruits=['rue','noll','sol','fen'];
  for(const age of [1,2,3]){
    const s=town(age,...recruits);
    for(const k of jobs)onField(s,'mara',k);
    const first=atlasSearch(s,'mara','timber');
    assert.equal(first.lessons.length,age);
    assert.ok(first.lessons.every(([,t,k])=>t==='mara'&&k==='timber'));
    assert.match(trainingSummary(first),/Mentoring · Mara → Rue/);
    for(const h of recruits)onField(s,h,'timber');
    const spare=atlasSearch(s,'mara','timber');
    assert.equal(spare.lessons?.length||0,age-1);
    assert.equal(new Set(spare.lessons?.map(([h])=>h)).size,age-1);
    for(let i=0;i<24;i++)atlasSearch(s,'mara','timber');
    for(const h of recruits)assert.deepEqual(practice(s,h),age>1?jobs:['timber']);
    if(age===1)for(const k of jobs)for(let i=0;i<4;i++)atlasSearch(s,'mara',k);
    for(const h of recruits)assert.equal(s.company.fields[h],63);
    assert.match(nextLesson(s,'rue'),/All six/);
    for(const h of recruits.slice(0,2))arrange(s,team,h,'add');
    assert.ok(crewPlan(s,team,'timber').factors.some(([key,value])=>key==='Practice'&&value===12));
    const snapshot=structuredClone(s.company);
    assert.equal(atlasSearch(s,'mara','survey').lessons,undefined);
    reload(s);
    assert.deepEqual(s.company,snapshot);
  }
});

test('A trained reserve can teach, while a busy mentor, busy pupil, patrol, cancellation and failed recovery give no credit',()=>{
  const s=town(1,'rue','noll','sol');
  onField(s,'rue','survey');
  assert.ok(arrange(s,team,'rue','add'));
  assert.ok(arrange(s,team,'noll','add'));
  assert.ok(leave(s,'timber',team,false,now));
  assert.deepEqual(mentoringPlan(s,'survey',['mara']),[]);
  onField(s,'tess','survey');
  assert.deepEqual(mentoringPlan(s,'survey',['mara']),[['sol','tess','survey']]);
  assert.match(nextLesson(s,'noll'),/resume/);
  s.board.run=null;
  assert.ok(arrange(s,team,'rue','drop'));
  const before=structuredClone(s.company);
  assert.ok(leave(s,'survey','patrol',false,now));
  while(s.board.run)assert.ok(step(s,actions(s.board.run).find(o=>!o.disabled).id,now));
  s.board.lead=0;
  assert.ok(dispatch(s,'survey','mara',true,now));
  s.board.away.roll=100;
  assert.equal(report(s,now).training,null);
  assert.deepEqual(s.company,before);
  s.board.away={hero:'tess'};
  assert.deepEqual(atlasSearch(s,'mara','survey').lessons,[['noll','rue','survey']]);
});

test('An eligible standing order creates one class per matched daily request, even after refresh and reassignment',()=>{
  const s=town(2,'rue','noll','fen','jo');
  onField(s,'tess','repair');
  onField(s,'mara','survey');
  for(const h of ['jo','fen'])assert.ok(arrange(s,team,h,'add'));
  assert.ok(lesson(s,'tess')&&lesson(s,'bearing'));
  s.landing='mill';
  s.board.best['1-repair']=4;
  const before=structuredClone(s.board.xp);
  assert.ok(routineReady(s,team,'repair'));
  const preview=mentoringPlan(s,'repair',['jo','fen'],true);
  assert.ok(setRoutine(s,team,'repair',now));
  assert.deepEqual(lastClass(s),preview);
  assert.ok(!routineReady(s,team,'repair'));
  assert.deepEqual(lastClass(s),[['jo','tess','repair'],['rue','tess','repair']]);
  assert.equal(s.company.pupil.stage,'try');
  assert.equal(s.company.fields.fen,undefined);
  assert.deepEqual(s.company.bonds,{});
  assert.deepEqual(s.board.xp,before);
  assert.deepEqual(s.board.day.done,['repair']);
  assert.match(s.board.log[0],/standing order.*Mentoring · Tess → Jo · Repair/);
  reload(s);
  const after=structuredClone(s.company);
  assert.equal(prepareBoard(s,now),false);
  assert.ok(setRoutine(s,null,null,now)&&setRoutine(s,team,'repair',now));
  assert.deepEqual(s.company,after);
  s.board.day.done=[];
  assert.ok(prepareBoard(s,now));
  assert.deepEqual(lastClass(s),[['noll','jo','repair'],['fen','jo','repair']]);
  assert.equal(s.company.pupil.stage,'try');
  assert.deepEqual(s.company.bonds,{});
  assert.equal(prepareBoard(s,now),false);
});

test('Older towns start with their actual practice. Corrupt or stale lesson notes never create new practice',()=>{
  const s=town(3,'rue','noll');
  onField(s,'mara','timber');
  reload(s);
  assert.deepEqual(lastClass(s),[]);
  const bad=readCompany({...s.company,mentors:{rue:['mara','timber'],noll:['mara','ore']},latest:['rue','noll','tess']});
  assert.deepEqual(bad,s.company);
  assert.ok(dispatch(s,'timber','mara',false,now));
  report(s,now);
  assert.equal(lastClass(s).length,2);
  s.company.mentors={noll:['noll','timber'],rue:['noll','invalid']};
  s.board.review.training.lessons=[['mara','noll','timber'],['noll','noll','timber'],['rue','bad','timber']];
  reload(s);
  assert.equal(lastField(s).training.lessons,undefined);
  assert.deepEqual(lastClass(s),[]);
  assert.deepEqual(practice(s,'noll'),['timber']);
});

test('Mentored practice grants full crew points but preserves the first real outing for coaching. Old direct marks stay spent',()=>{
  const s=town(2,'rue','noll');
  onField(s,'mara','timber');
  onField(s,'mara','repair');
  onField(s,'noll','survey');
  reload(s);
  atlasSearch(s,'mara','timber');
  atlasSearch(s,'mara','repair');
  reload(s);
  for(const h of ['rue','noll'])assert.ok(arrange(s,team,h,'add'));
  assert.equal(s.company.atHome.noll,33);
  assert.equal(trainingOffer(s,'survey',team),null);
  assert.equal(fieldTraining(s,team,'timber').bonus,0);
  s.flour=20;
  assert.deepEqual(trainingOffer(s,'timber',team).trainees,[{id:'noll',skill:'mend'}]);
  assert.ok(leave(s,'timber',team,false,now,'noll'));
  reload(s);
  assert.equal(s.company.atHome.noll,33);
  while(s.board.run)assert.ok(step(s,actions(s.board.run).find(o=>!o.disabled).id,now));
  reload(s);
  assert.equal(trainingOffer(s,'timber',team),null);
  assert.ok(trainingOffer(s,'repair',team));
  assert.equal(s.company.atHome.noll,32);
  assert.equal(s.company.bonds.lunch,1);
  atlasSearch(s,team,'repair');
  assert.equal(s.company.atHome,undefined);
  assert.equal(trainingOffer(s,'repair',team),null);
  reload(s);
  assert.deepEqual(practice(s,'noll'),['timber','survey','repair']);
  assert.equal(trainingOffer(s,'timber',team),null);
});
