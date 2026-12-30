import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {plan,prepareBoard} from './board.js';
import {
  arrange,career,choosePair,choosePath,crewPlan,founders,heroPlan,hire,lesson,onField,pairs,skillFor
} from './company.js';
import {guildForks} from './guild-forks.js';

const river='crewRiver',rail='crewRail';
function town(){
  const s=fresh(0,1);
  Object.assign(s,{wheel:'oak',machine:'saw',ending:'keeper',second:true,orin:true,taught:true,car:'people'});
  s.age.results.apprentice={};
  prepareBoard(s,s.at);
  return s;
}
function seat(s,team,...ids){
  for(const id of ids)assert.ok(arrange(s,team,id,'add'));
}
function preview(s,id){
  const copy=structuredClone(s);
  const view=guildForks(s,id);
  assert.deepEqual(s,copy);
  assert.ok(view?.options.find(o=>o.id===id));
  return view;
}

test('Every craft previews the matching founder and crew with practice and milestones checked separately',()=>{
  for(const h of founders){
    const s=town();
    seat(s,river,h,h==='mara'?'tess':'mara');
    const {branches,chapter}=career(s,h);
    delete s.age.results[chapter];
    onField(s,h,branches[0][2]);
    const id='co-path-'+h+'-'+branches[0][0];
    const {options}=preview(s,id);
    assert.equal(options.length,2);
    for(const [i,o] of options.entries()){
      assert.ok(o.cue.includes(branches[i][3]));
      assert.ok(!o.cue.includes(branches[i][4]));
      assert.doesNotMatch(o.cue,/Age II|[+]\d|points/);
    }
    assert.doesNotMatch(options[0].extra,/practice /);
    assert.match(options[1].extra,/practice /);
    for(const o of options){
      assert.match(o.detail,/\+6/);
      assert.match(o.extra,/Age II/);
    }
    s.age.results[chapter]={};
    const next=preview(s,id);
    for(const [i,o] of next.options.entries()){
      const [key,,kind]=branches[i];
      const applied=structuredClone(s);
      assert.ok(choosePath(applied,h,key));
      assert.deepEqual(o.after,applied);
      assert.deepEqual(o.stats,[{kind,leader:h},{kind,leader:river}]);
      assert.equal(heroPlan(applied,h,kind).odds,i===0?10:6);
      assert.match(o.detail,i===0?/\+10/:/\+6/);
      assert.doesNotMatch(o.extra,/Age II/);
      assert.equal(guildForks(applied,id),null);
    }
  }
});

test('A trained craft on the same crew can absorb the entire new bonus',()=>{
  const s=town();
  seat(s,river,'mara','pip');
  onField(s,river,'survey');
  s.age.results.pass={};
  assert.ok(choosePath(s,'pip','print'));
  const o=preview(s,'co-path-mara-trace').options[0];
  assert.equal(crewPlan(o.after,river,'survey').odds,crewPlan(s,river,'survey').odds);
  assert.ok(plan(o.after,'survey','mara').points>plan(s,'survey','mara').points);
  s.board.away={hero:river};
  assert.equal(guildForks(s,o.id),null);
});

test('Pairs only predict matching assignments with both partners on the same crew',()=>{
  for(const [key,p] of Object.entries(pairs)){
    const s=town();
    for(const h of p.ids)if(!founders.includes(h))assert.ok(hire(s,h));
    seat(s,river,...p.ids);
    const id='co-pair-'+key+'-'+p.choices[0][0];
    assert.equal(guildForks(s,id),null);
    for(const k of ['survey','timber'])onField(s,river,k);
    for(const o of preview(s,id).options){
      const kind=o.id.split('-').at(-1);
      const applied=structuredClone(s);
      assert.ok(choosePair(applied,key,kind));
      assert.deepEqual(o.after,applied);
      assert.deepEqual(o.stats,[{kind,leader:river}]);
      assert.equal(plan(applied,kind,river).points-plan(s,kind,river).points,8);
      assert.equal(guildForks(applied,id),null);
    }
    assert.ok(arrange(s,river,p.ids[0],'drop'));
    seat(s,rail,p.ids[0]);
    const separated=preview(s,id);
    assert.match(separated.note,/same crew/);
    for(const o of separated.options)assert.deepEqual(o.stats,[]);
  }
});

test('The second pair for the same job shows the actual overlap before committing',()=>{
  const s=town();
  for(const h of ['fen','jo'])assert.ok(hire(s,h));
  seat(s,river,'mara','tess','fen','jo');
  for(const k of ['survey','timber'])onField(s,river,k);
  assert.ok(choosePair(s,'steel','repair'));
  const [shared,other]=preview(s,'co-pair-relay-repair').options;
  assert.match(shared.extra,/Sound and steel/);
  assert.equal(crewPlan(shared.after,river,'repair').odds,crewPlan(s,river,'repair').odds);
  assert.equal(other.extra,'');
});

test('Fen’s mentor determines a future skill. Signature previews the real signed repair crew',()=>{
  const s=town();
  assert.equal(guildForks(s,'co-lesson-mara'),null);
  assert.ok(hire(s,'fen'));
  s.board.away={hero:'mara'};
  assert.ok(preview(s,'co-lesson-tess').options[0].disabled);
  assert.equal(guildForks(s,'co-lesson-mara'),null);
  s.board.away=null;
  const {options}=preview(s,'co-lesson-tess');
  for(const o of options){
    const mentor=o.id.split('-').at(-1);
    assert.equal(o.after.company.pupil.stage,'observe');
    assert.equal(skillFor(o.after,'fen'),'insulate');
    assert.equal(guildForks(o.after,'co-lesson-mara'),null);
    assert.equal(guildForks(o.after,'co-lesson-sign'),null);
    const progress=o.after;
    seat(progress,rail,'fen',mentor);
    assert.ok(lesson(progress,'bearing'));
    onField(progress,rail,'repair');
    assert.ok(lesson(progress,'belt'));
    const signed=preview(progress,'co-lesson-sign').options[0];
    assert.deepEqual(signed.stats,[{kind:'repair',leader:rail}]);
    assert.equal(crewPlan(signed.after,rail,'repair').odds,crewPlan(progress,rail,'repair').odds+8);
    assert.equal(skillFor(signed.after,'fen'),mentor==='tess'?'start':'track');
    assert.equal(guildForks(signed.after,'co-lesson-sign'),null);
  }
});

test('An unseated Age I founder needs no expedition crew to preview a craft',()=>{
  const s=fresh(0,2);
  prepareBoard(s,s.at);
  const id='co-path-mara-trace';
  assert.equal(guildForks(s,id),null);
  s.wheel='oak';
  assert.deepEqual(preview(s,id).options[0].stats,[{kind:'survey',leader:'mara'}]);
  for(const unknown of ['co-lesson-bearing','choose-mara','co-pair-bogus-repair','co-path-mara-gauge'])
    assert.equal(guildForks(s,unknown),null);
});
