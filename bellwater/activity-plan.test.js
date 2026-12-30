import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {dispatch,leave,packBoard,prepareBoard,readBoard,report,requestMatch,request} from './board.js';
import {activityPlan,selectActivities,toggleActivity} from './activity-plan.js';
import {branches,branchProgress,connectionIds,freeRun,tripInfo} from './connection.js';
import {openEpisode,play} from './chapters.js';
import {markSeen,regionalGuide,ridgeActivity} from './activities.js';
import {arrange,hire,onField} from './company.js';
import {townPages} from './life-ui.js';
import {reportPages} from './report-ui.js';
import {trainingTrips} from './training-trips.js';

const now=Date.UTC(2026,5,3,10);
function town(fields={}){
  const s=Object.assign(fresh(now,5),{wheel:'oak',orin:true,ending:'keeper',machine:'saw'},fields);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  s.board.day.offers=['repair','rescue','timber'];
  return s;
}
const pin=(s,key)=>toggleActivity(s,key,activityPlan(s));
const active=s=>activityPlan(s).pinned.map(a=>a.id);

test('Pinning, area, status and overlap filters are independent of review and upgrade pins',()=>{
  const s=town(),b=s.board;
  b.goals=['signature-charm'];
  const all=activityPlan(s).rows;
  const list=opts=>selectActivities(activityPlan(s).rows,opts).map(a=>a.id);
  assert.equal(pin(s,'episode-jobMara'),true);
  assert.equal(pin(s,'ask-timber'),true);
  assert.equal(pin(s,'scene-bank'),true);
  assert.deepEqual(b.seenActivities,[]);
  assert.deepEqual(b.goals,['signature-charm']);
  assert.deepEqual(list({area:'guild',kind:'new',multi:true,pinned:true}),['episode-jobMara']);
  for(const area of ['guild','exploration','requests'])
    assert.deepEqual(list({area,kind:'repeat',multi:true,pinned:true}),['ask-timber']);
  for(const area of ['family','town'])assert.deepEqual(list({area,pinned:true}),['scene-bank']);
  assert.deepEqual(list({area:'workshop',pinned:true}),[]);
  markSeen(b,selectActivities(activityPlan(s).rows,{kind:'new',area:'family',pinned:true}));
  assert.deepEqual(list({kind:'ready',pinned:true}),['scene-bank']);
  assert.ok(list({kind:'new'}).includes('scene-crossing'));
  assert.equal(all.length,list({}).length);
  b.day.done=['timber'];
  b.week.done=['timber'];
  // The new practice goal and a shortcut can still share this outing.
  assert.ok(list({pinned:true,multi:true}).includes('ask-timber'));
  s.atlas.notes.push('timber');
  assert.deepEqual(list({pinned:true,multi:true}),['episode-jobMara']);
  assert.equal(pin(s,'ask-timber'),true);
  assert.deepEqual(b.activityPins,['scene-bank','episode-jobMara']);
});

test('Saved trails and pending crews carry pins without confusing a parallel run or a new site reward',()=>{
  const s=town();
  pin(s,'ask-timber');
  assert.ok(dispatch(s,'timber','mara',false,now));
  assert.deepEqual(active(s),['return']);
  assert.ok(leave(s,'timber','tess',false,now));
  const own=activityPlan(s).rows.find(a=>a.id==='resume');
  assert.ok(!own.pinned);
  pin(s,own.key);
  s.board=readBoard(packBoard(s.board));
  assert.deepEqual(active(s),['resume','return']);
  report(s,now);
  assert.deepEqual(active(s),['resume']);
  assert.equal(activityPlan(s).pinned[0].key,'ask-timber');
  s.board.run=null;
  assert.deepEqual(active(s),['ask-timber']);
  s.board.lead=1;
  assert.ok(pin(s,'site-1-tool'));
  assert.ok(leave(s,'timber','mara',true,now));
  s.board=readBoard(packBoard(s.board));
  assert.deepEqual(active(s),['resume','ask-timber']);
  s.board.run=null;
  s.board.tools.push('line');
  const plan=activityPlan(s);
  assert.equal(plan.pinned[0].kind,'finished');
  assert.equal(plan.rows.find(a=>a.id==='site').pinned,false);
});

