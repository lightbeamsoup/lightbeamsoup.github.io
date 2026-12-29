import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {activeProject,readBoard,prepareBoard} from './board.js';
import {activities,markSeen,storyAction,weeklyTitle} from './activities.js';
import {episodeStatus} from './chapter-log.js';
import {advice,campaignStep,trailLabel} from './guidance.js';
import {turn} from './research.js';
import {route} from './industry.js';
import {locations} from './atlas.js';

const now=Date.UTC(2026,5,3,10);
function town(fields={}){
  const s=Object.assign(fresh(now,7),fields);
  prepareBoard(s,now);
  return s;
}
const row=(s,id)=>activities(s).find(a=>a.id===id);

test('Reviewing the list changes no rewards, receipts, supplies or chapter status',()=>{
  const s=town({wheel:'oak',orin:true});
  const before=structuredClone(s);
  const rows=activities(s);
  assert.deepEqual(s,before);
  assert.ok(rows.some(a=>a.kind==='new'));
  assert.equal(new Set(rows.map(a=>a.id)).size,rows.length);
  assert.ok(markSeen(s.board,rows));
  assert.ok(!activities(s).some(a=>a.kind==='new'));
  assert.equal(row(s,'episode-jobMara').kind,'ready');
  assert.equal(episodeStatus(s,'jobMara',true,false),'Ready · Optional');
  s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
  assert.equal(row(s,'co-list').kind,'ready');
  assert.ok(!markSeen(s.board,activities(s)));
  before.board.seenActivities=s.board.seenActivities;
  assert.deepEqual(s,before);
  assert.equal(storyAction(s).id,'story-belfry');
  for(const ending of ['keeper','lamp']){
    s.ending=ending;
    assert.equal(storyAction(s).id,'campaign');
    assert.equal(row(s,'celebrate').kind,'new');
    assert.equal(row(s,'council').kind,'new');
  }
});
test('Unread keys survive reload, are bounded and never encode repeat runs or dates',()=>{
  assert.deepEqual(readBoard({}).seenActivities,[]);
  assert.deepEqual(readBoard({seenActivities:['scene-bank','scene-bank',4,'x'.repeat(90),'!','a?b']}).seenActivities,['scene-bank']);
  assert.equal(readBoard({seenActivities:Array.from({length:230},(_,i)=>'memo-'+i)}).seenActivities.length,160);
  const s=town();
  markSeen(s.board,activities(s));
  const keys=[...s.board.seenActivities];
  for(let i=1;i<20;i++){
    s.board.day.done=[s.board.day.offers[0]];
    prepareBoard(s,now+i*86400000);
    assert.equal(row(s,'daily').kind,'repeat');
    assert.equal(row(s,'wisp').kind,'repeat');
    assert.ok(!markSeen(s.board,activities(s)));
  }
  assert.deepEqual(s.board.seenActivities,keys);
});
test('Optional jobs, saved models and replays do not replace campaign progress',()=>{
  const s=town({wheel:'oak',orin:true,ending:'keeper',machine:'saw'});
  assert.equal(storyAction(s).id,'episode-order');
  assert.ok(!row(s,'episode-order'));
  s.age.files.jobMara={orders:[]};
  s.age.active='jobMara';
  assert.equal(storyAction(s).id,'episode-order');
  assert.equal(row(s,'episode-jobMara').kind,'resume');
  s.age.results.jobMara={};
  assert.equal(row(s,'episode-jobMara').kind,'repeat');
  assert.equal(advice(s,25).id,'episode-order');
  s.age.results.order={};
  assert.match(campaignStep(s).title,/Replenish/);
  assert.equal(row(s,'rs-study-sluice').kind,'new');
  assert.ok(turn(s,'sluice',0));
  assert.equal(row(s,'rs-study-sluice').kind,'resume');
  assert.equal(advice(s,10).id,'rs-study-sluice');
  s.landing='quay';
  assert.equal(row(s,'port-river').kind,'new');
  assert.equal(row(s,'bo-group-square').kind,'new');
});
test('A newly available patrol pattern is a discovery. Lunch-only leads are repeats',()=>{
  const s=town(),b=s.board;
  b.lead=0;
  assert.deepEqual(row(s,'site').unread,['site-tool-lamp']);
  markSeen(b,[row(s,'site')]);
  b.tools.push('lamp');
  assert.equal(row(s,'site').kind,'repeat');
  assert.notEqual(advice(s,10).id,'site');
  b.lead=3;
  assert.deepEqual(row(s,'site').unread,['site-pattern-lamp']);
  b.patterns.push('lamp');
  assert.equal(row(s,'site').kind,'repeat');
});
test('One quick trip can cover two requests. Extra dailies defer to pending weekly work',()=>{
  const s=town(),b=s.board,p=activeProject(b);
  const [a,c,d]=p.steps.map(t=>t.kind);
  const other=['repair','survey','ore','timber','rescue','flour'].filter(k=>![a,c,d].includes(k));
  b.day.offers=[other[0],a,other[1]];
  assert.equal(trailLabel(s,a),'Daily + weekly');
  assert.equal(advice(s,3).id,'ask-'+a);
  b.week.done=[a];b.day.done=[a];
  assert.equal(advice(s,3).id,'ask-'+c);
  assert.equal(row(s,'weekly').kind,'resume');
  b.week.done.push(c,d);
  assert.equal(row(s,'weekly').kind,'ready');
  assert.equal(advice(s,3).id,'weekly');
  assert.match(weeklyTitle(b),/dedication/);
  b.built[p.id]=p.choices[0].id;
  assert.match(advice(s,3).title,/Renew/);
  b.week.done=[];
  assert.equal(row(s,'weekly').kind,'repeat');
});
test('A new age opens a distinct atlas visit. A single handover opens Connection after Industry',()=>{
  const s=town({wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,tunnel:true,leader:'self',power:true,third:true});
  const a=locations(s).find(r=>r.known);
  s.atlas.log[a.id]={choice:0};
  markSeen(s.board,activities(s));
  s.car='people';
  assert.equal(storyAction(s).id,'episode-firstBell');
  assert.equal(row(s,'at-site-'+a.again).kind,'new');
  for(const id of route)if(id!=='exchange')s.age.results[id]={};
  assert.equal(campaignStep(s).id,'episode-exchange');
  assert.equal(row(s,'episode-exchange'),undefined);
  assert.match(storyAction(s).title,/complete/);
  s.age.results.exchange={};
  assert.equal(campaignStep(s).id,'episode-cPostbag');
  assert.equal(row(s,'episode-exchange'),undefined);
});
