import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move} from './campaign.js';
import {route} from './industry.js';
import {connectionIds} from './connection.js';
import {readBoard,prepareBoard} from './board.js';
import {jobs,people,crewIds,seats,hire,arrange,onField,readCompany} from './company.js';
import {signSchool,appoint,hasLegacy} from './mastery.js';
import {teachRecruits} from './mentoring.js';
import {houses} from './guild-charters.js';
import {postSquad} from './guild-command.js';
import {methods,readMethods,methodRecord,methodCover,graduateCover,teachMethod,signMethod,firstMethod,
  teacherPresent,teachingTeams,demonstration} from './methods.js';
import {lessonText} from './methods-lessons.js';
import {methodsPages} from './methods-ui.js';

const now=Date.UTC(2026,6,1,9),river='crewRiver',rail='crewRail',post='crewPost';
const copy=structuredClone;
const ui={heading:(...args)=>args.join(' '),tag:String,esc:String,small:String,para:String,
  btn:(id,t,d)=>id+' '+t+' '+(d||'')+' ',cols:(a,b)=>a+b};
function town(stop='cStation'){
  const s=fresh(now,98);
  for(const k of 'oak loaves keeper saw work mill teach cast haul send-pip power ring people'.split(' '))
    assert.ok(move(s,k,now));
  s.almanac.zone='UTC';
  for(const key of ['reedbank','forge','survey',...route,...connectionIds]){
    s.age.results[key]={};
    if(key===stop)break;
  }
  prepareBoard(s,now);
  for(const h of Object.keys(people))hire(s,h);
  for(const [i,team] of crewIds(s).entries()){
    for(const h of s.company.enlisted.slice(2*i,2*i+2))assert.ok(arrange(s,team,h,'add'));
  }
  for(const h of s.company.enlisted)s.company.fields[h]=63;
  return s;
}
function certify(s,h,k){
  const first=teachingTeams(s,h,k).find(r=>!r.reason);
  assert.ok(teachMethod(s,h,k,first.team,first.member));
  const second=teachingTeams(s,h,k,true).find(r=>!r.reason);
  assert.ok(signMethod(s,h,k,second.team,second.member,now));
  return methodRecord(s,h);
}

test('Every chapter exercise leaves early towns, the economy, progression and real trips alone',()=>{
  const pages=methodsPages(ui);
  for(const era of [fresh(now),town('pass')]){
    const before=copy(era);
    assert.equal(pages.select(era,'methods'),null);
    assert.equal(teachMethod(era,'home','repair',river,'rue'),false);
    assert.deepEqual(era,before);
  }
  for(const h of houses)for(const k of jobs){
    const s=town();
    const select=id=>pages.select(s,id);
    const render=()=>pages.views.methodsLesson(s);
    const lesson=lessonText(s,h,k);
    const before=copy(s);
    assert.equal(select('methods'),'methods');
    assert.match(pages.views.methods(s),/Chapter methods/);
    assert.equal(select('methods-'+h+'-'+k),'methodsLesson');
    const first=teachingTeams(s,h,k).find(r=>!r.reason);
    assert.ok(render().includes('method-begin-'+first.team));
    for(const phase of ['teach','trial']){
      const acting=phase==='teach'?first:teachingTeams(s,h,k,true).find(r=>!r.reason);
      const start=phase==='teach'?'method-begin-':'method-trial-';
      const finish=phase==='teach'?'method-save-teach':'method-save-sign';
      assert.ok(render().includes(start+acting.team));
      assert.ok(select(start+acting.team));
      assert.equal(select(finish),null);
      assert.ok(select('method-answer-'+(1-lesson[phase][3])));
      assert.match(render(),/Try again/);
      assert.equal(select(finish),null);
      assert.ok(select('method-answer-'+lesson[phase][3]));
      assert.ok(render().includes(finish));
      const back=pages.snapshot();
      select('methods');
      back();
      assert.ok(render().includes(finish));
      if(phase==='teach')assert.deepEqual(s,before);
      assert.ok(select(finish));
      assert.equal(select(finish),null);
      assert.doesNotMatch(render(),/undefined|NaN|\[object Object\]/);
    }
    assert.ok(render().includes('Signed · '+methods[k]));
    const r=methodRecord(s,h);
    assert.equal(r.title,methods[k]);
    assert.notEqual(r.team,r.second);
    assert.deepEqual(r,firstMethod(s,h));
    assert.equal(s.board.service.watchLog[0].rows[r.second].event,'method');
    assert.ok(methodCover(s,h,k));
    assert.deepEqual(readMethods(s.board.service.operations.methods),s.board.service.operations.methods);
    delete s.board.service.operations;
    delete s.board.service.watchLog;
    assert.deepEqual(s,before);
  }
});