test('A completed family choice, charter or job stays read-only, never pins the replay or freight',()=>{
  const s=town({landing:'quay'});
  for(const id of ['episode-jobMara','scene-crossing','bo-talk-tide'])assert.ok(pin(s,id),id);
  s.age.results.jobMara={};
  s.age.files.jobMara={};
  s.borough.accords.tide='freight';
  s.life.family.crossing='tess';
  const {rows,pinned}=activityPlan(s);
  assert.equal(pinned.length,3);
  assert.ok(pinned.every(a=>a.kind==='finished'&&!a.id&&!a.targets.length));
  assert.equal(rows.find(a=>a.id==='bo-talk-tide').pinned,false);
  assert.equal(rows.find(a=>a.id==='episode-jobMara').pinned,false);
  assert.equal(pin(s,'scene-crossing'),true);
  assert.equal(pin(s,'scene-crossing'),false);
});

test('Only current board actions may be launched from old or malformed pins',()=>{
  const s=town();
  assert.deepEqual(readBoard().activityPins,[]);
  s.board=readBoard({...s.board,activityPins:['<b>','constructor','co-person-constructor','episode-jobMara-foo',
    'site-map-tool','site-0-bogus','co-list','co-list','chooseFamily-bank-bread',4]});
  assert.deepEqual(active(s),['co-list']);
  assert.equal(pin(s,'chooseFamily-bank-bread'),false);
  assert.equal(pin(s,'co-list'),true);
  assert.deepEqual(s.board.activityPins,[]);
});

function classmates(){
  const s=town();
  for(const id of ['rue','noll']){
    assert.ok(hire(s,id));
    assert.ok(arrange(s,'crewRiver',id,'add'));
  }
  return s;
}
function trainingList(s,party='',filters={}){
  return selectActivities(activityPlan(s,false,party).rows,{area:'training',...filters});
}
test('The Training filter counts one shared lesson, a relationship, and only outstanding town goals',()=>{
  const s=classmates(),before=structuredClone(s);
  const rows=trainingList(s,'',{multi:true});
  const logs=rows.find(a=>a.id==='ask-timber');
  assert.equal(logs.party,'crewRiver');
  assert.deepEqual(logs.targets.map(g=>g.label),[
    'Daily · '+request(s,'timber')[0],'Weekly · Lantern Road · Cut lamp posts',
    'Shortcut · Cedar ravine','Woodcutting · Rue & Noll','Pair · A floating bakery 1/2'
  ]);
  const trips=trainingTrips(s,'crewRiver');
  assert.deepEqual(trips[0].targets,logs.targets);
  assert.equal(trips[0].bonus,2);
  assert.deepEqual(s,before);
  assert.ok(pin(s,logs.key));
  assert.deepEqual(trainingList(s,'crewRiver',{pinned:true}).map(a=>a.id),['ask-timber']);
  onField(s,'crewRiver','timber');
  assert.ok(!trainingList(s,'crewRiver').some(a=>a.id==='ask-timber'));
  assert.ok(trainingList(s,'mara').some(a=>a.id==='ask-timber'));
  const second=trainingList(s,'crewRiver').find(a=>a.id==='ask-ore');
  assert.ok(second.targets.some(t=>t.key==='pair-lunch'&&t.label.endsWith('2/2')));
  onField(s,'crewRiver','ore');
  s.atlas.notes.push('flour');
  const grain=trainingList(s,'crewRiver').find(a=>a.id==='ask-flour');
  assert.equal(grain.targets.length,1);
  assert.ok(!trainingList(s,'crewRiver',{multi:true}).some(a=>a.id===grain.id));
});

test('Pinned High Line practice keeps its leader and updates with seat changes, duty and reload',()=>{
  const s=classmates();
  s.car='people';
  s.taught=true;
  s.age.results.apprentice={};
  for(const id of ['fen','jo']){
    assert.ok(hire(s,id));
    assert.ok(arrange(s,'crewRail',id,'add'));
  }
  const plan=activityPlan(s,false,'crewRail');
  assert.ok(toggleActivity(s,'ask-ore',plan));
  assert.deepEqual(s.board.activityLeaders,{'ask-ore':'crewRail'});
  s.board=readBoard({...s.board,activityLeaders:{...s.board.activityLeaders,'ask-timber':'crewRail',guild:'tess'}});
  assert.deepEqual(s.board.activityLeaders,{'ask-ore':'crewRail'});
  const pinned=()=>activityPlan(s).pinned[0];
  assert.equal(pinned().party,'crewRail');
  assert.ok(pinned().targets.some(g=>g.label==='Salvage · Fen & Jo'));
  assert.ok(leave(s,'flour','crewRail',false,now));
  const duty=trainingList(s,'crewRail');
  assert.deepEqual(duty.map(a=>a.id),['resume']);
  assert.match(pinned().note,/High Line unavailable/);
  assert.ok(!pinned().targets.some(g=>g.label.includes('Jo')));
  s.board.run=null;
  assert.ok(arrange(s,'crewRail','fen','drop'));
  assert.ok(arrange(s,'crewRail','tess','add'));
  assert.equal(pinned().party,'crewRail');
  assert.ok(pinned().targets.some(g=>g.label==='Salvage · Jo & Tess'));
  assert.ok(pin(s,'ask-ore'));
  assert.deepEqual(s.board.activityLeaders,{});
  const bad=readBoard({activityPins:['ask-ore','ask-timber','constructor'],
    activityLeaders:{'ask-ore':'co-hire-jo','ask-timber':'constructor',constructor:'crewRail'}});
  assert.deepEqual(bad.activityLeaders,{});
});

