import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {dispatch,report,readBoard,prepareBoard,outingAccess} from './board.js';
import {people,hire,jobs,register} from './company.js';
import {projects} from './projects.js';
import {activityPlan} from './activity-plan.js';
import {serve,pinService,readService,servicePlan,postSlips,slipFor,policies} from './service.js';
import {stories} from './service-stories.js';
import {discoveries,discoveryProgress,discoveryAction} from './service-discoveries.js';
import {servicePages} from './service-ui.js';
import {openCall,passCall,callOptions,latestRound,roundHistory,roundOffers,rounds,readRounds} from './rounds.js';
import {hallTradition,honors,showColors} from './traditions.js';
import {hallView} from './hall.js';
import {riverPages,heritagePages} from './heritage-ui.js';
import {dailyJob,savedDailyJob} from './service-daily.js';
import {forecast} from './weather.js';

const now=Date.UTC(2026,6,9,8),day=86400000;
const copy=o=>JSON.parse(JSON.stringify(o));
function town(age=1){
  const s=Object.assign(fresh(now,654),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',
    taught:true,second:true,hauled:true,tunnel:true,sign:true,power:true,third:true,car:age>1?'people':null});
  s.almanac.zone='UTC';
  Object.assign(s.age.results,{mill:{memory:'fishing'},order:{favors:0},reedbank:{rescued:1},forge:{masterwork:true},survey:{hamlet:true}});
  if(age>=2)Object.assign(s.age.results,{departure:{stamp:'rail'},apprentice:{},seam:{},pass:{},yard:{civic:'glass'}});
  if(age===3)Object.assign(s.age.results,{exchange:{},cJunction:{},cCount:{},cStation:{dedication:'passage'}});
  prepareBoard(s,now);
  for(const h in people)hire(s,h);
  for(const h of register(s))s.company.fields[h]=63;
  const b=s.board,v=b.service;
  for(const p of projects.filter(t=>t.age<=age))b.built[p.id]=p.choices[0].id;
  b.week.closed=true;b.week.done=projects.find(p=>p.id===b.week.id).steps.map(t=>t.kind);
  for(const t of stories.filter(t=>t.age<=age))v.stories.book[t.id]=['rue',t.kinds[0],0,0];
  v.finds=discoveries.filter(t=>t.age<=age).map(d=>({id:d.id,member:'rue',kind:d.kinds[0],step:d.steps.length,choice:0}));
  for(let i=0;i<8;i++)serve(s,'field',[],null,now);
  delete v.rounds;
  return s;
}
const pin=(s,id)=>{
  assert.equal(pinService(s,'round-'+id),true);
  assert.match(serve(s,'field',[],null,now),/Guild service/);
  assert.equal(openCall(s)?.id,id);
};
test('1,800 endgame returns, five policies and three ages keep one call and no stock, XP, credit or backlog',t=>{
  let largest=0,smallest=Infinity,breadth=Infinity;
  for(const age of [1,2,3])for(const policy in policies){
    const s=town(age),b=s.board,v=b.service,seen=new Set(),members=new Set();
    v.policy=policy;
    const totals=()=>copy([s.flour,s.timber,s.ore,b.day,b.week,b.favor,b.built,b.tip,b.xp,b.tools,s.company,s.life,s.borough,v.stories,v.finds]);
    const before=totals();
    let first;
    for(let i=0;i<120;i++){
      const plan=servicePlan(s,[],'field',now);
      assert.equal(plan.active.length,1);
      assert.equal(plan.active[0].type,'round');
      assert.ok(serve(s,'field',[],null,now));
      const current=latestRound(s);
      assert.ok(current.age<=age);
      assert.equal(current.title,plan.active[0].title);
      assert.equal(current.sky,forecast(s,now));
      first??=openCall(s);
      assert.deepEqual(openCall(s),first);
      seen.add(current.id);members.add(current.member);
      assert.ok(v.rounds.log.length<=4);
      largest=Math.max(largest,JSON.stringify(v).length);
    }
    smallest=Math.min(smallest,seen.size);
    breadth=Math.min(breadth,members.size);
    assert.ok(seen.size>=4&&members.size>=3);
    assert.deepEqual(totals(),before);
    assert.deepEqual(readBoard(copy(b)).service,v);
    assert.ok(serve(s,'field',[],first.kind,now).includes(first.ending));
    assert.equal(openCall(s),null);
    assert.equal(latestRound(s).id,first.id);
    assert.equal(latestRound(s).answer,first.kind);
    assert.deepEqual(totals(),before);
  }
  assert.ok(largest<2000);
  t.diagnostic('Largest service record '+largest+' characters · minimum '+smallest+' situations and '+breadth+' members per policy');
});

