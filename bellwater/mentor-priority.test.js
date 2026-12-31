import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {roster} from './guild.js';
import {appoint,signSchool,graduates,hasLegacy} from './mastery.js';
import {standingLessons} from './crew-orders.js';
import {commissions} from './industry.js';
import {hire,firstOuting,onField,readCompany,recorded} from './company.js';
import {captainFor} from './doctrines.js';
import {fieldTraining,trainField} from './field-training.js';
import {lastClass,mentoringPlan,nextLesson,teachRecruits} from './mentoring.js';
import {readBoard} from './board.js';

function town(...pupils){
  const s=fresh(Date.UTC(2026,5,12),19);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',second:true,tunnel:true,
    leader:'self',power:true,car:'freight',board:readBoard()});
  Object.assign(s.age.results,{order:{},reedbank:{charter:'school'},forge:{masterwork:true},
    survey:{hamlet:true},jobTess:{hero:'tess'}});
  for(const pupil of pupils)assert.ok(hire(s,pupil));
  for(const h of ['mara','tess'])onField(s,h,'timber');
  return s;
}

test('Level 6 breaks teacher ties on an old town without changing pupils, jobs, or XP',()=>{
  const s=town('rue','noll','sol');
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
  const rows=mentoringPlan(s,'timber',['mara']);
  assert.equal(roster(s).tess.level,5);
  assert.deepEqual(rows,[['rue','mara','timber'],['noll','mara','timber']]);
  s.age.results.seam={};
  const before=structuredClone(s);
  assert.equal(roster(s).tess.level,6);
  assert.equal(roster(s).mara.level,5);
  const lessons=rows.map(([h,,k])=>[h,'tess',k]);
  assert.deepEqual(fieldTraining(s,'mara','timber').lessons,lessons);
  assert.match(nextLesson(s,'rue'),/Woodcutting with Tess/);
  assert.match(nextLesson(s,'sol'),/In line.*with Tess/);
  assert.deepEqual(s,before);
  trainField(s,'mara','timber',false);
  assert.deepEqual(lastClass(s),lessons);
  assert.deepEqual(s.board.xp,before.board.xp);
  assert.deepEqual(s.company.bonds,before.company.bonds);
  assert.deepEqual(recorded(s.company.fields.sol),[]);
});

const crew='crewRiver';
function school(){
  const s=town('rue','noll','sol','fen');
  for(const id of Object.keys(commissions))s.age.results[id]={};
  s.company.teams[crew]=['tess','pip'];
  onField(s,'mara','survey');
  assert.ok(signSchool(s,'mara','storm'));
  assert.ok(appoint(s,crew,'mara'));
  return s;
}

test('One Master class uses a regular slot, targets the reserve and honors a captain’s first lesson',()=>{
  const s=school();
  s.company.teams[crew]=['mara','tess'];
  s.company.teams.crewRail=['rue','noll'];
  s.board.away={hero:crew};
  const captain=['sol','tess','timber'];
  const before=structuredClone(s);
  const preview=fieldTraining(s,crew,'timber',captain);
  assert.deepEqual(s,before);
  assert.equal(preview.lessons.length,3);
  assert.equal(preview.lessons[0],captain);
  assert.deepEqual(preview.lessons[1],['fen','mara','survey']);
  assert.equal(new Set(preview.lessons.map(row=>row[0])).size,3);
  const {training,story}=trainField(s,crew,'timber',false,captain);
  assert.match(story,/Mara → Fen · Survey/);
  assert.deepEqual(training,preview);
  assert.deepEqual(lastClass(s),preview.lessons);
  assert.deepEqual(s.board.xp,before.board.xp);
  assert.deepEqual(recorded(s.company.fields.fen),['survey']);
  assert.equal(firstOuting(s,'fen','survey'),true);
  assert.equal(s.company.bonds.relay,undefined);
  assert.deepEqual(graduates(s,'mara'),['fen']);
  teachRecruits(s,[['fen','tess','timber']]);
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
  assert.deepEqual(graduates(s,'mara'),['fen']);
  assert.equal(firstOuting(s,'fen','survey'),true);
});

test('The school follows its actual crew. A returning discipline comes first and an unavailable one is skipped',()=>{
  const s=school();
  assert.deepEqual(standingLessons(s,'timber',crew)[0],['rue','mara','survey']);
  assert.ok(mentoringPlan(s,'timber',['tess']).every(row=>row[2]==='timber'));
  const saved=structuredClone(s);
  delete saved.age.results.exchange;
  assert.ok(standingLessons(saved,'timber',crew).every(row=>row[2]==='timber'));
  onField(s,'mara','rescue');
  assert.deepEqual(fieldTraining(s,crew,'rescue').lessons[0],['sol','mara','rescue']);
  s.company.teams.crewRail=['mara','orin'];
  s.board.run={hero:'crewRail'};
  assert.ok(fieldTraining(s,crew,'timber').lessons.every(row=>row[2]==='timber'));
  s.board.run=null;
  assert.equal(fieldTraining(s,crew,'timber').lessons[0][1],'mara');
});

test('A teacher recorded before schools existed stays credited after another teacher signs',()=>{
  const s=school();
  teachRecruits(s,[['rue','mara','survey']]);
  delete s.company.students;
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
  assert.deepEqual(graduates(s,'mara'),['rue']);
  teachRecruits(s,[['rue','tess','timber']]);
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
  assert.deepEqual(lastClass(s),[['rue','tess','timber']]);
  assert.deepEqual(graduates(s,'mara'),['rue']);
  assert.equal(firstOuting(s,'rue','survey'),true);
});

test('Only Legacy reserves a slot for a graduate to cover a busy Master, using a known discipline',()=>{
  const s=school();
  s.board.away={hero:'mara'};
  onField(s,'rue','survey');
  assert.equal(hasLegacy(s,'mara'),false);
  assert.ok(fieldTraining(s,crew,'timber').lessons.every(row=>row[2]==='timber'));
  Object.assign(s.age.results,{cJunction:{},cRide:{}});
  assert.equal(hasLegacy(s,'mara'),true);
  const rows=fieldTraining(s,crew,'timber').lessons;
  assert.deepEqual(rows[0],['noll','rue','survey']);
  assert.equal(rows.length,3);
  s.board.run={hero:'crewRail'};
  s.company.teams.crewRail=['rue','orin'];
  assert.ok(fieldTraining(s,crew,'timber').lessons.every(row=>row[2]==='timber'));
});
