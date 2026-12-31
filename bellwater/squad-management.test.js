import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,plan,work} from './board.js';
import {applicants,arrange,crewIds,crewPlan,founders,hire,jobs,onField,people,pin,readCompany,register,seats} from './company.js';
import {crewFocus,focusOrders} from './guild-command.js';
import {manageSquad,predictSquad,refreshSquads,staffing} from './squad-management.js';

const now=Date.UTC(2026,5,10,12),river='crewRiver',rail='crewRail',sky='crewSky';
function town(){
  const s=Object.assign(fresh(now,29),{wheel:'oak',orin:true,second:true,taught:true,car:'people'});
  s.age.results={reedbank:{},seam:{},apprentice:{},pass:{},convoy:{},exchange:{}};
  prepareBoard(s,now);
  s.company.chapters={home:{focus:'repair'}};
  return s;
}
const hireAll=s=>applicants(s).forEach(h=>assert.ok(hire(s,h)));
const reload=s=>s.company=readCompany(JSON.parse(JSON.stringify(s.company)));
const allSeats=s=>crewIds(s).flatMap(id=>seats(s,id));

test('Staffing is opt-in after the exchange and ignores charters that are still locked',()=>{
  const s=town();
  hireAll(s);
  delete s.age.results.exchange;
  const before=structuredClone(s);
  assert.equal(predictSquad(s,river,'auto'),null);
  assert.equal(manageSquad(s,river,'auto'),false);
  assert.deepEqual(refreshSquads(s),[]);
  assert.deepEqual(s,before);
  s.age.results.exchange={};
  assert.equal(manageSquad(s,sky,'auto'),false);
  assert.equal(manageSquad(s,'constructor','auto'),false);
  assert.equal(manageSquad(s,river,'assisted'),false);
  assert.equal(manageSquad(s,river,'missing'),false);
  assert.deepEqual(staffing(s,river),{mode:'personal',locks:[]});
  assert.deepEqual(seats(s,river),[]);
  assert.ok(manageSquad(s,river,'auto'));
  assert.ok(seats(s,river).every(h=>!founders.includes(h)));
  const selected=seats(s,river);
  assert.ok(manageSquad(s,river,'personal'));
  assert.deepEqual(seats(s,river),selected);
  assert.equal(s.company.management,undefined);
  reload(s);
  assert.deepEqual(staffing(s,river),{mode:'personal',locks:[]});
});

test('Assisted retains a player captain and locked companions, while volunteers can follow changing chapter priorities',()=>{
  const s=town();
  hireAll(s);
  s.company.teams[river]=['mara','noll'];
  s.company.teams[rail]=['rue','tess'];
  assert.equal(predictSquad(s,river,'assisted',['tess']),null);
  assert.equal(predictSquad(s,river,'assisted',['noll','noll']),null);
  const snapshot=structuredClone(s);
  const preview=predictSquad(s,river,'assisted',['noll']);
  assert.deepEqual(s,snapshot);
  assert.equal(crewFocus(s,river),'repair');
  assert.deepEqual(preview.slice(0,2),['mara','noll']);
  assert.ok(preview.some(h=>people[h].kind==='repair'));
  assert.ok(manageSquad(s,river,'assisted',['noll']));
  assert.deepEqual(seats(s,river),preview);
  assert.equal(arrange(s,river,'noll','drop'),false);
  reload(s);
  assert.deepEqual(staffing(s,river),{mode:'assisted',locks:['noll']});
  s.company.chapters.home.focus='survey';
  assert.deepEqual(refreshSquads(s),[river]);
  assert.equal(seats(s,river)[0],'mara');
  assert.ok(seats(s,river).includes('noll'));
  assert.ok(seats(s,river).includes('ida'));
  assert.deepEqual(seats(s,rail),['rue','tess']);
  assert.deepEqual(refreshSquads(s),[]);
});

test('Autonomous captain selection distinguishes field credentials from home lessons and protects pins and active crews',()=>{
  const s=town();
  hireAll(s);
  s.company.teams[rail]=['mara','rue'];
  s.company.teams[river]=['sol'];
  assert.ok(pin(s,'sol'));
  assert.ok(pin(s,'noll'));
  s.company.fields.sol=63;
  s.company.atHome={sol:63};
  for(const k of ['ore','repair','survey'])onField(s,'jo',k);
  s.board.away={hero:'jo',kind:'timber'};
  assert.ok(manageSquad(s,river,'auto'));
  assert.ok(!seats(s,river).includes('jo'));
  assert.ok(!seats(s,river).includes('noll'));
  assert.ok(seats(s,river).includes('sol'));
  const current=seats(s,river);
  s.board.run={hero:current[0]};
  s.board.away=null;
  assert.equal(predictSquad(s,river,'personal'),null);
  assert.equal(manageSquad(s,river,'auto'),false);
  assert.deepEqual(refreshSquads(s),[]);
  s.board.run={hero:river};
  assert.deepEqual(refreshSquads(s),[]);
  assert.deepEqual(seats(s,river),current);
  s.board.run=null;
  assert.deepEqual(refreshSquads(s),[river]);
  assert.equal(seats(s,river)[0],'jo');
  assert.ok(seats(s,river).includes('sol'));
  assert.ok(!seats(s,river).includes('noll'));
  assert.deepEqual(seats(s,rail),['mara','rue']);
  assert.deepEqual(refreshSquads(s),[]);
});

