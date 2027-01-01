import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move} from './campaign.js';
import {prepareBoard} from './board.js';
import {people,crewIds,arrange,hire,jobs,register,seats,readCompany,onField} from './company.js';
import {toggleWatches,runMandates} from './mandates.js';
import {setOperation} from './operations.js';
import {houseIds} from './guild-charters.js';
import {writeStanding} from './standing.js';
import {postSquad} from './guild-command.js';
import {route} from './industry.js';
import {connectionIds} from './connection.js';
import {signSchool,appoint} from './mastery.js';
import {teachRecruits} from './mentoring.js';
import {flightOpen,startFlight,flightPlan,advanceFlight,landing,launch,closeOptions,timetable,approach} from './flight.js';
import {flightPages} from './flight-ui.js';
import {paintFlight} from './flight-art.js';

function town(station='passage'){
  const now=Date.UTC(2026,5,1,8);
  const s=Object.assign(fresh(now,31),{wheel:'oak',machine:'saw',orin:true,landing:'mill',taught:true,
    second:true,hauled:true,tunnel:true,third:true,power:true,ending:'keeper',car:'people'});
  s.almanac.zone='UTC';
  Object.assign(s.age.results,{reedbank:{},forge:{},pass:{},seam:{},apprentice:{},convoy:{},
    exchange:{},cJunction:{stop:'market'},cRide:{},cContract:{train:'freight'},
    cDesk:{},cHandoff:{line:'school'},cSignature:{}});
  if(station)s.age.results.cStation={dedication:station};
  prepareBoard(s,now);
  for(const id of Object.keys(people))hire(s,id);
  for(const [i,id] of crewIds(s).entries()){
    for(const h of s.company.enlisted.slice(i*2,i*2+2))assert.ok(arrange(s,id,h,'add'));
  }
  for(const h of register(s))s.company.fields[h]=63;
  for(const k of jobs)s.board.best['1-'+k]=4;
  for(const h of houseIds(s))assert.ok(setOperation(s,h,'balanced'));
  return s;
}
const both=[true,false],paths=['passage','freight'],lanes=['ridge','river'];
test('The same 128 relief timetables and every landing work on both dedications without a deputy',()=>{
  const results=[0,0,0],order=['watch','porter'];
  for(const train of ['people','freight'])for(const signal of ['school','yard','runner','both'])
    for(const storm of both)for(const lane of lanes)for(const guideBusy of both)for(const transferUsed of both){
      const f={train,lane,storm,guideBusy,transferUsed,signal};
      const sizes=paths.map((path,i)=>{
        const line=timetable(f,path,signal),schedule={...f,path,[path]:line};
        assert.equal(line.direct,lane==='ridge'&&!storm);
        assert.equal(line.orders.includes(order[i]),!line.direct&&(i?transferUsed:guideBusy));
        assert.equal(line.orders.includes('runner'),!line.direct&&signal!=='both'&&signal!==(i?'yard':'school'));
        const trial=launch(schedule);
        assert.equal(advanceFlight(trial,'fly'),false);
        for(const id of line.orders){
          assert.ok(advanceFlight(trial,id));
          assert.ok(!advanceFlight(trial,id));
        }
        assert.equal(trial.stage,'approach');
        assert.equal(approach(trial),line.direct?'ridge':i?'anchor':'flags');
        const task=landing(trial).choices;
        const wrong=task.find(c=>!c.correct);
        assert.ok(advanceFlight(trial,wrong.id));
        assert.ok(!trial.landed);
        assert.ok(advanceFlight(trial,'escort'));
        assert.ok(!advanceFlight(trial,'escort'));
        for(let n=0;n<2&&trial.stage==='approach';n++){
          const good=landing(trial).choices.filter(c=>c.correct);
          assert.equal(good.length,1);
          assert.ok(advanceFlight(trial,good[0].id));
        }
        assert.ok(trial.landed&&trial.safe);
        assert.equal(trial.stage,'return');
        for(const [id] of closeOptions(trial)){
          const copy=structuredClone(trial);
          assert.ok(advanceFlight(copy,id));
          assert.equal(copy.stage,'complete');
          assert.ok(!advanceFlight(copy,id));
        }
        return line.orders.length;
      });
      results[1+Math.sign(sizes[0]-sizes[1])]++;
    }
  assert.deepEqual(results,[30,68,30]);
});
test('Across the same 128 timetables each trained deputy solves 48 familiar ground duties and no confirmations',()=>{
  const ida={member:'ida'},jo={member:'jo'};
  for(const [guide,porter,expected] of [[ida,null,[48,68,12]],[null,jo,[12,68,48]],[ida,jo,[24,80,24]]]){
    const scores=[0,0,0],uses=[0,0];
    for(const train of ['people','freight'])for(const signal of ['school','yard','runner','both'])
      for(const storm of both)for(const lane of lanes)for(const guideBusy of both)for(const transferUsed of both){
        const f={train,lane,storm,guideBusy,transferUsed};
        const n=paths.map((path,i)=>{
          const plan=timetable(f,path,signal,i?porter:guide);
          if(plan.cover)uses[i]++;
          assert.equal(plan.orders.includes('runner'),timetable(f,path,signal).orders.includes('runner'));
          return plan.orders.length;
        });
        scores[1+Math.sign(n[0]-n[1])]++;
      }
    assert.deepEqual(scores,expected);
    assert.deepEqual(uses,[guide?48:0,porter?48:0]);
  }
});
function method(s,house,kind,team,second){
  const methods=s.board.service.operations.methods??={};
  methods[house]={active:{kind,team,member:seats(s,team)[0],second,pupil:seats(s,second)[0]}};
}
test('Sending the only squad removes its method. Reposting a practiced replacement restores the ground option',()=>{
  const s=town();
  method(s,'crossing','rescue','crewPost','crewWatch');
  const f=startFlight(s);
  assert.equal(f.team,'crewSky');
  const p=flightPlan(s,f);
  assert.equal(p.passage.cover.team,'crewPost');
  assert.deepEqual(p.passage.orders,[]);
  f.team='crewPost';
  const alone=flightPlan(s,f);
  assert.match(alone.impacts.join(' '),/No free squad/);
  assert.equal(alone.passage.cover,null);
  assert.deepEqual(alone.passage.orders,['watch']);
  assert.ok(postSquad(s,'crewWatch','crossing'));
  const restored=flightPlan(s,f);
  assert.equal(restored.passage.cover.team,'crewWatch');
  s.board.run={hero:'crewWatch',kind:'timber'};
  assert.equal(flightPlan(s,f).passage.cover,null);
  assert.ok(!postSquad(s,'crewWatch','home'));
});
test('A signed repair crew can replace the porter only. Keep missing confirmations and occupied bookings',()=>{
  const s=town('freight');
  method(s,'high','repair','crewRidge','crewRail');
  const f=startFlight(s);
  assert.equal(f.path,'freight');
  assert.equal(flightPlan(s,f).freight.cover,null);
  f.transferUsed=true;
  const p=flightPlan(s,f);
  assert.equal(p.freight.cover.team,'crewRidge');
  assert.deepEqual(p.freight.orders,['runner']);
  s.board.away={hero:'crewRidge',kind:'timber'};
  const changed=flightPlan(s,f);
  assert.deepEqual(changed.freight.orders,['runner','porter']);
  assert.equal(changed.freight.cover,null);
  assert.deepEqual(p.freight.orders,['runner']);
});
test('A Legacy graduate carries one known duty only when the Master is away. The graduate cannot also fly',()=>{
  const now=Date.UTC(2026,6,1,9);
  const s=fresh(now,98);
  for(const k of 'oak loaves keeper saw work mill teach cast haul send-pip power ring people'.split(' '))
    assert.ok(move(s,k,now));
  for(const k of ['reedbank','forge','survey',...route,...connectionIds])s.age.results[k]={};
  prepareBoard(s,now);
  s.company=readCompany({enlisted:['ida','rue','jo','fen'],
    teams:{crewRiver:['ida','rue'],crewRail:['jo','fen']}});
  s.leader=null;
  s.board.xp.pip=['survey'];
  onField(s,'pip','survey');
  teachRecruits(s,[['ida','pip','survey']]);
  onField(s,'jo','survey');
  assert.ok(signSchool(s,'pip','light'));
  assert.ok(appoint(s,'crewRiver','pip'));
  assert.ok(setOperation(s,'home','balanced'));
  method(s,'home','survey','crewRiver','crewRail');
  const f=startFlight(s);
  assert.equal(f.team,'crewRail');
  assert.ok(!flightPlan(s,f).passage.cover?.founder);
  s.board.away={hero:'pip'};
  const before=structuredClone(s),p=flightPlan(s,f);
  assert.equal(p.passage.cover.founder,'pip');
  assert.equal(p.passage.cover.member,'ida');
  assert.deepEqual(p.passage.orders,['runner']);
  f.team='crewRiver';
  assert.notEqual(flightPlan(s,f).passage.cover?.member,'ida');
  assert.deepEqual(s,before);
});
test('A held pilot stays with the actual crew. The rehearsal previews the local fallback and keeps that booking',()=>{
  const s=town();
  assert.ok(toggleWatches(s,true));
  writeStanding(s.board,[{hero:'crewPost',kind:'rescue'}]);
  s.board.day.offers=['survey','repair','timber'];
  runMandates(s,Date.UTC(2026,5,1,8));
  const before=structuredClone(s),f=startFlight(s),p=flightPlan(s,f);
  assert.equal(p.passage.cover.team,'crewPost');
  assert.equal(p.passage.cover.title,'Return pilot');
  assert.deepEqual(p.passage.orders,[]);
  f.team='crewPost';
  const changed=flightPlan(s,f);
  assert.equal(changed.passage.cover,null);
  assert.deepEqual(changed.passage.orders,['watch']);
  assert.match(changed.impacts.join(' '),/Return pilot needs its crew/);
  assert.deepEqual(before,s);
});
const ui={btn:(id,t,u='')=>id+t+u,cols:(a,b)=>a+b,heading:(a,b)=>a+b,tag:String,para:String,small:String,esc:String};
test('Exchange help is optional on both routes. Only one outstanding ground order can change',()=>{
  const offices=['Shared dispatch office','Ironfall workshop','Larkspur workshop','Seasonal service'];
  for(const [i,office] of offices.entries())for(const trained of both){
    const s=town();
    s.age.results.exchange={office};
    if(trained){
      method(s,'crossing','rescue','crewPost','crewWatch');
      method(s,'high','repair','crewRidge','crewRail');
    }
    const before=structuredClone(s),base=startFlight(s),hits=[0,0];
    assert.equal(base.transferUsed,false);
    assert.equal(base.callOffice,false);
    for(const line of ['school','yard','runner','both'])for(const lane of lanes)
      for(const storm of both)for(const guideBusy of both)for(const transferUsed of both){
        const draft={...base,line,lane,storm,guideBusy,transferUsed};
        const normal=flightPlan(s,draft),help=flightPlan(s,{...draft,callOffice:true});
        assert.equal(help.signal,line);
        assert.equal(help.transferUsed,transferUsed);
        assert.equal(help.guideBusy,guideBusy);
        for(const [index,path] of paths.entries()){
          const a=normal[path],b=help[path],job=['runner','porter','watch',a.orders[1]][i];
          const used=a.orders.includes(job);
          const unchanged=timetable(draft,path,line,a.cover);
          assert.deepEqual(a.orders,unchanged.orders);
          assert.equal(a.assisted,undefined);
          assert.equal(a.offer,used?job:null);
          assert.deepEqual(a.cover,b.cover);
          assert.equal(a.direct,b.direct);
          assert.equal(b.assisted,used?job:undefined);
          assert.deepEqual(b.orders,a.orders.filter(id=>id!==job));
          if(used)hits[index]++;
          const flight=launch({...help,path});
          if(used)assert.equal(advanceFlight(flight,job),false);
          for(const id of b.orders)assert.ok(advanceFlight(flight,id));
          assert.equal(flight.stage,'approach');
          assert.equal(approach(flight),approach({...normal,path}));
        }
      }
    assert.deepEqual(hits,trained&&i?[0,0]:[[24,24],[0,24],[24,0],[12,12]][i]);
    assert.deepEqual(before,s);
  }
});
test('A shared runner and a signed watch each handle a different job. The agreement stays local to the rehearsal',()=>{
  const s=town(),pages=flightPages(ui);
  const go=id=>{
    assert.equal(pages.select(s,id),'flight');
    return pages.views.flight(s);
  };
  assert.doesNotMatch(go('flight'),/flight-callOffice/);
  assert.equal(pages.select(s,'flight-callOffice'),null);
  s.age.results.exchange={office:'Shared dispatch office'};
  s.age.results.cHandoff.line='runner';
  method(s,'crossing','rescue','crewPost','crewWatch');
  const before=structuredClone(s);
  assert.match(go('flight'),/Use agreement/);
  const plan=go('flight-callOffice');
  assert.match(plan,/Covered · A clerk carries the signed list/);
  assert.doesNotMatch(plan,/School confirms|Yard confirms/);
  const restore=pages.snapshot();
  assert.match(go('flight-callOffice'),/Use agreement/);
  restore();
  assert.match(go('flight-launch'),/Read the landing flags/);
  assert.equal(pages.select(s,'flight-callOffice'),null);
  go('flight-do-mark0');
  go('flight-do-guide');
  assert.match(go('flight-compare'),/Agreement on/);
  assert.match(go('flight-line-both'),/The line confirms this list/);
  assert.match(go('flight-storm'),/clear ridge needs no ground orders/);
  assert.match(go('flight'),/Use agreement/);
  assert.deepEqual(s,before);
});
test('Rehearsal works before the final dedication and afterwards. Training room and all choices preserve the town',()=>{
  for(const station of [null,...paths]){
    const s=town(station);
    assert.equal(flightOpen(s),true);
    writeStanding(s.board,[{hero:'crewRiver',kind:'timber'},{hero:'crewPost',kind:'rescue'}]);
    const before=structuredClone(s),pages=flightPages(ui);
    const read=()=>{
      const html=pages.views.flight(s);
      assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
      return html;
    };
    const go=id=>{
      assert.equal(pages.select(s,id),'flight');
      return read();
    };
    assert.match(go('flight'),/Medicine by air/);
    assert.match(go('flight-team-crewPost'),/No free squad/);
    assert.match(go('flight-line-yard'),/Testing · Yard line/);
    assert.match(go('flight-line-both'),/Testing · Both lines/);
    assert.match(go('flight-line-saved'),/Relief flight · School line/);
    go('flight-path-passage');
    const restore=pages.snapshot();
    go('flight-launch');
    assert.equal(pages.select(s,'flight-storm'),null);
    go('flight-do-watch');
    assert.match(go('flight-do-mark0'),/Medicine delivered/);
    assert.match(go('flight-do-guide'),/all-clear/);
    go('flight-compare');
    go('flight-transferUsed');
    go('flight-launch');
    go('flight-do-porter');
    go('flight-do-runner');
    go('flight-do-mark1');
    go('flight-do-mark2');
    assert.match(go('flight-do-crane'),/all-clear/);
    restore();
    assert.match(read(),/Rehearse with Post Runners/);
    assert.deepEqual(s,before);
  }
});
test('A late town can use a model with no free teams. Busy teams never leave their real expedition',()=>{
  const s=town(),pages=flightPages(ui);
  s.board.run={hero:'crewSky',kind:'ore'};
  assert.equal(pages.select(s,'flight'),'flight');
  assert.equal(pages.select(s,'flight-team-crewSky'),null);
  s.company.teams={};
  pages.select(s,'flight');
  assert.match(pages.views.flight(s),/Model airship/);
  assert.equal(pages.select(s,'flight-launch'),'flight');
  assert.equal(s.board.run.hero,'crewSky');
  delete s.age.results.cSignature;
  delete s.age.results.cStation;
  assert.equal(pages.select(s,'flight'),null);
});
test('The ship, signal flags, winch and sheltered approach draw at native pixel resolution',()=>{
  let dots=0;
  const g={createLinearGradient:()=>({addColorStop:()=>{}}),fillRect(...args){
    assert.ok(args.every(Number.isInteger));dots++;
  }};
  const s=town();
  for(const path of paths)for(const storm of both)for(const landed of both){
    const p=flightPlan(s,{...startFlight(s),path,storm});
    paintFlight({getContext:()=>g},{...p,landed});
  }
  assert.ok(dots>12000);
});
