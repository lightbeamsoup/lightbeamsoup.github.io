import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse,move} from './campaign.js';
import {prepareBoard} from './board.js';
import {setPriority,trade,offers} from './settlement.js';
import {HOUR} from './resource-ledger.js';
import {delivery} from './industry.js';
import {planShift,policyPreview,agreementPreview,studyPreview,offerForecast} from './forecast.js';

const start=Date.parse('2026-08-24T05:00:00Z');
function town(patch={}){
  const s=Object.assign(fresh(start,42),patch);
  prepareBoard(s,start);
  return s;
}

function verify(s,key,apply){
  const baseline=structuredClone(s);
  const forecast=planShift(s,key);
  assert.ok(forecast,key);
  assert.deepEqual(s,baseline,'Never commit a preview');
  const copy=structuredClone(s);
  apply(copy);
  for(const [hours,column] of [[0,'count'],[1,'after'],[6,'six']]){
    elapse(copy,start+hours*HOUR);
    elapse(baseline,start+hours*HOUR);
    for(const row of forecast.rows){
      assert.equal(row[column],copy[row.id],key+' · '+column+' · '+row.id);
      assert.equal(row.before[column],baseline[row.id],key+' · current '+column+' · '+row.id);
      assert.equal(row.delta,row.gross-row.used-row.overflow);
    }
  }
  return forecast;
}
const direct=(s,key)=>verify(s,key,t=>assert.ok(move(t,key,start)));
const button=(key,title,body)=>key+' '+title+' '+body;

test('The wheel, first drive and landing compare actual shifts including upfront materials',()=>{
  for(const wheel of ['oak','patch']){
    const home=town();
    assert.equal(direct(home,wheel).rows[0].delta,wheel==='oak'?3:1);
    const s=town({wheel,flour:0,timber:wheel==='oak'?0:4,orin:true,ending:'keeper'});
    for(const first of ['saw','winch']){
      const f=direct(s,first),[flour,timber]=f.rows;
      assert.equal(timber.gross,first==='saw'?2:0);
      assert.equal(flour.used,1);
      assert.equal(f.ready,first==='saw'?4:wheel==='patch'?6:3);
      const stocked=town({...s,machine:first,flour:7,timber:8});
      for(const berth of ['mill','quay']){
        const [f,t,o]=direct(stocked,berth).rows;
        assert.equal(f.count,3);
        assert.equal(t.count,0);
        assert.equal(o.after,berth==='mill'?2:3);
      }
    }
  }
});

test('Preview a charter or both second drive settings including first return and full shelves',()=>{
  const s=town({wheel:'oak',machine:'winch',flour:2,timber:3,landing:'mill'});
  for(const charter of ['school','freight','orchard']){
    const plan=verify(s,charter,t=>{t.age.results.reedbank={charter}});
    if(charter==='school')assert.ok(plan.rows.every(r=>r.before.delta===r.delta));
  }
  for(const car of ['people','freight']){
    for(const full of [true,false]){
      const t=town({wheel:'patch',machine:'saw',car,landing:'quay',timber:44,
        flour:full?24:4,ore:full?24:0});
      for(const drive of ['torque','speed']){
        const result=verify(t,drive,c=>{
          delivery(c,'gear');
          c.age.results.gear={drive};
        });
        assert.match(result.oneTime,full?/stores full/:/\+1/);
        assert.equal(result.rows[1].gross,2,'The saw leaves too little space for a complete winch load');
      }
    }
  }
});

test('Order changes use the proposed flour reserve and account for idle exchanges and caps',()=>{
  for(const gear of [true,false]){
    for(const flour of [0,4,8,24]){
      const s=town({wheel:'patch',machine:'winch',landing:'mill',flour,timber:3,ore:24});
      if(gear)s.age.results.gear={drive:'torque'};
      for(const id of ['mill','timber','flour','ore']){
        if(id==='ore'&&!gear){
          assert.equal(planShift(s,'priority-ore'),null);
          continue;
        }
        verify(s,'priority-'+id,t=>assert.ok(setPriority(t,id)));
      }
      const card=policyPreview(s,'flour',button);
      assert.match(card,/Compare shifts/);
      assert.doesNotMatch(card,/undefined|NaN/);
      if(flour===4){
        assert.match(card,/Winch idle/);
        assert.match(card,/9 for the pantry/);
        assert.match(card,/Timber \+\d → \+\d/);
      }
      if(flour===24)assert.match(card,/Overflow/);
    }
  }
});