test('An alternate route uses the actual job, survives travel and reserves only one extra Send until the board turns',()=>{
  const s=town(3);
  s.board.day={since:'2026-07-09',offers:['flour','survey','timber'],done:[]};
  pin(s,'lamp');
  assert.equal(latestRound(s).guest,'Sella');
  assert.ok(showColors(s,'anvil'));
  assert.deepEqual(callOptions(s),['timber','repair']);
  assert.equal(outingAccess(s,'repair').source,'call');
  const plan=activityPlan(s),task=plan.rows.find(a=>a.id==='rounds');
  assert.ok(task.areas.includes('town')&&task.areas.includes('guild'));
  assert.equal(task.kind,'repeat');
  s.board.activityPins=[task.key];
  assert.ok(plan.rows.find(a=>a.id==='ask-repair').targets.some(t=>t.label.includes(openCall(s).title)));
  assert.ok(dispatch(s,'repair','mara',false,now));
  assert.equal(passCall(s),false);
  assert.equal(showColors(s,'compass'),false);
  s.board=readBoard(copy(s.board));
  prepareBoard(s,now+2*day);
  assert.equal(s.board.day.callSent,true);
  assert.equal(openCall(s).id,'lamp');
  assert.match(report(s,now+2*day).text,/Guild call/);
  assert.equal(latestRound(s).via,'anvil');
  assert.equal(latestRound(s).answer,'repair');
  assert.equal(openCall(s),null);
  assert.equal(activityPlan(s).pinned[0].kind,'finished');
  assert.deepEqual(s.board.day.done,[]);
  assert.equal(s.board.favor,false);
  pin(s,'pitch');
  assert.deepEqual(outingAccess(s,'repair').send,false);
  assert.equal(outingAccess(s,'repair').lead,true);
  assert.ok(passCall(s));
  assert.equal(passCall(s),false);
  assert.ok(showColors(s,'anvil'));
  assert.equal(hallTradition(s),null);
  s.board.day.done=['survey'];
  prepareBoard(s,now+3*day);
  assert.ok(!s.board.day.callSent);
});
test('A shared trip pays once and leaves the extra call dispatch available',()=>{
  const s=town(2);
  s.board.day={since:'2026-07-09',offers:['flour','survey','timber'],done:[]};
  pin(s,'lamp');
  assert.equal(outingAccess(s,'timber').source,'daily');
  assert.ok(dispatch(s,'timber','mara',false,now));
  assert.ok(report(s,now));
  assert.deepEqual(s.board.day.done,['timber']);
  assert.ok(s.board.favor&&!s.board.day.callSent);
  assert.equal(openCall(s),null);
  pin(s,'pitch');
  assert.equal(outingAccess(s,'repair').source,'call');
  assert.equal(outingAccess(s,'repair').send,true);
});
test('All twenty invitations honor decisions, trade and age. Unanswered work survives the train',()=>{
  const ids=new Set();
  for(const era of [1,2,3]){
    const s=town(era);
    const initial=roundOffers(s,now);
    initial.forEach(t=>ids.add(t.id));
    assert.ok(initial.every(t=>t.age<=era));
    assert.ok(initial.some(t=>t.id==='prints'));
    assert.ok(!initial.some(t=>['seals','bath'].includes(t.id)));
    s.ending='lamp';
    if(era>1)s.age.results.yard.civic='baths';
    if(era>2)s.age.results.cStation.dedication='freight';
    const next=roundOffers(s,now);
    next.forEach(t=>ids.add(t.id));
    assert.ok(!next.some(t=>['glass','seat','prints'].includes(t.id)));
  }
  assert.equal(ids.size,20);
  assert.equal(ids.size,rounds.length);
  const s=town();
  pin(s,'willow');
  const original=openCall(s);
  s.car='people';
  s.board=readBoard(copy(s.board));
  prepareBoard(s,now+32*day);
  assert.deepEqual(openCall(s),original);
  assert.equal(roundHistory(s).length,1);
});
const ui={tag:String,para:String,small:String,heading:(a,b)=>a+b,esc:String,
  btn:(id,t,d,c,disabled)=>[disabled?'disabled':'',id,t,d].join(' '),cols:(a,b)=>a+b,done:(a,b)=>a+b};
