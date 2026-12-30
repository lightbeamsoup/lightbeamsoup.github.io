import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {hire,jobs,readCompany,arrange,recorded} from './company.js';
import {judge,decisionBonus} from './crew-orders.js';
import {captainFor,storyCaptain,doctrines,setDoctrine,setStoryCrew} from './doctrines.js';
import {readWorks,setProvision} from './fabrication.js';
import {relics,blueprint} from './equipment.js';
import {trailGear} from './trail-orders.js';
import {searchOdds} from './field-summary.js';
import {plan,prepareBoard,dispatch,report,lastField,readBoard,work,site,searchAid,leave,step} from './board.js';
import {actions} from './wisp.js';

const now=Date.UTC(2026,4,11,7),crew='crewRiver',other='crewRail';
const copy=o=>JSON.parse(JSON.stringify(o));
function town(age=1){
  const s=Object.assign(fresh(now,53),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',
    landing:'mill',taught:true,second:true,hauled:true,tunnel:true,power:true,third:true,flour:0,timber:0,ore:0});
  if(age>=2)s.car='people';
  if(age>=3)s.age.results.exchange={};
  s.almanac.zone='UTC';
  s.company.teams[crew]=['mara','tess'];
  s.company.fields.mara=7;
  prepareBoard(s,now);
  s.board.day={since:s.board.day.since,offers:['timber','survey','repair'],done:[]};
  return s;
}
function teach(s,method,ally=null){
  const methods=[...new Set([method,ally].filter(Boolean))];
  for(const id of methods){
    s.age.results[relics[id][2]]={};
    s.age.results[blueprint(id)]={};
  }
  s.works=readWorks({built:['bench','ironfall'],methods,method,shared:methods,ally,parts:2,kits:2});
}
function restore(s){
  s.company=readCompany(copy(s.company));
  s.board=readBoard(copy(s.board));
  s.works=readWorks(copy(s.works||{}));
}

test('Crews keep a preference. Field experience follows a person and respects older XP and home teaching',()=>{
  const s=town(2);
  assert.equal(captainFor(s,crew).doctrine,'balanced');
  assert.equal(storyCaptain(s).experience,3);
  s.board.xp.mara=['survey','ore'];
  assert.equal(storyCaptain(s).experience,4);
  assert.ok(!setDoctrine(s,other,'constructor'));
  assert.ok(!setStoryCrew(s,other));
  assert.ok(setDoctrine(s,crew,'protective'));
  assert.ok(hire(s,'rue'));
  s.company.teams[other]=['rue','orin'];
  Object.assign(s.company,{atHome:{rue:1},mentors:{rue:['mara','timber']}});
  s.company.fields.rue=3;
  setDoctrine(s,other,'efficient');
  assert.ok(setStoryCrew(s,other));
  restore(s);
  assert.equal(storyCaptain(s).experience,1);
  assert.equal(storyCaptain(s).name,'Rue');
  assert.equal(storyCaptain(s).doctrine,'efficient');
  assert.equal(captainFor(s,crew).doctrine,'protective');
  assert.ok(arrange(s,other,'rue','drop'));
  assert.equal(storyCaptain(s).crew,crew);
  assert.equal(readCompany({doctrines:{crewRiver:'fungible'}}).doctrines,undefined);
});

test('Worn or copied techniques alone give personal opportunities. Crew teaching and sharing never stack or affect Atlas',()=>{
  for(const age of [1,2,3])for(const k of jobs)for(const key of trailGear(k)){
    const s=town(age);
    teach(s,key,key);
    s.age.gear.pattern=key;
    const baseline=structuredClone(s);
    baseline.works.method=baseline.works.ally=null;
    const original=plan(baseline,k,crew,false,now),p=plan(s,k,crew,false,now);
    assert.ok(original.kit.trailOrder.sources[key]);
    assert.equal(original.decision.action,'regular');
    assert.equal(p.points-original.points,age===1?0:4);
    assert.equal(p.evidence.reduce((n,[,pts])=>n+pts,0),p.points);
    assert.deepEqual(plan(s,k,crew,false,now,true),plan(baseline,k,crew,false,now,true));
    assert.ok(!plan(s,k,'mara',false,now).decision);
    s.works.method=null;
    assert.equal(plan(s,k,crew,false,now).decision.ally,age===3?true:undefined);
  }
});