test('A lead can guarantee marked-site training. A pending search roll cannot reveal it',()=>{
  const s=classmates();
  s.board.lead=1;
  const planned=trainingList(s,'crewRiver').find(a=>a.id==='site');
  assert.ok(planned.targets.some(t=>t.key==='tool-line'));
  assert.ok(planned.targets.some(t=>t.key==='pair-lunch'));
  assert.ok(dispatch(s,'timber','crewRiver',true,now));
  for(const roll of [1,100]){
    s.board.away.roll=roll;
    assert.deepEqual(trainingList(s,'crewRiver'),[]);
  }
  assert.equal(report(s,now).training,null);
  assert.ok(trainingList(s,'crewRiver').some(a=>a.id==='site'));
});


function railway(){
  const s=town({car:'people',landing:'quay',taught:true,power:true,third:true,second:true,tunnel:true,leader:'self'});
  Object.assign(s.age.results,{lineBell:{},exchange:{}});
  return s;
}
const regionalRows=s=>selectActivities(activityPlan(s).rows,{area:'region'});
test('The regional guide opens with the postbag. Only signed reports advance its suggested outing.',()=>{
  const s=railway(),r=s.age.results;
  assert.equal(regionalGuide(s),undefined);
  assert.equal(ridgeActivity(s),undefined);
  assert.deepEqual(regionalRows(s),[]);
  for(const key of connectionIds){
    r[key]={};
    const {ready,done,total}=branchProgress(s);
    const cards=regionalRows(s);
    assert.equal(cards.length,ready.length+1);
    assert.equal(new Set(cards.map(a=>a.key)).size,cards.length);
    assert.equal(total,branches.flatMap(b=>b.ids).length);
    assert.equal(done,0);
    for(const id of ready){
      const row=cards.find(a=>a.id==='episode-'+id);
      assert.equal(row.kind,'new');
      assert.equal(regionalGuide(s,tripInfo(id).branch).next,id);
    }
  }
  const choices=branches.map(b=>b.ids[0]);
  const areas=['trade','workshop','family','exploration'];
  for(const [i,id] of choices.entries()){
    const key='episode-'+id;
    assert.ok(pin(s,key));
    assert.ok(selectActivities(regionalRows(s),{area:areas[i],pinned:true}).some(a=>a.key===key));
    const row=regionalRows(s).find(a=>a.id===key);
    assert.ok(markSeen(s.board,[row]));
    assert.equal(regionalRows(s).find(a=>a.id===key).kind,'ready');
  }
  const door=choices[1];
  s.age.files[door]={orders:[]};
  assert.equal(regionalGuide(s).next,door);
  assert.match(regionalGuide(s).detail,/Resume/);
  assert.equal(regionalRows(s).find(a=>a.id==='episode-'+door).kind,'resume');
  delete s.age.files[door];
  r[door]={};
  assert.equal(regionalGuide(s).done,1);
  assert.equal(regionalGuide(s,1).next,branches[1].ids[1]);
  assert.equal(activityPlan(s).pinned.find(a=>a.key==='episode-'+door).kind,'finished');
  assert.equal(regionalRows(s).find(a=>a.id==='episode-'+branches[1].ids[1]).pinned,false);
});

