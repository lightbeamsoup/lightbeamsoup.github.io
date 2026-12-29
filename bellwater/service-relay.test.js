import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {deed,dedicate,dispatch,donationCost,give,homePreview,leave,packBoard,prepareBoard,readBoard,
  report,resource,setRoutine,step} from './board.js';
import {arrange,hire,jobs,readCompany} from './company.js';
import {room} from './settlement.js';
import {actions} from './wisp.js';
import {projects} from './projects.js';
import {dailyNote,postSlips,slipFor,stepOptions,weekNote} from './service.js';
import {grantWeekly,weeklyOffer} from './service-week.js';

const now=Date.UTC(2026,4,12,7),day=86400000;
const kinds=p=>p.steps.map(t=>t.kind);
const stock=s=>({flour:s.flour,ore:s.ore,timber:s.timber});
function town(age,id,staff=true){
  const s=fresh(now,33);
  s.almanac.zone='UTC';
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,
    hauled:true,tunnel:true,power:true,third:true,car:age===1?null:'people',flour:0,timber:0,ore:0});
  if(age===3)s.age.results.exchange={};
  prepareBoard(s,now);
  s.board.week.id=id;
  // A carried river project with no contributions can start in Industry
  // after the initial railway projects have all been dedicated.
  if(age===2&&projects.find(p=>p.id===id).age===1)
    for(const p of projects.filter(p=>p.age===2))s.board.built[p.id]=p.choices[0].id;
  if(staff)for(const h of ['rue','noll']){
    assert.ok(hire(s,h));
    s.company.fields[h]=63;
  }
  return s;
}
function offer(s,kind){
  const offers=[['repair','flour'],['survey','rescue'],['ore','timber']].map(pair=>pair.includes(kind)?kind:pair[0]);
  s.board.day={since:s.board.day.since,offers,done:[]};
  postSlips(s);
}
function reload(s){
  const b=s.board;
  s.board=readBoard(JSON.parse(JSON.stringify(b.run?packBoard(b):b)));
  s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
}
function orders(a){
  return a.length?a.flatMap(k=>orders(a.filter(v=>v!==k)).map(rest=>[k,...rest])):[[]];
}

// Model only direct work and the one earned home contribution. Test the
// live credit path, including optional failed searches on ordinary requests.
test('432 project journeys keep quest credit, deliveries, XP and the first lunch separate from reserve contributions',()=>{
  let cases=0,helpers=0,previews=0;
  for(const age of [1,2,3])for(const p of projects.filter(p=>p.age<=age)){
    for(const order of orders(kinds(p)))for(const staff of [false,true])for(const field of [false,true]){
      const s=town(age,p.id,staff),hasRelay=staff&&age>1;
      offer(s,order[0]);
      const before={...s.board.built},direct=[],daily=[],steps=[],expected=stock(s);
      let helper,followup;
      for(const k of order){
        if(steps.includes(k))continue;
        direct.push(k);
        steps.push(k);
        if(s.board.day.offers.includes(k))daily.push(k);
        if(hasRelay&&!helper&&direct.length===(age===2?2:1)){
          helper=kinds(p).find(kind=>!steps.includes(kind));
          steps.push(helper);
          helpers++;
        }
        if(field){
          const key=resource(s,k);
          expected[key]+=Math.min(1,room(s,key));
          const beforePreview=JSON.stringify(s);
          const preview=homePreview(s,k,'mara');
          assert.equal(JSON.stringify(s),beforePreview);
          assert.ok(dispatch(s,k,'mara',false,now));
          reload(s);
          const last=s.board.service.last;
          const receipt=report(s,now);
          assert.ok(receipt);
          if(preview.length){
            assert.deepEqual(s.board.service.last,preview.map(({key,member,kind})=>({key,member,kind})));
            for(const t of preview)assert.ok(receipt.text.includes(t.title));
          }else assert.equal(s.board.service.last,last);
          previews++;
          assert.equal(report(s,now),false);
        }else deed(s,'civicTest',now,k);
        const b=s.board;
        assert.deepEqual(b.week.done,steps);
        assert.equal(b.week.companion?.kind,helper);
        assert.equal(!!weekNote(s),!!helper);
        assert.deepEqual(b.day.done,daily);
        if(hasRelay){
          followup??={...b.day.companion};
          assert.equal(followup.job,order[0]);
          assert.deepEqual(b.day.companion,followup);
          assert.ok(dailyNote(s).includes(slipFor(s,followup.job).result));
          if(b.week.companion&&direct.length===(age===2?2:1)&&b.service.last.find(r=>r.key.startsWith('daily-')))
            assert.notEqual(followup.member,b.week.companion.member);
        }else assert.equal(dailyNote(s),'');
        assert.deepEqual(b.xp.mara,field?direct:[]);
        assert.deepEqual(stock(s),expected);
        assert.equal(b.favor,direct.length===1);
        b.favor=false; // spend the first lunch before any following work
        assert.deepEqual(b.built,before);
        assert.equal(b.week.closed,false);
        if(steps.length<3)assert.equal(dedicate(s,p.choices[0].id,now),false);
        reload(s);
        prepareBoard(s,now);
        assert.deepEqual(s.board.week,b.week);
        assert.deepEqual(s.board.day,b.day);
        assert.equal(s.board.favor,false);
      }
      assert.equal(direct.length,hasRelay?2:3);
      assert.equal(new Set(steps).size,3);
      assert.ok(dedicate(s,p.choices[0].id,now));
      assert.equal(dedicate(s,p.choices[1].id,now),false);
      assert.equal(s.board.built[p.id],p.choices[0].id);
      assert.equal(s.board.favor,false);
      cases++;
    }
  }
  assert.deepEqual([cases,helpers,previews],[432,180,558]);
});