test('A captain decides before seeing the roll. A new discovery needs a second order. The original decision survives reassignment',()=>{
  const s=town(3);
  teach(s,'anchor','lantern');
  setDoctrine(s,crew,'resourceful');
  const before=structuredClone(s),p=plan(s,'timber',crew,false,now);
  assert.deepEqual(s,before);
  assert.equal(p.decision.key,'lantern');
  s.company.fields.mara=0;
  assert.equal(plan(s,'timber',crew,false,now).decision.key,'anchor');
  s.company.fields.mara=7;
  assert.ok(dispatch(s,'timber',crew,false,now));
  assert.deepEqual(s.board.away.decision,p.decision);
  setDoctrine(s,crew,'instructive');
  s.works.method=s.works.ally=null;
  s.board.away.roll=p.odds;
  restore(s);
  const out=report(s,now);
  assert.equal(out.stored,1);
  assert.ok(site(s.board));
  assert.deepEqual(s.board.tools,[]);
  assert.equal(s.board.tip,false);
  assert.deepEqual(s.board.best,{});
  assert.ok(!s.board.away);
  assert.match(out.captain.title,/Resourceful/);
  assert.match(out.captain.body,/regional Field lenses/);
  assert.match(out.captain.lines.join(' '),/made the difference/);
  assert.equal(report(s,now),false);
  s.company.teams[crew].reverse();
  restore(s);
  assert.deepEqual(lastField(s).captain,out.captain);
  assert.ok(!dispatch(s,'timber',crew,false,now));
});

test('An uncovered miss leaves at most one return mark. No auto recovery, free rolls, training or delivery on failure',()=>{
  for(const age of [1,2,3]){
    const s=town(age);
    setDoctrine(s,crew,'protective');
    s.board.lead=1;
    const expected=structuredClone(s.company);
    const seq=s.board.seq;
    for(let i=0;i<2;i++){
      assert.ok(dispatch(s,'timber',crew,true,now));
      assert.equal(s.board.away.decision.action,i?'regular':'mark');
      s.board.away.roll=100;
      restore(s);
      const r=report(s,now);
      assert.equal(r.stored,0);
      assert.equal(r.training,null);
      assert.equal(s.board.hint,!i);
      assert.equal(s.board.lead,1);
      assert.equal(s.board.seq,seq+i+1);
      assert.equal(s.board.day.done.length,0);
      assert.deepEqual(s.company,expected);
      if(!i)assert.match(r.captain.lines.join(' '),/\+10/);
    }
    assert.ok(leave(s,'timber',crew,true,now));
    while(s.board.run)step(s,actions(s.board.run).find(a=>!a.disabled).id,now);
    assert.equal(s.board.lead,null);
    assert.ok(s.board.tools.includes('line'));
  }
});

test('Efficiency banks a tip on a strong job, Resourceful uses a matching tool. The second clue still goes first',()=>{
  const s=town();
  Object.assign(s.board,{tip:true,tool:'lamp',tools:['lamp']});
  s.company.fields.mara=63;
  setDoctrine(s,crew,'efficient');
  const p=plan(s,'survey',crew);
  assert.ok(p.odds>=70);
  assert.equal(searchAid(p),null);
  assert.equal(p.decision.save,true);
  assert.ok(dispatch(s,'survey',crew,false,now));
  assert.ok(s.board.tip);
  report(s,now);
  Object.assign(s.board,{lead:0,hint:true});
  setDoctrine(s,crew,'resourceful');
  assert.ok(dispatch(s,'survey',crew,true,now));
  assert.ok(s.board.tip);
  assert.ok(!s.board.hint);
  assert.equal(s.board.away.decision.action,'scout');
  assert.ok(s.board.away.factors.some(([name,n])=>name==='Second look'&&n===2));
});

test('Instructive captains prioritize a pupil within the original class limit, without granting field experience',()=>{
  for(const age of [1,2,3]){
    const s=town(age);
    hire(s,'noll');hire(s,'rue');
    setDoctrine(s,crew,'instructive');
    s.company.fields.rue=2;
    const key=age>1?'anchor':null;
    teach(s,key);
    const p=plan(s,'timber',crew);
    assert.deepEqual(p.decision.focus,['rue','mara','timber']);
    assert.ok(dispatch(s,'timber',crew,false,now));
    restore(s);
    const out=report(s,now);
    assert.equal(out.training.lessons[0][0],'rue');
    assert.ok(out.training.lessons.length<=age);
    assert.ok(recorded(s.company.atHome.rue).includes('timber'));
    assert.ok(!out.training.members.includes('rue'));
    assert.ok(!s.board.xp.rue);
    assert.match(out.captain.body,/Mara showed Rue/);
    restore(s);
    assert.deepEqual(out.captain,lastField(s).captain);
  }
});