test('Legacy catch-up distinguishes recorded results from open choices without granting or marking anything',()=>{
  const s=town(3);
  s.board.service=readService();
  const before=copy(s);
  const summary=riverPages(s).map(p=>p.line).join(' ');
  assert.match(summary,/Pipkin.*saw.*0\/3.*railway/);
  const {views}=heritagePages(ui),review=views.retrospect(s);
  assert.match(review,/history-pin-local-basket/);
  assert.match(review,/Guild stories · 0\/4/);
  assert.match(review,/Guild discoveries · 0\/2/);
  assert.match(review,/history-pin-discovery-reed/);
  assert.match(review,/history-pin-discovery-oven/);
  assert.match(review,/River festivals · 0\/2/);
  assert.match(review,/Age I sketches/);
  assert.ok(honors(s).filter(t=>t.earned).length>=3);
  assert.equal(hallTradition(s),null);
  assert.equal(hallView(s).ending,'keeper');
  assert.deepEqual(copy(s),before);
  delete s.age.results.order;delete s.age.results.departure;
  s.ending='lamp';s.wheel='patch';s.machine='winch';
  const other=riverPages(s).map(p=>p.line).join(' ');
  assert.match(other,/patched.*brass lantern.*winch/);
  assert.doesNotMatch(other,/Pipkin|saw tooth|stamp|Extra orders/);
  assert.equal(readRounds({log:[null,{id:'lamp',sky:{},member:'fn'}]}),undefined);
  assert.deepEqual(readService({banner:'__proto__',recap:1,rounds:{}}),readService());
});
test('Discovery counts follow kept endings, including older and hidden leads, separately from stories',()=>{
  const s=town(2);
  const report=()=>heritagePages(ui).views.retrospect(s);
  const atlas=()=>servicePages(ui).views.discoveries(s);
  s.board.service.finds=[];
  const before=copy(s);
  assert.match(report(),/Guild stories · 4\/4/);
  assert.match(report(),/Guild discoveries · 0\/2/);
  assert.match(atlas(),/Age I 0\/2 · Age II 0\/2/);
  assert.match(atlas(),/lead-pin-discovery-reed Pin · The bell in the rushes/);
  assert.doesNotMatch(atlas(),/lead-pin-discovery-mail/);
  assert.deepEqual(copy(s),before);
  assert.ok(pinService(s,'discovery-reed'));
  assert.match(atlas(),/lead-pin-discovery-reed Unpin/);
  assert.match(atlas(),/Replaces The bell in the rushes/);
  assert.deepEqual(discoveryProgress(s,1),{age:1,done:0,total:2,open:null});
  const mark=(id,by)=>{
    serve(s,'field',[],null,now);
    assert.equal(s.board.service.pin,undefined);
    assert.ok(discoveryAction(s,'find-'+id+'-quiet'));
    assert.doesNotMatch(atlas(),/lead-pin-/);
    assert.doesNotMatch(report(),/history-pin-discovery-/);
    assert.ok(discoveryAction(s,'find-'+id+'-send-'+by));
    assert.ok(discoveryAction(s,'find-'+id+'-preview-0'));
  };
  mark('reed','mara');
  assert.equal(discoveryProgress(s,1).open.id,'reed');
  assert.match(report(),/Guild discoveries · 0\/2 · 1 open/);
  assert.match(report(),/Still to find · The oven that remembers/);
  assert.ok(discoveryAction(s,'find-reed-keep-0'));
  assert.match(report(),/Guild discoveries · 1\/2/);
  assert.ok(pinService(s,'discovery-road'));
  mark('road','mara');
  assert.match(report(),/Continue · A road beneath the rails/);
  assert.equal(discoveryProgress(s,1).open,null);
  assert.ok(discoveryAction(s,'find-road-keep-0'));
  assert.ok(pinService(s,'discovery-oven'));
  mark('oven','tess');
  assert.ok(discoveryAction(s,'find-oven-keep-0'));
  assert.match(report(),/Guild discoveries · 2\/2/);
  assert.match(atlas(),/Age I 2\/2 · Age II 1\/2/);
  assert.doesNotMatch(atlas(),/lead-pin-discovery-(reed|oven)/);
  assert.match(atlas(),/lead-pin-discovery-glass/);
});
test('Discovery searches explain how to start before the first hire',()=>{
  const s=town();
  s.company.enlisted=[];
  s.board.service=readService();
  const html=servicePages(ui).views.discoveries(s);
  assert.match(html,/disabled lead-pin-discovery-reed Waiting/);
  assert.match(html,/Recruit a guild member first/);
  assert.match(html,/co-list Members & recruitment/);
  assert.doesNotMatch(html,/lead-pin-discovery-road/);
});
test('An open daily request keeps its signature, and callbacks enter both later ages after service',()=>{
  const all=new Set();
  for(const era of [1,2,3]){
    const s=town(era);
    s.board.service.rounds={marks:{lantern:8,table:1,anvil:2,compass:4}};
    for(const k of jobs)for(let i=0;i<14;i++){
      s.board.day.since=new Date(now+day*i).toISOString().slice(0,10);
      const t=dailyJob(s,k);
      assert.equal(t.age,era);
      assert.equal(savedDailyJob(k,t.id),t);
      all.add(t.id);
    }
    const k=s.board.day.offers[0];
    postSlips(s);
    const first=slipFor(s,k);
    if(era===1)s.car='people';
    s.age.results.exchange={};
    assert.equal(slipFor(s,k),first);
  }
  for(const id of ['sawdust','relief','files','railmap','buffet','fenders','measure']){
    assert.ok(all.has(id),id);
  }
});