test('Partner deliveries start after a one-time shipment. Already signed deals cannot be applied twice',()=>{
  const s=town({wheel:'patch',machine:'winch',landing:'mill',flour:5,timber:6,ore:4});
  s.age.results.gear={drive:'torque'};
  for(const [slot,id] of [['river','orchard'],['river','tide'],['rail','larkspur'],['rail','ironfall']]){
    const key='trade-'+slot+'-'+id;
    const plan=verify(s,key,t=>assert.ok(trade(t,slot,id)));
    assert.ok(plan.rows.some(r=>r.count<r.before.count));
    const changed=structuredClone(s);
    trade(changed,slot,id);
    assert.equal(planShift(changed,key),null);
  }
  const item=offers(s)[0].items[0];
  const [pitch,comparison]=agreementPreview(s,'river',item,button).split('</summary>');
  assert.match(pitch,/5 timber.*flour runs low/);
  assert.ok(!pitch.includes(item.benefit));
  assert.match(comparison,/Compare production/);
  assert.match(agreementPreview(s,'river',item,button),/At start/);
  s.timber=3;
  assert.match(agreementPreview(s,'river',item,button),/Need 2 more/);
});

test('Installing or replacing Counterflow compares resulting timber as well as flour',()=>{
  const s=town({wheel:'patch',landing:'mill',machine:'winch',flour:3,timber:4});
  const note=studyPreview(s,'sluice','Test').join(' ');
  assert.match(note,/Flour \+1 → 0/);
  assert.match(note,/Timber \+1 → \+5/);
  s.research.active='sluice';
  const reverse=studyPreview(s,'idle','').join(' ');
  assert.match(reverse,/Removes Counterflow/);
  assert.match(reverse,/Timber \+5 → \+1/);
  verify(s,'study-idle',t=>{t.research.active=null});
});

test('The shift ledger can be opened without reading ahead or paying for the decision',t=>{
  const prior=globalThis.document;
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  const dialog={open:false,querySelector(){return null},showModal(){this.open=true},close(){this.open=false}};
  const confirm={};
  const pages={querySelectorAll:()=>[],querySelector:q=>q==='[data-commit]'?confirm:null};
  const doc={folio:dialog,pages,folioTitle:{},folioKicker:{}};
  globalThis.document={getElementById:id=>doc[id],querySelector:()=>null};
  const home=town({wheel:'oak',orin:true,ending:'keeper',flour:6,timber:8});
  const cases=[
    ['saw',home,null,/pantry/,/kiln/],['winch',home,null,/2 flour/,/brace/],
    ['mill',{...home,machine:'saw'},null,/4 flour and 8 timber/,/foundry/],
    ['quay',{...home,machine:'winch'},null,/4 flour and 8 timber/,/cargo slot/],
    ['step-oak',town(),{id:'mill'},/4 timber/,/raft/],
    ['step-patch',town(),{id:'mill'},/lighter rim/,/rafts/],
    ['step-torque',{...home,car:'freight'},{id:'gear'},/heavy load/,/Convoy/],
    ['step-speed',{...home,car:'freight'},{id:'gear'},/lighter loads/,/Convoy/],
    ...[0,1,2].map(choice=>['step-depart',home,{id:'reedbank',state:{choice,pledges:[0,2,4],river:{mail:[]}}},/Lysa/,/first train/])
  ];
  for(const [act,s,current,stakes,spoiler] of cases){
    const before=structuredClone(s);
    const info={};
    let applied=0;
    const b={dataset:{act},setAttribute(){},querySelector:()=>info,onclick:()=>applied++};
    offerForecast(s,current,{children:[b]});
    b.onclick();
    const [initial,later]=pages.innerHTML.split('<details class="choiceEffects laterEffects">');
    assert.doesNotMatch(info.textContent,spoiler);
    assert.match(initial,/Compare production .* consumption/);
    assert.match(initial,/Net \/ hr/);
    assert.match(initial+later.split('</details>')[1],stakes);
    assert.doesNotMatch(initial,spoiler);
    assert.match(later,/includes later stories/);
    assert.match(later,spoiler);
    assert.deepEqual(s,before);
    assert.equal(applied,0);
    confirm.onclick();
    assert.equal(applied,1);
  }
});
