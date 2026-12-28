import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move} from './campaign.js';
import {actions} from './wisp.js';
import {inspect,settleAtlas} from './atlas.js';
import {activities,storyAction} from './activities.js';
import {upgrades} from './upgrades.js';
import {prepareBoard,deed,atlasField,dispatch,report,leave,step} from './board.js';
import {arrange,choosePath,hire,lesson,pairState,career} from './company.js';
import {activityCredit,activityTargets} from './activity-credit.js';

const now=Date.UTC(2026,5,3,9);
function town(fields={}){
  const s=Object.assign(fresh(now,5),fields);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  s.board.day.offers=['rescue','survey','timber'];
  return s;
}
function keys(s,id){
  return activityTargets(s,id).map(a=>a.key);
}
function finish(s){
  while(s.board.run){
    const a=actions(s.board.run).find(o=>!o.disabled);
    assert.ok(step(s,a.id,now));
  }
}

test('A trail names both open requests and a first shortcut, then drops all three once paid',()=>{
  const s=town(),b=s.board,prior=structuredClone(s);
  const expected=['Daily · Shore up the boat shed','Weekly · Lantern Road · Cut lamp posts','Shortcut · Cedar ravine'];
  assert.deepEqual(activityCredit(s,'ask-timber'),expected);
  assert.deepEqual(activityCredit(s,'logs'),expected);
  assert.deepEqual(s,prior);
  assert.ok(leave(s,'timber','mara',false,now));
  assert.deepEqual(activityCredit(s,'resume'),[...expected,'Woodcutting · Mara']);
  finish(s);
  assert.deepEqual(b.day.done,['timber']);
  assert.deepEqual(b.week.done,['timber']);
  assert.deepEqual(s.atlas.notes,['timber']);
  assert.deepEqual(activityCredit(s,'ask-timber'),[]);
  assert.match(activityCredit(s,'ask-survey')[0],/Extra daily/);
  b.built.road='public';
  assert.equal(keys(s,'ask-survey').includes('per-project-road'),false);
});
test('The first bell, a guild job and a workshop lesson credit their actual kinds only once',()=>{
  const s=town({wheel:'oak',orin:true});
  const before=structuredClone(s);
  assert.deepEqual(keys(s,'story-belfry'),[null,'per-project-road','per-first']);
  assert.deepEqual(keys(s,'episode-jobMara'),[null,'per-project-road','signature-charm']);
  assert.deepEqual(keys(s,'episode-copyCharm'),[]);
  assert.deepEqual(s,before);
  assert.ok(move(s,'lamp',now));
  assert.deepEqual(keys(s,'story-belfry'),[]);
  assert.deepEqual(keys(s,'episode-jobMara'),['signature-charm']);
  s.age.results.jobMara={};
  s.taught=true;
  s.board.day.offers.push('repair');
  assert.deepEqual(keys(s,'episode-jobMara'),[]);
  assert.deepEqual(keys(s,'episode-copyCharm'),[null,'recipe-charm']);
  s.age.results.copyCharm={};
  assert.deepEqual(keys(s,'episode-copyCharm'),[]);
});
test('The bank chosen for a permanent bonus can differ from the atlas job credited',()=>{
  const s=town();
  assert.deepEqual(keys(s,'at-site-ring'),[null,'per-project-road','atlas-ring','study-optics','tool-sail']);
  assert.ok(inspect(s,'ring',0));
  assert.ok(inspect(s,'ring',1));
  assert.ok(!keys(s,'ask-survey').includes('atlas-ring'));
  assert.ok(settleAtlas(s,'ring',1,(...args)=>atlasField(...args,now)));
  assert.deepEqual(s.board.day.done,['survey']);
  assert.deepEqual(s.board.week.done,['survey']);
  assert.deepEqual(keys(s,'at-site-ring'),[]);
  assert.deepEqual(keys(s,'rs-study-optics'),['study-optics','tool-sail']);
  s.research.known.push('optics');
  assert.deepEqual(keys(s,'rs-study-optics'),[]);
  s.car='people';
  assert.deepEqual(keys(s,'at-site-glass'),['atlas-glass','tool-cell']);
  s.atlas.log.ring.choice=0;
  s.board.day.offers=['repair','ore','flour'];
  assert.deepEqual(keys(s,'at-site-glass'),[null,'atlas-glass','tool-cell']);
});
test('Recovering a marked site guarantees its first tool when led. Dispatch odds stay hidden',()=>{
  const s=town(),b=s.board;
  b.lead=1;
  assert.deepEqual(keys(s,'site'),[null,'per-project-road','tool-line','atlas-yard']);
  assert.ok(dispatch(s,'timber','mara',true,now));
  b.away.roll=100;
  assert.deepEqual(keys(s,'return'),[]);
  b.away.roll=1;
  assert.deepEqual(keys(s,'return'),[]);
  assert.deepEqual(keys(s,'site'),[]);
  report(s,now);
  b.lead=1;
  assert.deepEqual(activityCredit(s,'site'),[]);
  b.lead=4;
  assert.ok(keys(s,'site').includes('patrol-line'));
  b.patterns.push('line');
  assert.ok(!keys(s,'site').includes('patrol-line'));
});
test('A first train can switch to a different project. Prior investment preserves the river step',()=>{
  for(const started of [true,false]){
    const s=town({third:true}),b=s.board;
    b.week.id='garden';b.week.done=started?['timber']:[];
    b.day.offers=['flour','survey','ore'];
    assert.deepEqual(keys(s,'episode-departure'),started?[null,'per-project-garden','per-train']:[null,'per-train']);
    assert.ok(move(s,'people',now));
    deed(s,'departure',now);
    assert.equal(b.week.done.includes('flour'),started);
    assert.equal(b.day.done.includes('flour'),true);
  }
});
test('A returning crew advances distinct wishes, pair work and a lesson without mutating the preview',()=>{
  const s=town({wheel:'oak',machine:'winch',car:'people'});
  s.age.results.forge={};
  assert.ok(hire(s,'fen'));
  assert.ok(lesson(s,'mara'));
  assert.ok(lesson(s,'bearing'));
  assert.ok(choosePath(s,'tess','gauge'));
  for(const id of ['mara','tess','fen'])assert.ok(arrange(s,'crewRiver',id,'add'));
  s.board.day.offers=['repair','survey','ore'];
  const briefing=activityTargets(s,'ask-repair','crewRiver');
  assert.ok(dispatch(s,'repair','crewRiver',false,now));
  const before=structuredClone(s);
  assert.deepEqual(activityTargets(s,'return'),briefing);
  assert.deepEqual(keys(s,'return'),[null,'per-project-wire','atlas-span',null,'craft-tess','pair-steel','fen-lesson']);
  assert.ok(briefing.some(goal=>goal.training&&goal.label==='Repair · Mara & Tess & Fen'));
  assert.deepEqual(s,before);
  report(s,now);
  assert.equal(career(s,'tess').tried,true);
  assert.deepEqual(pairState(s,'steel').fields,['repair']);
  assert.equal(s.company.pupil.stage,'trial');
  assert.ok(leave(s,'repair','crewRiver',false,now));
  assert.deepEqual(activityCredit(s,'resume'),[]);
});
test('Linked upgrades are real, unfinished and unique across the activity list',()=>{
  const s=town({wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'quay',taught:true,second:true});
  s.age.results.jobMara={};
  const catalog=upgrades(s);
  for(const {id} of [...activities(s),storyAction(s),{id:'ask-timber'}]){
    const linked=keys(s,id).filter(Boolean);
    assert.equal(linked.length,new Set(linked).size,id);
    for(const key of linked)assert.ok(catalog.some(row=>row.id===key&&!row.done),id+' → '+key);
  }
  assert.deepEqual(keys(s,'council'),['per-home']);
  assert.deepEqual(keys(s,'port-river'),['per-trade-river']);
  s.life.home='bank';s.life.river='tide';
  assert.deepEqual(keys(s,'council'),[]);
  assert.deepEqual(keys(s,'port-river'),[]);
});