test('An empty Auto crew waits for two volunteers. Hires can form a crew with no free lesson or job',()=>{
  const s=town();
  assert.ok(manageSquad(s,river,'auto'));
  assert.ok(hire(s,'rue'));
  assert.deepEqual(refreshSquads(s),[]);
  assert.deepEqual(seats(s,river),[]);
  reload(s);
  assert.deepEqual(staffing(s,river),{mode:'auto',locks:[]});
  assert.ok(hire(s,'ida'));
  const before=structuredClone(s);
  assert.deepEqual(refreshSquads(s),[river]);
  assert.deepEqual(seats(s,river).sort(),['ida','rue']);
  before.company.teams[river]=seats(s,river);
  assert.deepEqual(s,before);
  assert.deepEqual(refreshSquads(s),[]);
});

test('All six crews can staff at their first charter. Keep the reserve and existing field limits for every focus',()=>{
  for(const focus of jobs){
    const s=town();
    s.company.chapters={home:{focus},high:{focus},crossing:{focus}};
    for(const stop of ['exchange','cJunction','cRide','cDesk','cSignature','cStation']){
      s.age.results[stop]={};
      hireAll(s);
      for(const id of crewIds(s)){
        if(staffing(s,id).mode==='personal')assert.ok(manageSquad(s,id,'auto'));
      }
      refreshSquads(s);
      const all=allSeats(s);
      assert.equal(all.length,new Set(all).size);
      assert.ok(all.every(h=>!founders.includes(h)));
      assert.ok(all.length<register(s).length-founders.length);
      for(const id of crewIds(s)){
        const size=seats(s,id).length;
        assert.ok(size>=2&&size<=4,stop+' · '+id+' · '+size);
      }
      reload(s);
    }
    assert.equal(crewIds(s).length,6);
    const ordinary=structuredClone(s);
    delete ordinary.company.management;
    ordinary.company.doctrines=Object.fromEntries(crewIds(s).map(id=>[id,focusOrders[focus]]));
    for(const k of jobs)for(const id of crewIds(s)){
      assert.deepEqual(crewPlan(s,id,k),crewPlan(ordinary,id,k));
      assert.deepEqual(plan(s,k,id,false,now),plan(ordinary,k,id,false,now));
    }
    assert.deepEqual(refreshSquads(s),[]);
    assert.deepEqual(s.board,ordinary.board);
  }
});

test('Autonomous packing uses one owned tool when the slot is open. A chosen tool and a treaty loan each have priority',()=>{
  const s=town();
  hireAll(s);
  assert.ok(manageSquad(s,river,'auto'));
  assert.ok(!plan(s,'repair',river,false,now).packed);
  s.board.tools=['line','shield','lamp'];
  s.board.patterns=['line','shield'];
  const before=structuredClone(s);
  for(const k of jobs){
    const packed=plan(s,k,river,false,now),manual=structuredClone(s);
    const tool=work[k][3];
    assert.ok(packed.packed);
    assert.equal(packed.kit.tool,tool);
    assert.ok(!packed.kit.loan);
    assert.ok(manageSquad(manual,river,'personal'));
    manual.company.doctrines={[river]:focusOrders[crewFocus(s,river)]};
    manual.board.tool=tool;
    const control=plan(manual,k,river,false,now);
    assert.deepEqual(packed.kit,control.kit);
    assert.deepEqual(packed.decision,control.decision);
    assert.equal(packed.odds,control.odds);
    assert.equal(packed.points,control.points);
    manual.board.tool=null;
    assert.ok(manageSquad(manual,river,'assisted'));
    assert.ok(!plan(manual,k,river,false,now).packed);
  }
  assert.deepEqual(s,before);
  s.borough.accords.larkspur='gear';
  const loan=plan(s,'repair',river,false,now);
  assert.equal(loan.kit.tool,'line');
  assert.ok(loan.kit.loan&&!loan.packed);
  s.board.tool='shield';
  const chosen=plan(s,'repair',river,false,now);
  assert.equal(chosen.kit.tool,'shield');
  assert.ok(!chosen.packed&&!chosen.kit.loan);
});

test('When a new chapter priority frees a specialist, another idle team can use that volunteer in the same review',()=>{
  const s=town();
  s.age.results.cJunction={};
  for(const h of ['rue','noll','sol','fen','ida','ivo'])hire(s,h);
  s.company.fields={rue:47,noll:14,sol:56,fen:37,ida:22,ivo:30};
  s.company.teams.crewWatch=['sol','noll'];
  s.company.teams.crewPost=['ivo','fen'];
  s.company.management={crewWatch:{mode:'auto'},crewPost:{mode:'auto'}};
  s.company.chapters={home:{focus:'ore'},crossing:{focus:'rescue'}};
  reload(s);
  assert.deepEqual(refreshSquads(s),['crewWatch','crewPost']);
  assert.ok(seats(s,'crewWatch').includes('ivo'));
  assert.ok(seats(s,'crewPost').includes('sol'));
  assert.deepEqual(refreshSquads(s),[]);
});
