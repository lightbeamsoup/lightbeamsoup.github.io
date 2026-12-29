import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {projects} from './projects.js';
import {hire,person,jobs} from './company.js';
import {readBoard,prepareBoard,requestMatch,dispatch,report,deed,dedicate,give,outingAccess,setRoutine} from './board.js';
import {weeklyOffers,weeklyOffer,weeklyHelp,grantWeekly} from './service-week.js';
import {activityCredit} from './activity-credit.js';
import {advice} from './guidance.js';
import {permanent} from './permanent.js';

const now=Date.UTC(2026,5,29,6),later=now+14*86400000;
function town(age=2){
  const s=fresh(now,7);
  Object.assign(s,{landing:'quay',hauled:true,car:age>=2?'people':null,third:true});
  if(age===3)s.age.results.exchange={};
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  s.board.day.offers=['flour','rescue','timber'];
  prepareBoard(s,now); // Issue the fixed test board’s daily slips before checking carry.
  return s;
}
const reload=s=>{s.board=readBoard(JSON.parse(JSON.stringify(s.board)))};
const wire=s=>permanent(s).find(e=>e.id==='per-project-wire');
const stores=s=>[s.timber,s.flour,s.ore];
function permutations(ids){
  if(!ids.length)return [[]];
  return ids.flatMap(id=>permutations(ids.filter(k=>k!==id)).map(rest=>[id,...rest]));
}

test('All 27 civic plans retain three distinct steps and one player decision in every contribution order',()=>{
  let trials=0;
  for(const p of projects){
    const townAge=p.age,s=town(townAge),w=s.board.week;
    w.id=p.id;
    const required=p.steps.map(t=>t.kind);
    const offers=weeklyOffers(s);
    assert.equal(offers.length,3);
    assert.deepEqual(new Set(offers.map(q=>q.to)),new Set(required));
    for(const q of offers){
      assert.ok(!required.includes(q.from));
      assert.ok(jobs.includes(q.from));
      const orders=permutations([...required,q.from]);
      for(const renewal of [false,true])for(const order of orders){
        const t=structuredClone(s),b=t.board;
        if(renewal)b.built[p.id]=p.choices[0].id;
        t.company.fields.mara=63;
        assert.ok(grantWeekly(t,q,'mara',q.from));
        assert.equal(grantWeekly(t,q,'mara',q.from),false);
        assert.deepEqual(b.week.done,[]);
        const pending=new Set(required);
        for(const kind of order){
          const target=kind===q.from?q.to:kind;
          const expected=pending.delete(target);
          assert.equal(!!requestMatch(t,kind).weekly,expected);
          deed(t,'project',now,kind);
          assert.equal(b.week.done.length,3-pending.size);
          assert.equal(b.week.closed,false);
          assert.equal(b.built[p.id],renewal?p.choices[0].id:undefined);
          assert.deepEqual(weeklyOffers(t),[]);
        }
        reload(t);
        assert.equal(weeklyHelp(t).used,order.indexOf(q.from)<order.indexOf(q.to));
        assert.deepEqual(new Set(t.board.week.done),new Set(required));
        assert.deepEqual(stores(t),stores(s));
        assert.equal(dedicate(t,renewal?p.choices[1].id:'renew',now),false);
        assert.ok(dedicate(t,renewal?'renew':p.choices[1].id,now));
        assert.equal(t.board.built[p.id],p.choices[Number(!renewal)].id);
        assert.equal(weeklyHelp(t).active,false);
        trials++;
      }
    }
  }
  assert.equal(trials,1296);
});