test('An earlier chapter can teach before the seal. An old signature survives a changed instructor, transfer and replacement',()=>{
  const s=town('cCount');
  const pupil=seats(s,post)[0],witness=seats(s,rail)[0];
  assert.ok(teachMethod(s,'crossing','rescue',post,pupil));
  assert.ok(demonstration(s,'crossing'));
  assert.equal(signMethod(s,'crossing','rescue',rail,witness),false);
  assert.equal(methodCover(s,'crossing','rescue'),null);
  s.age.results.cSignature={};
  assert.equal(signMethod(s,'crossing','rescue',post,pupil),false);
  assert.equal(signMethod(s,'crossing','repair',rail,witness),false);
  s.board.run={hero:pupil};
  assert.equal(teacherPresent(s,'crossing'),false);
  assert.equal(signMethod(s,'crossing','rescue',rail,witness),false);
  s.board.run=null;
  assert.ok(signMethod(s,'crossing','rescue',rail,witness,now));
  const original=copy(methodRecord(s,'crossing'));
  assert.ok(methodCover(s,'crossing','rescue'));
  assert.ok(postSquad(s,post,'home'));
  assert.equal(methodCover(s,'crossing','rescue'),null);
  assert.ok(postSquad(s,rail,'crossing'));
  assert.equal(methodCover(s,'crossing','rescue').member,witness);
  assert.ok(teachMethod(s,'crossing','repair',rail,witness));
  assert.deepEqual(methodRecord(s,'crossing'),original);
  assert.ok(signMethod(s,'crossing','repair',post,pupil,now));
  assert.deepEqual(firstMethod(s,'crossing'),original);
  assert.equal(methodCover(s,'crossing','rescue'),null);
  assert.equal(methodCover(s,'crossing','repair').team,rail);
  const saved=JSON.parse(JSON.stringify(s.board.service.operations.methods));
  assert.deepEqual(readMethods(saved),saved);
  assert.ok(JSON.stringify(saved).length<512);
});

test('Busy, unpracticed and reserve teams cannot fill a chapter watch. An unavailable witness cannot sign.',()=>{
  const s=town();
  const duty=certify(s,'crossing','repair');
  assert.deepEqual(methodCover(s,'crossing','repair',[post]),null);
  assert.equal(methodCover(s,'crossing','repair',new Set([duty.member])),null);
  s.board.service.operations.squads[post]='reserve';
  assert.equal(methodCover(s,'crossing','repair'),null);
  delete s.board.service.operations.squads[post];
  s.board.away={hero:post};
  assert.equal(methodCover(s,'crossing','repair'),null);
  s.board.away=null;
  for(const h of seats(s,post))delete s.company.fields[h];
  assert.equal(methodCover(s,'crossing','repair'),null);
  assert.ok(teachMethod(s,'home','rescue',river,seats(s,river)[0]));
  s.board.away={hero:rail};
  assert.equal(signMethod(s,'home','rescue',rail,seats(s,rail)[0]),false);
});

test('Legacy cover requires a relevant 40 XP Master away and a free qualified graduate for a signed duty',()=>{
  const s=town();
  s.company=readCompany({enlisted:['ida','rue','jo','fen'],
    teams:{crewRiver:['ida','rue'],crewRail:['jo','fen']}});
  s.leader=null;
  s.board.xp.pip=['survey'];
  onField(s,'pip','survey');
  teachRecruits(s,[['ida','pip','survey']]);
  onField(s,'jo','survey');
  assert.ok(signSchool(s,'pip','light'));
  assert.ok(appoint(s,river,'pip'));
  assert.ok(hasLegacy(s,'pip'));
  assert.equal(graduateCover(s,'home','survey',['pip']),null);
  certify(s,'home','survey');
  assert.equal(graduateCover(s,'home','survey'),null);
  const cover=graduateCover(s,'home','survey',['pip']);
  assert.equal(cover.founder,'pip');
  assert.equal(cover.team,null);
  assert.equal(cover.member,'ida');
  s.board.away={hero:'pip'};
  assert.equal(graduateCover(s,'home','survey').member,'ida');
  assert.equal(graduateCover(s,'home','survey',[river,rail]),null);
  assert.equal(graduateCover(s,'home','repair'),null);
  delete s.age.results.cStation;
  assert.equal(graduateCover(s,'home','survey'),null);
});

test('A partially completed demonstration and its signatures reload with the board and drop malformed input',()=>{
  const s=town();
  assert.equal(readMethods(null),undefined);
  assert.equal(readMethods({home:{draft:{team:'constructor',kind:'survey',member:'ida'}}}),undefined);
  const r=certify(s,'home','repair');
  assert.ok(teachMethod(s,'home','timber',rail,seats(s,rail)[0]));
  const state=copy(s.board.service.operations.methods);
  const malformed={home:{active:{...r,second:r.team},first:r,draft:{...r,member:'toString'}},unknown:{active:r}};
  assert.equal(readMethods(malformed),undefined);
  s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
  assert.deepEqual(s.board.service.operations.methods,state);
  assert.equal(demonstration(s,'home').kind,'timber');
  assert.equal(methodRecord(s,'home').kind,'repair');
});