test('Orders and donations cannot enlist an extra weekly worker, even if every reserve is trained',()=>{
  for(const age of [1,2,3])for(const order of [true,false]){
    const s=town(age,'road');
    offer(s,'timber');
    s.board.week.done=['survey'];
    s.board.best['1-timber']=4;
    for(const h of ['mara','tess'])assert.ok(arrange(s,'crewRiver',h,'add'));
    s.timber=6;
    if(order){
      const preview=homePreview(s,'timber','crewRiver','order');
      assert.ok(!preview.some(t=>t.type==='step'));
      assert.ok(setRoutine(s,'crewRiver','timber',now));
      assert.deepEqual(s.board.service.last,preview.map(({key,member,kind})=>({key,member,kind})));
    }
    else assert.ok(give(s,'timber',now));
    assert.deepEqual(s.board.week.done,['survey','timber']);
    assert.equal(s.board.week.companion,undefined);
    assert.equal(!!s.board.day.companion,order&&age>=2);
    assert.equal(s.timber,order?6:6-donationCost(s));
    assert.ok(s.board.favor);
    s.board.favor=false;
    reload(s);
    assert.equal(give(s,'timber',now),false);
    assert.ok(setRoutine(s,'crewRiver','timber',now));
    for(let n=0;n<4;n++)prepareBoard(s,now);
    assert.deepEqual(s.board.week.done,['survey','timber']);
    assert.equal(s.board.favor,false);
    assert.equal(s.timber,order?6:6-donationCost(s));
    assert.equal(dedicate(s,'public',now),false);
  }
});

test('Both active parties and an in-flight alternative remain reserved through reload and the first return',()=>{
  for(const resolveDispatchFirst of [true,false]){
    const s=town(3,'wire');
    offer(s,'survey');
    for(const h of ['rue','noll'])assert.ok(arrange(s,'crewRiver',h,'add'));
    assert.ok(grantWeekly(s,weeklyOffer(s),'rue','timber'));
    assert.ok(dispatch(s,'survey','crewRiver',false,now));
    assert.ok(leave(s,'timber','tess',false,now));
    reload(s);
    // Only ore is still free. Both practiced recruits are on the survey.
    assert.deepEqual(stepOptions(s),[]);
    assert.ok(hire(s,'fen'));
    s.company.fields.fen=63;
    deed(s,'seam',now);
    assert.deepEqual(s.board.week.done,['ore']);
    assert.deepEqual(stepOptions(s),[]);
    assert.equal(s.board.week.companion,undefined);
    const travel=()=>{
      let result;
      while(s.board.run){
        const a=actions(s.board.run).find(a=>!a.disabled);
        result=step(s,a.id,now);
        assert.ok(result);
      }
      assert.equal(result.kind,'timber');
    };
    if(resolveDispatchFirst)assert.ok(report(s,now));
    else travel();
    reload(s);
    assert.equal(s.board.week.companion,undefined);
    assert.equal(s.board.week.done.length,2);
    assert.ok((s.board.service.last||[]).every(t=>!['rue','noll','tess'].includes(t.member)));
    if(resolveDispatchFirst)travel();
    else assert.ok(report(s,now));
    assert.deepEqual(new Set(s.board.week.done),new Set(['ore','survey','repair']));
    assert.equal(s.board.week.done.length,3);
    assert.ok(s.board.week.help.used);
    assert.equal(s.board.week.companion,undefined);
    assert.equal(s.board.week.closed,false);
  }
});

