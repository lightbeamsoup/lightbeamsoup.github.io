import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,plan,dedicate} from './board.js';
import {bonusPreview} from './bonus-preview.js';
import {projects} from './projects.js';
import {routes,inspect,trace,visit,settleAtlas} from './atlas.js';
import {choosePath,onField} from './company.js';

const now=Date.UTC(2026,4,13);
function town(){
  const s=fresh(now,19);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',
    taught:true,second:true,hauled:true,tunnel:true,power:true,third:true});
  prepareBoard(s,now);
  return s;
}
function ready(s,p){
  s.board.week={id:p.id,since:'2026-05-11',done:p.steps.map(t=>t.kind),closed:false};
}
function compare(s,id,opts={}){
  const copy=structuredClone(s);
  const view=bonusPreview(s,id,{now,...opts});
  assert.deepEqual(s,copy);
  return view;
}

test('All civic dedications preview the actual first dispatch, led trail and separate tip without spending them',()=>{
  for(const p of projects){
    const s=town();
    if(p.age>=2)s.car='people';
    if(p.age===3)s.age.results.exchange={};
    ready(s,p);
    const key='choose-'+p.choices[0].id;
    s.board.week.done.pop();
    assert.equal(compare(s,key),null);
    ready(s,p);
    s.board.tip=s.board.favor=true;
    const view=compare(s,key,{leader:'patrol'});
    assert.equal(view.chosen,'patrol');
    assert.doesNotMatch(view.intro,/points|stamina|%/);
    assert.deepEqual(view.options.map(o=>o.cue),p.choices.map(c=>c.detail));
    assert.equal(view.options.length,p.choices.length);
    for(const {id,bonus:k} of p.choices){
      const after=structuredClone(s);
      assert.ok(dedicate(after,id,now));
      const {changes:[stat]}=view.options.find(o=>o.id==='choose-'+id);
      const odds=atlas=>[s,after].map(t=>plan(t,k,'patrol',false,now,atlas).odds);
      assert.deepEqual([stat.before,stat.after],odds(true));
      assert.deepEqual(stat.tip,odds(false));
      assert.equal(stat.points,10);
      assert.deepEqual(stat.stamina,[3,4]);
      assert.equal(compare(after,key),null);
      ready(after,p);
      assert.equal(compare(after,key),null);
    }
  }
});

test('A repeated civic bonus names its source and adds neither stamina nor search points',()=>{
  const s=town();
  ready(s,projects[0]);
  s.board.built.watch='readers';
  const {options}=compare(s,'choose-public',{leader:'missing'});
  const {extra,cue,changes:[same]}=options.find(o=>o.id==='choose-public');
  assert.match(extra,/River readers/);
  assert.match(cue,/Already supported by River readers/);
  assert.doesNotMatch(cue,/points|stamina|%/);
  assert.equal(same.before,same.after);
  assert.equal(same.points,0);
  assert.deepEqual(same.stamina,[3,3]);
  assert.ok(options.some(o=>o.changes[0].points===10));
});

test('A tip can already be at the ceiling while the same bonus still helps other searches',()=>{
  const s=town();
  s.car='people';
  Object.assign(s.age.results,{forge:{tool:'lens'},survey:{},gear:{drive:'torque'},pass:{}});
  s.age.skills.pip='track';
  s.borough.square='green';
  s.life.family.atlas='survey';
  s.board.tip=true;s.board.tools=['lamp'];s.board.tool='lamp';
  assert.ok(choosePath(s,'pip','print'));
  onField(s,'pip','survey');
  ready(s,projects.find(p=>p.id==='wire'));
  const {options}=compare(s,'choose-dispatch',{leader:'pip'});
  const {changes:[stat]}=options.find(o=>o.id==='choose-dispatch');
  assert.equal(stat.after,95);
  assert.ok(stat.before<95&&stat.after-stat.before<stat.points);
  assert.deepEqual(stat.tip,[95,95]);
});

test('All first visits and returns isolate the permanent job bonus from shared Atlas credit',()=>{
  for(const r of routes)for(const choice of [0,1]){
    const s=town();
    for(const focus of [r.id,r.again]){
      if(focus===r.again)s.car='people';
      for(const i of [0,1])assert.ok(inspect(s,focus,i));
      const opts={focus,leader:'mara'};
      const view=compare(s,'at-set-0',opts);
      assert.equal(view.options.length,2);
      assert.doesNotMatch(view.intro,/Age II|[+]5|priority/);
      assert.match(view.intro,/same evidence/);
      for(const o of view.options)assert.doesNotMatch(o.cue,/[+]5|search points/);
      for(const i of [0,1]){
        const k=focus===r.again?visit(s,focus).kind:i?r.next:r.kind;
        const a=structuredClone(s);
        assert.ok(settleAtlas(a,focus,i));
        const {changes:[stat]}=view.options[i];
        assert.equal(stat.points,5);
        assert.deepEqual([stat.before,stat.after],[s,a].map(t=>plan(t,k,'mara',false,now,true).odds));
        assert.equal(compare(a,'at-set-0',opts),null);
      }
      assert.ok(settleAtlas(s,focus,choice));
    }
  }
});

test('One open approach never reveals the other ending. A supported job explains its zero gain',()=>{
  const s=town(),focus='ring';
  s.borough.square='green';
  const i=visit(s,focus).ways.findIndex(w=>w.via);
  assert.ok(inspect(s,focus,i));
  assert.equal(compare(s,'at-set-'+i,{focus}),null);
  assert.ok(trace(s,focus));
  const view=compare(s,'at-set-'+i,{focus});
  assert.equal(view.options.length,1);
  assert.match(view.intro,/other clue for free/);
  assert.equal(compare(s,'at-set-'+(1-i),{focus}),null);
  assert.ok(inspect(s,focus,1-i));
  const {options}=compare(s,'at-set-0',{focus});
  assert.match(options[0].extra,/Willow surveyors/);
  assert.deepEqual(options.map(o=>o.changes[0].points),[0,5]);
});