test('Woodcutting for a relay appears in the report, upgrade, activity and dispatch preview, then trains Woodcutting',()=>{
  for(const age of [2,3]){
    const s=town();
    if(age===3)s.age.results.exchange={}; // A carried project keeps its plan.
    const q=weeklyOffer(s);
    assert.equal(q.from,'timber');
    assert.equal(q.to,'repair');
    assert.ok(hire(s,'rue'));
    assert.ok(grantWeekly(s,q,'rue','timber'));
    reload(s);
    assert.match(weeklyHelp(s).line,/Rue.*Woodcutting.*Repair/);
    assert.match(wire(s).source,/Mend a crossing or Gather logs/);
    assert.equal(advice(s,3).id,'ask-timber');
    assert.match(advice(s,3).line,/Repair via Woodcutting/);
    assert.equal(outingAccess(s,'timber').source,'both');
    assert.ok(activityCredit(s,'ask-timber').some(label=>/Weekly .*Repair via Woodcutting/.test(label)));
    assert.ok(dispatch(s,'timber','mara',false,now));
    assert.match(wire(s).next,/crew report/);
    reload(s);
    const receipt=report(s,now);
    assert.match(receipt.text,/Repair via Woodcutting/);
    assert.deepEqual(s.board.week.done,['repair']);
    assert.deepEqual(s.board.day.done,['timber']);
    assert.deepEqual(s.board.xp.mara,['timber']);
    assert.equal(outingAccess(s,'timber').source,'fulfilled');
    assert.equal(dispatch(s,'repair','mara',false,now),false);
    assert.equal(requestMatch(s,'timber').weekly,null);
    assert.ok(weeklyHelp(s).used);
    assert.ok(!weeklyHelp(s).active);
  }
});

test('A busy or untrained resident cannot grant a route. A qualified resident can leave after helping',()=>{
  const s=town(),q=weeklyOffer(s);
  assert.equal(grantWeekly(s,q,'rue','timber'),false);
  assert.ok(hire(s,'rue'));
  assert.equal(grantWeekly(s,q,'rue','repair'),false);
  assert.equal(grantWeekly(s,q,'rue','survey'),false);
  s.company.fields.rue=1<<jobs.indexOf('repair');
  s.company.teams.crewRiver=['rue','mara'];
  assert.ok(dispatch(s,'survey','crewRiver',false,now));
  assert.equal(grantWeekly(s,q,'rue','repair'),false);
  s.board.away=null;
  assert.ok(grantWeekly(s,q,'rue','repair'));
  assert.ok(dispatch(s,'survey','crewRiver',false,now));
  assert.equal(weeklyHelp(s).member,'rue');
  assert.equal(weeklyHelp(s).active,true);
  assert.ok(give(s,'timber',now));
  assert.equal(s.timber,2);
  assert.equal(s.board.favor,true);
  assert.equal(give(s,'timber',now),false);
  assert.deepEqual(s.board.week.done,['repair']);
  assert.deepEqual(s.board.day.done,['timber']);
});

test('An established order needs a matching live request and never generates a second class or second step',()=>{
  const s=town();
  s.age.results.exchange={};
  assert.ok(grantWeekly(s,weeklyOffer(s),'tess','repair'));
  s.company.teams.crewRiver=['mara','tess'];
  s.board.best['2-timber']=4;
  const before=stores(s);
  assert.ok(setRoutine(s,'crewRiver','timber',now));
  assert.deepEqual(s.board.week.done,['repair']);
  assert.deepEqual(s.board.day.done,['timber']);
  assert.deepEqual(stores(s),before);
  reload(s);
  const snapshot=structuredClone(s);
  for(let n=0;n<10;n++)prepareBoard(s,now);
  assert.deepEqual(s,snapshot);
  assert.equal(give(s,'timber',now),false);
});