test('Old dispatches settle once at the original odds without spending new stock or inventing advice',()=>{
  const s=town(2);
  teach(s,'lantern');
  s.board.away={kind:'timber',hero:crew,roll:68,odds:67};
  hire(s,'rue');hire(s,'noll');
  s.company.fields.rue=s.company.fields.noll=63;
  setProvision(s,2);
  restore(s);
  const result=report(s,now);
  assert.equal(result.found,false);
  assert.equal(result.captain,undefined);
  assert.equal(s.works.kits,2);
  assert.equal(s.board.day.done.length,1);
  assert.equal(report(s,now),false);
});

test('Signed chapter and relay lessons settle a choice between crew and partner without duplicating a bonus',()=>{
  const s=town(3);
  teach(s,'anchor','lantern');
  const r=s.age.results;
  r.cSignature={captain:'Vela',deputy:'Linn',authority:false};
  r.cLesson={lesson:'book'};
  const home=plan(s,'timber',crew,false,now);
  assert.equal(home.decision.key,'anchor');
  r.cLesson.lesson='ask';
  const ally=plan(s,'timber',crew,false,now);
  assert.equal(ally.decision.key,'lantern');
  assert.equal(ally.odds,home.odds);
  r.cLesson.lesson='protect';
  assert.equal(plan(s,'timber',crew,true,now).decision.action,'mark');
  r.cLesson.lesson='ask';
  assert.ok(dispatch(s,'timber',crew,false,now));
  r.cSignature.captain='Jo';
  restore(s);
  const result=report(s,now);
  assert.match(result.captain.lines.join(' '),/Vela relayed/);
  assert.equal(s.age.results.cSignature.authority,false);
});

test('A technique cannot create a new 95% search, and never lowers strong odds',()=>{
  const s=town(3);
  teach(s,'lantern','hook');
  for(let base=45;base<=135;base++){
    const bonus=decisionBonus(judge(s,'timber',crew,false,base,true))?.[1]||0;
    assert.equal(searchOdds(base+bonus),Math.max(searchOdds(base),Math.min(90,searchOdds(base+4))));
  }
});

test('Crew search balance across jobs, loadouts, leader experience, doctrine and campaign age',t=>{
  let count=0,gain=0,peak=0,cap=0;
  for(const age of [1,2,3])for(const kind of jobs)for(const doctrine of Object.keys(doctrines))
  for(const fields of [0,7,63])for(const aided of [false,true])for(const key of trailGear(kind)){
    const s=town(age);
    const [,stock,standard,tool]=work[kind];
    s.board.day.offers=[kind,...jobs.filter(k=>k!==kind).slice(0,2)];
    s.company.fields.mara=fields;
    setDoctrine(s,crew,doctrine);
    if(aided){
      s.age.gear.standard=standard;
      Object.assign(s.board,{tools:[tool],tool,tip:true});
    }
    teach(s,key,trailGear(kind).at(-1));
    const baseline={...s,works:{...s.works,method:null,ally:null}};
    const control=plan(baseline,kind,crew,false,now);
    const result=plan(s,kind,crew,false,now);
    const delta=result.odds-control.odds;
    count++;gain+=delta;peak=Math.max(peak,delta);
    if(result.odds===95)cap++;
    assert.ok(delta>=0&&delta<=4,[age,kind,doctrine,fields,aided,key,delta].join(' · '));
    assert.equal(result.odds,searchOdds(result.points));
    assert.ok(result.odds<=95);
    assert.ok(dispatch(s,kind,crew,false,now));
    assert.equal(s.board.away.odds,result.odds);
    assert.equal(s.board.seq,1);
    const r=report(s,now);
    assert.ok(s[stock]<=1&&r.stored<=1);
    assert.ok(!s.board.away&&!s.board.run&&!s.board.tools.includes('probe'));
    assert.deepEqual(s.board.best,{});
    assert.equal(s.works.parts+s.works.kits,4);
  }
  t.diagnostic(count+' assignments · mean change '+(gain/count).toFixed(2)+' percentage points · peak '+peak+' · at cap '+cap);
});
