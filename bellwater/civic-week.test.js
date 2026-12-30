import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {deed,dedicate,dispatch,donationCost,give,leave,packBoard,prepareBoard,readBoard,requestMatch,
  report,setRoutine,step,beginRenewal,moreWork,plan} from './board.js';
import {arrange,hire,jobs} from './company.js';
import {actions,act,validRun,createRun,trailInsights} from './wisp.js';
import {projects} from './projects.js';
import {postSlips} from './service.js';
import {weeklyOffers} from './service-week.js';
import {civicWeek,civicRule,dailyExchange,nextRenewal} from './civic-week.js';

const now=Date.UTC(2026,4,12,7),week=7*86400000;
const road=projects[0];
const modes=['passage','exchange'];
const stock=s=>[s.timber,s.ore,s.flour];
const reload=s=>{s.board=readBoard(JSON.parse(JSON.stringify(s.board.run?packBoard(s.board):s.board)))};
function town(age,p=road,c=p.choices[0]){
  const s=fresh(now,6);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,
    hauled:true,tunnel:true,power:true,third:true,car:age===1?null:'people',flour:0,timber:0,ore:0});
  s.almanac.zone='UTC';
  if(age===3)s.age.results.exchange={};
  prepareBoard(s,now);
  s.board.week={since:s.board.week.since,id:p.id,closed:false,done:p.steps.map(t=>t.kind)};
  assert.ok(dedicate(s,c.id,now));
  reload(s);
  assert.equal(civicRule(s),null);
  assert.equal(nextRenewal(s).id,p.id);
  assert.ok(beginRenewal(s,p.id));
  assert.ok(!beginRenewal(s,p.id));
  return s;
}
function finish(s,mode,at=now){
  const q=civicWeek(s);
  assert.ok(!dedicate(s,'renew-'+mode,at));
  for(const t of q.steps){
    assert.ok(requestMatch(s,t.kind).weekly.includes(t.title));
    deed(s,'test',at,t.kind);
  }
  assert.deepEqual(s.board.week.done,q.steps.map(t=>t.kind));
  assert.ok(!dedicate(s,'renew-missing',at));
  assert.ok(dedicate(s,'renew-'+mode,at));
  assert.ok(!dedicate(s,'renew-'+mode,at));
  assert.ok(!beginRenewal(s,q.id));
  reload(s);
  assert.deepEqual(civicRule(s),q[mode]);
  assert.equal(s.board.week.renewed,true);
  assert.equal(s.board.favor,true);
  assert.equal(nextRenewal(s),null);
}
function post(s,mask=0){
  const offers=[mask&1?'flour':'repair',mask&2?'rescue':'survey',mask&4?'ore':'timber'];
  s.board.day={since:s.board.day.since,offers,done:[]};
  postSlips(s);
}
test('27 permanent dedications × two return letters × both policies. No new stock, repeating rewards or lost bonuses',()=>{
  const letters=new Set();
  for(const p of projects)for(const c of p.choices)for(const m of modes){
    const s=town(p.age,p,c);
    for(let i=0;i<2;i++){
      const at=now+i*week,q=civicWeek(s);
      assert.equal(q.page,i);
      assert.equal(q.name,c.name);
      assert.ok(q.story.length>40);
      letters.add(q.story);
      finish(s,m,at);
      assert.deepEqual(stock(s),[0,0,0]);
      assert.equal(s.board.built[p.id],c.id);
      for(let mask=0;mask<8;mask++){
        post(s,mask);
        const x=dailyExchange(s);
        assert.equal(!!x,m==='exchange');
        assert.equal(jobs.filter(k=>requestMatch(s,k).daily).length,x?4:3);
        if(x){
          const first=mask%2?x.to:x.from,other=mask%2?x.from:x.to;
          deed(s,'test',at,first);
          assert.deepEqual(s.board.day.done,[x.to]);
          s.board.favor=false;
          assert.ok(!requestMatch(s,other).daily);
          deed(s,'test',at,other);
          assert.deepEqual(s.board.day.done,[x.to]);
          assert.equal(s.board.favor,false);
        }
      }
      for(const site of projects.filter(v=>v.age<=p.age&&v!==p))s.board.built[site.id]=site.choices[0].id;
      prepareBoard(s,at+week);
      // Return to this site in isolation after the weekly rollover.
      s.board.week.id=p.id;
    }
  }
  assert.equal(letters.size,54);
});
test('Work ahead cannot farm services. Old sites stay eligible when the age changes',()=>{
  const s=town(1);
  s.car='people';
  prepareBoard(s,now);
  assert.equal(s.board.week.id,'road');
  finish(s,'exchange');
  assert.ok(moreWork(s));
  const p=projects.find(v=>v.id===s.board.week.id);
  assert.equal(p.age,2);
  for(const t of p.steps)deed(s,'test',now,t.kind);
  assert.ok(dedicate(s,p.choices[0].id,now));
  assert.equal(nextRenewal(s),null);
  assert.ok(!beginRenewal(s,p.id));
  assert.equal(civicRule(s).id,'road');
});
test('Orders and donations can cover the alternate, once. Never create a fourth daily job or spend twice',()=>{
  for(const age of [1,2,3])for(const order of [true,false]){
    const s=town(age);
    finish(s,'exchange');
    for(const h of ['rue','noll']){
      assert.ok(hire(s,h));
      s.company.fields[h]=63;
    }
    post(s);
    s.hauled=false;
    assert.equal(dailyExchange(s),null);
    s.hauled=true;
    s.board.best['1-ore']=4;
    for(const h of ['mara','tess'])assert.ok(arrange(s,'crewRiver',h,'add'));
    s.ore=7;
    s.timber=9;
    if(order)assert.ok(setRoutine(s,'crewRiver','ore',now));
    else assert.ok(give(s,'ore',now));
    reload(s);
    s.board.favor=false;
    for(let i=0;i<5;i++)prepareBoard(s,now);
    assert.ok(!give(s,'timber',now));
    assert.ok(!give(s,'ore',now));
    assert.equal(s.ore,order?7:7-donationCost(s));
    assert.equal(s.timber,9);
    assert.deepEqual(s.board.day.done,['timber']);
    assert.equal(s.board.favor,false);
    assert.equal(!!s.board.day.companion,order&&age>=2);
  }
});
function choose(r){
  const a=actions(r).filter(t=>!t.disabled);
  return a.find(t=>t.id==='passage')||a.find(t=>r.nodes[t.node]?.type==='threat')||
    a.find(t=>r.nodes[t.node]?.type==='relic')||a.find(t=>r.nodes[t.node]?.type==='camp')||a[0];
}
test('576 Wisp trails. Passage replaces one stop, never adds a clue, extra cargo slot or stamina',()=>{
  for(const age of [1,2,3])for(const k of jobs)for(let seed=0;seed<32;seed++){
    const kit={age:Math.min(age,2),combat:age,duty:age,passage:true,bonus:true};
    const r=createRun(seed,k,kit);
    assert.ok(!act(r,'passage'));
    while(!r.done){
      const a=choose(r),{load,stamina,find}=r;
      assert.ok(act(r,a.id));
      if(a.id==='passage'){
        assert.equal(r.load,load+1);
        assert.equal(r.stamina,stamina);
        assert.equal(r.find,find);
      }
      assert.ok(r.orders.length<=21&&r.load<=3&&r.stamina<=4);
    }
    assert.equal(r.orders.filter(id=>id==='passage').length,1);
    assert.ok(trailInsights(r).some(line=>line.includes('civic passage')));
    assert.ok(validRun(r));
  }
});
test('Changing service preserves the booking and equipment on trips already underway',()=>{
  for(const mode of modes){
    const s=town(2);
    finish(s,mode);
    post(s);
    assert.ok(!plan(s,'rescue','mara',false,now).kit.passage);
    if(mode==='exchange')assert.ok(dispatch(s,'ore','mara',false,now));
    else assert.ok(leave(s,'timber','mara',false,now));
    const w=s.board.week;
    s.board.week={...w,closed:false,since:'2026-05-18'};
    assert.ok(dedicate(s,mode==='exchange'?'renew-passage':'renew-exchange',now+week));
    reload(s);
    if(mode==='exchange'){
      assert.equal(dailyExchange(s).from,'ore');
      assert.ok(report(s,now+week));
      assert.deepEqual(s.board.day.done,['timber']);
    }else{
      assert.ok(s.board.run.kit.passage);
      while(s.board.run){
        assert.ok(step(s,choose(s.board.run).id,now+week));
        reload(s);
      }
      assert.ok(s.board.review.orders.includes('passage'));
    }
  }
});
test('Keeping a service closes the renewal and rotates the next offer and incident independently',()=>{
  const s=town(1);
  finish(s,'passage');
  const before=civicRule(s),p=projects[1];
  assert.ok(moreWork(s));
  for(const t of p.steps)deed(s,'test',now+week,t.kind);
  assert.ok(dedicate(s,p.choices[0].id,now+week));
  assert.ok(beginRenewal(s,p.id));
  const title=civicWeek(s).title;
  for(const t of p.steps)deed(s,'test',now+week,t.kind);
  assert.ok(dedicate(s,'renew',now+week));
  reload(s);
  assert.deepEqual(civicRule(s),before);
  assert.ok(s.board.week.kept);
  assert.equal(nextRenewal(s),null);
  s.board.week.since='2026-05-25';
  assert.equal(nextRenewal(s).id,'road');
  s.board.week.closed=false;
  assert.notEqual(civicWeek(s).title,title);
});
test('One exchange adds at most one daily overlap across 5,832 dedication, board, project and guild-plan combinations',()=>{
  // Count distinct weekly jobs that can be completed by three daily jobs.
  // A request can take either route. Choosing both would overstate overlap.
  const base=[0,0,0,0],changed=[0,0,0,0];
  for(const p of projects)for(const c of p.choices)for(const q of projects){
    const s=town(3,p,c);
    s.board.week={id:q.id,done:[],closed:false,since:s.board.week.since};
    s.board.civic={id:p.id,mode:'exchange',page:0};
    for(let mask=0;mask<8;mask++){
      post(s,mask);
      const {from,to}=dailyExchange(s);
      const offers=s.board.day.offers;
      for(const help of weeklyOffers(s)){
        const target=k=>help.from===k?help.to:q.steps.some(t=>t.kind===k)?k:null;
        const count=jobs=>new Set(jobs.map(target).filter(Boolean)).size;
        const a=count(offers),b=Math.max(a,count(offers.map(k=>k===to?from:k)));
        assert.ok(b<=a+1);
        base[a]++;
        changed[b]++;
      }
    }
  }
  assert.deepEqual(base,[0,1728,3564,540]);
  assert.deepEqual(changed,[0,706,4104,1022]);
});