test('A carried industry follow-up keeps its slip through the exchange and cannot repack lunch on refresh',()=>{
  const s=town(2,'wire');
  offer(s,'repair');
  const slip=slipFor(s,'repair');
  assert.ok(dispatch(s,'repair','mara',false,now));
  s.age.results.exchange={};
  const receipt=report(s,now);
  assert.ok(receipt.text.includes(slip.title));
  assert.ok(dailyNote(s).includes(slip.result));
  const weekly={...s.board.week.companion};
  assert.ok(weekly.kind);
  assert.ok(leave(s,'timber','tess',false,now));
  assert.ok(s.board.run.kit.lunch);
  s.board.run=null;
  reload(s);
  for(let i=0;i<8;i++)prepareBoard(s,now);
  assert.ok(dailyNote(s).includes(slip.result));
  assert.deepEqual(s.board.week.companion,weekly);
  prepareBoard(s,now+day);
  assert.equal(dailyNote(s),'');
  assert.deepEqual(s.board.day.done,[]);
  assert.deepEqual(s.board.week.companion,weekly);
  assert.equal(s.board.favor,false);
});

test('Practice gained through a lesson on this return cannot retroactively fill a step',()=>{
  const s=town(2,'wire',false);
  offer(s,'survey');
  assert.ok(hire(s,'rue'));
  s.board.week.done=['ore'];
  // Survey is new to the pupil. The sole other lesson available is Repair.
  s.company.fields.mara=1<<jobs.indexOf('repair');
  assert.ok(dispatch(s,'survey','mara',false,now));
  assert.ok(report(s,now));
  assert.deepEqual(s.board.week.done,['ore','survey']);
  assert.ok(s.company.fields.rue&(1<<jobs.indexOf('repair')));
  assert.equal(s.board.week.companion,undefined);
  reload(s);
  assert.equal(stepOptions(s)[0].member,'rue');
  deed(s,'shift',now);
  assert.equal(s.board.week.companion.kind,'repair');
});

test('A failed marked search leaves the home plan untouched. Only successful recovery awards the two signatures',()=>{
  const s=town(3,'archive');
  offer(s,'survey');
  s.board.lead=0;
  const plan=homePreview(s,'survey','mara');
  assert.ok(plan.some(t=>t.type==='step'));
  assert.ok(plan.some(t=>t.type==='daily'));
  const before=structuredClone(s.board.service);
  assert.ok(dispatch(s,'survey','mara',true,now));
  s.board.away.roll=100;
  reload(s);
  assert.equal(report(s,now).found,false);
  assert.deepEqual(s.board.service,before);
  assert.equal(s.board.favor,false);
  assert.deepEqual(s.board.day.done,[]);
  assert.deepEqual(s.board.week.done,[]);
  assert.deepEqual(homePreview(s,'survey','mara'),plan);
  assert.ok(dispatch(s,'survey','mara',true,now));
  s.board.away.roll=1;
  assert.ok(report(s,now).found);
  assert.deepEqual(s.board.day.done,['survey']);
  assert.equal(s.board.week.done.length,2);
  assert.deepEqual(s.board.service.last,plan.map(({key,member,kind})=>({key,member,kind})));
  assert.equal(s.board.favor,true);
  assert.equal(report(s,now),false);
});