test('A plan carries over unspent, survives a missed week and leaves the project on renewal',()=>{
  const s=town(),q=weeklyOffer(s);
  assert.ok(grantWeekly(s,q,'tess','repair'));
  assert.equal(prepareBoard(s,later),false);
  assert.equal(weeklyHelp(s).active,true);
  for(const k of ['survey','ore','repair'])deed(s,'project',later,k);
  assert.equal(weeklyHelp(s).used,false);
  assert.equal(weeklyHelp(s).active,false);
  assert.deepEqual(weeklyOffers(s),[]);
  assert.ok(dedicate(s,'dispatch',later));
  assert.ok(prepareBoard(s,later+86400000*7));
  assert.equal(weeklyHelp(s),null);
  assert.equal(grantWeekly(s,q,'tess','repair'),false);
});

test('Malformed or stale weekly help cannot change the required jobs',()=>{
  const s=town(),q=weeklyOffer(s);
  const before=structuredClone(s.board.week);
  assert.ok(grantWeekly(s,q,'tess','repair'));
  const help=s.board.week.help;
  for(const bad of [{id:'road'},{to:'timber'},{member:'__proto__'},{member:['tess']},{kind:'rescue'}]){
    s.board.week.help={...help,...bad};
    reload(s);
    assert.deepEqual(s.board.week,before);
    assert.equal(requestMatch(s,'timber').weekly,null);
  }
  s.board.week.help={...help,used:true,from:'flour',excess:'ignored'};
  reload(s);
  assert.deepEqual(s.board.week.help,help);
  assert.equal(requestMatch(s,'flour').weekly,null);
  assert.equal(weeklyHelp(s).active,true);
  assert.equal(person(weeklyHelp(s).member),'Tess');
});

test('Across all 216 mature-board combinations, service adds at most one distinct daily overlap',()=>{
  let combinations=0,base=0,assisted=0;
  for(const p of projects){
    const s=town(p.age);
    s.board.week.id=p.id;
    s.company.fields.mara=63;
    for(const grant of weeklyOffers(s)){
      const t=structuredClone(s);
      assert.ok(grantWeekly(t,grant,'mara',grant.from));
      for(const a of ['repair','flour'])for(const b of ['survey','rescue'])for(const c of ['ore','timber']){
        const daily=[a,b,c];
        const normal=daily.filter(k=>requestMatch(s,k).weekly).length;
        const combined=new Set(daily.filter(k=>requestMatch(t,k).weekly).map(k=>k===grant.from?grant.to:k)).size;
        assert.ok(normal<=combined&&combined<=Math.min(3,normal+1));
        combinations++;
        base+=normal;
        assisted+=combined;
      }
    }
  }
  assert.deepEqual([combinations,base,assisted],[216,324,388]);
});

test('Finishing the original while a substitute is away leaves one mark and the real expedition reward',()=>{
  const s=town();
  assert.ok(grantWeekly(s,weeklyOffer(s),'tess','repair'));
  assert.ok(dispatch(s,'timber','mara',false,now));
  deed(s,'gear',now);
  assert.deepEqual(s.board.week.done,['repair']);
  assert.equal(weeklyHelp(s).active,false);
  assert.equal(requestMatch(s,'timber').weekly,null);
  reload(s);
  const receipt=report(s,now);
  assert.doesNotMatch(receipt.text,/Repair via Woodcutting/);
  assert.deepEqual(s.board.week.done,['repair']);
  assert.deepEqual(s.board.day.done,['timber']);
  assert.deepEqual(s.board.xp.mara,['timber']);
  assert.equal(weeklyHelp(s).used,false);
  assert.equal(weeklyOffer(s),null);
});

test('First train switches an untouched project with a plan but protects a step earned through the plan',()=>{
  for(const contribute of [true,false]){
    const s=town(1);
    assert.equal(weeklyOffer(s).id,'road');
    assert.ok(grantWeekly(s,weeklyOffer(s),'tess','repair'));
    if(contribute)deed(s,'power',now);
    s.car='people';
    prepareBoard(s,now);
    assert.equal(s.board.week.id,contribute?'road':'wire');
    assert.deepEqual(s.board.week.done,contribute?['timber']:[]);
    assert.equal(weeklyHelp(s)?.used,contribute||undefined);
  }
});