test('Each regional card forecasts its own job and never credits a replay or promises a ridge delivery',()=>{
  const s=railway();
  for(const id of connectionIds)s.age.results[id]={};
  for(const b of branches)for(const id of b.ids){
    const key='episode-'+id,kind=tripInfo(id).job;
    s.board.day.offers=[kind];s.board.day.done=[];
    const match=requestMatch(s,kind);
    const card=regionalRows(s).find(a=>a.id===key);
    assert.ok(card.areas.includes('requests'));
    assert.ok(card.targets.some(t=>t.label==='Daily · '+match.daily));
    assert.equal(card.targets.filter(t=>t.request).length,1+Number(!!match.weekly));
    assert.equal(card.targets.filter(t=>!t.request).length,1);
    s.age.results[id]={};
    s.age.files[id]={orders:[]};
    const replay=regionalRows(s).find(a=>a.id===key);
    assert.equal(replay.kind,'repeat');
    assert.deepEqual(replay.targets,[]);
    delete s.age.files[id];
  }
  const remaining=regionalRows(s);
  assert.equal(remaining.length,1);
  assert.deepEqual(remaining[0].targets,[]);
  assert.equal(regionalGuide(s).done,regionalGuide(s).total);
});

test('A pinned repeat resumes the current cargo even after an earlier Wisp receipt and reload',()=>{
  const s=railway(),key='episode-'+freeRun;
  s.age.results.cPostbag={};
  s.age.results[freeRun]={ridgeStock:'timber'};
  s.age.rambles=2;
  assert.ok(pin(s,key));
  const trail=()=>activityPlan(s).pinned.find(a=>a.key===key);
  assert.equal(trail().kind,'repeat');
  const run=openEpisode(s,freeRun);
  assert.ok(run);
  assert.equal(trail().kind,'resume');
  assert.ok(play(s,run,'ore'));
  s.age.active=null;
  s.board=readBoard(JSON.parse(JSON.stringify(s.board)));
  s.age.files=JSON.parse(JSON.stringify(s.age.files));
  assert.equal(trail().id,key);
  assert.equal(trail().kind,'resume');
  assert.match(trail().line,/Trail 3 · Resume the ore delivery/);
  assert.deepEqual(trail().targets,[]);
  const again=openEpisode(s,freeRun);
  assert.equal(again.state.stock,'ore');
  assert.deepEqual(again.state.map,run.state.map);
  assert.equal(again.ctx.practice,false);
  delete s.age.files[freeRun];
  s.age.active=null;s.age.rambles++;
  assert.equal(trail().kind,'repeat');
  assert.match(trail().line,/Trail 4/);
});


test('Report, school and dispatch links reflect the postbag, signed heir and remaining freight orders',()=>{
  const ui={cols:(a,b)=>a+b,heading:(a,b)=>a+b,btn:(id,title,line)=>id+' · '+title+' · '+line,
    landscape:'',tag:String,para:String,small:String,esc:String,done:String,stash:()=>'',
    light:()=>({weather:'sun',season:'spring',phase:'morning'}),training:()=>false};
  const none=()=>'';
  const pages=townPages(ui).views;
  const report=reportPages(ui,{age:none,waiting:none,discovery:none,projectLabel:none,dailyLabel:none,log:none,haulLabel:none}).views.report;
  const s=railway(),r=s.age.results;
  assert.doesNotMatch(report(s,s.board),/Regional routes/);
  assert.doesNotMatch(pages.family(s)+pages.neighbors(s),/region-[02]/);
  for(const id of connectionIds)r[id]={};
  const guide=regionalGuide(s);
  assert.ok(report(s,s.board).includes('Regional routes · 0/'+guide.total+' · '+guide.detail));
  assert.match(pages.family(s),/region-2 · The day school/);
  assert.match(pages.neighbors(s),/region-0 · The four councils/);
  for(const b of [branches[0],branches[2]])for(const id of b.ids)r[id]={};
  s.age.shipping={policy:'post',left:2};
  r.cHearthKey.hearthHeir='jo';
  assert.match(pages.family(s),/Jo teaches at the bench/);
  r.cHearthKey.hearthHeir='nia';
  assert.match(pages.family(s),/Nia teaches the river class/);
  for(const page of [pages.council,pages.neighbors])assert.match(page(s),/Regional dispatch.*2 orders left/);
});

test('Age and area filters separate earlier work from shared jobs, with saved pins intact',()=>{
  const s=railway();
  s.age.results.cPostbag={};
  assert.ok(pin(s,'episode-jobMara'));
  assert.ok(pin(s,'ask-timber'));
  const {rows}=activityPlan(s);
  const view=age=>selectActivities(rows,{age,pinned:true,area:'guild'}).map(a=>a.id);
  assert.deepEqual(view('1'),['episode-jobMara']);
  assert.deepEqual(view('0'),['ask-timber']);
  assert.deepEqual(view('3'),[]);
  assert.ok(selectActivities(rows,{area:'region',age:'3'}).length);
  assert.ok(!selectActivities(rows,{area:'region',age:'2'}).length);
  assert.ok(!rows.some(a=>a.id==='chapters'));
});
