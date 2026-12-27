import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard} from './board.js';
import {resourceLedger,rateSummary,HOUR} from './resource-ledger.js';
import {ledgerHTML} from './resource-ledger-ui.js';

const begin=Date.UTC(2026,11,28,5,12,0);
function town(plan={}){
  const s=fresh(begin,55);
  return Object.assign(s,plan);
}
function forecast(s){
  const before=structuredClone(s);
  const v=resourceLedger(s,begin+HOUR/4);
  rateSummary(s);
  const html=ledgerHTML(s,{now:begin,open:true});
  assert.doesNotMatch(html,/undefined|NaN/);
  assert.equal((html.match(/<details data-stock="\w+" open>/g)||[]).length,3);
  assert.deepEqual(s,before);
  elapse(before,before.at+HOUR);
  for(const row of v.stock){
    const {id,gross,used,overflow,lines,delta,count,max,after}=row;
    assert.equal(after,before[id],id);
    assert.ok(after>=0&&after<=max);
    assert.equal(delta,after-count);
    assert.equal(delta,gross-used-overflow);
    assert.equal(delta,lines.reduce((n,e)=>n+e.amount,0));
  }
  return v.stock;
}
const line=(row,name)=>row.lines.find(e=>e.source===name);
const totals=rows=>rows.map(({gross,used,overflow,delta})=>[gross,used,overflow,delta]);

test('An idle wheel has no upkeep. The first hour starts at wheel repair and preserves partial time.',()=>{
  const s=town();
  assert.equal(resourceLedger(s,begin).active,false);
  assert.match(rateSummary(s),/Repair/);
  assert.ok(forecast(s).every(r=>!r.gross&&!r.used&&!r.delta));
  for(const wheel of ['oak','patch']){
    s.wheel=wheel;
    const flour=forecast(s)[0];
    assert.equal(flour.gross,wheel==='oak'?4:2);
    assert.equal(line(flour,'Village meals').amount,-1);
    assert.equal(resourceLedger(s,begin).timing,resourceLedger(s,begin+HOUR-1).timing);
    assert.match(resourceLedger(s,begin+HOUR).timing,/due now/);
    assert.match(resourceLedger(s,begin-1).timing,/moved back/);
  }
});

test('The winch spends flour only for a complete load and visibly protects the current reserve',()=>{
  const s=town({wheel:'patch',machine:'winch',flour:4,timber:0});
  assert.match(line(forecast(s)[0],'Winch').detail,/4 for the landing/);
  s.landing='quay';
  assert.deepEqual(totals(forecast(s)),[[2,3,0,-1],[4,0,0,4],[3,0,0,3]]);
  assert.equal(rateSummary(s),'Next hour · -1 flour · +4 timber · +3 ore');
  s.life.priority='flour';
  const [flour,timber,ore]=forecast(s);
  assert.match(line(timber,'Winch').detail,/9 for the pantry/);
  assert.equal(line(flour,'Fill the pantry').amount,2);
  assert.equal(line(ore,'Fill the pantry').amount,-1);
  s.flour=10;s.timber=45;
  assert.match(line(forecast(s)[1],'Winch').detail,/4 empty timber/);
});

test('Gross supply, meals, cap losses and exchanges stay distinct at full stores',()=>{
  const s=town({wheel:'oak',machine:'saw',landing:'mill',flour:24,timber:48,ore:24});
  s.age.results.gear={};
  s.age.results.reedbank={charter:'freight'};
  const rows=forecast(s);
  assert.deepEqual(totals(rows),[[4,1,3,0],[4,0,4,0],[2,0,2,0]]);
  assert.equal(line(rows[0],'Winch').amount,0);
  assert.equal(line(rows[1],'Storage full').amount,-4);
  assert.match(ledgerHTML(s),/4 in · 1 used · 3 won’t fit/);
  // The ferry unloads before the timber order spends one of the stored ore.
  s.life.priority='timber';s.timber=0;
  assert.deepEqual(totals(forecast(s))[2],[2,1,2,-1]);
});

test('Both drives, research, charter, partners and an Industry order are itemized in actual shift order',()=>{
  const s=town({wheel:'oak',machine:'winch',landing:'mill',flour:3,timber:0,ore:0,second:true,car:'people'});
  Object.assign(s.age.results,{gear:{},reedbank:{charter:'orchard'},shift:{}});
  Object.assign(s.life,{priority:'ore',river:'tide',rail:'ironfall',provision:true});
  s.research.active='sluice';
  const rows=forecast(s);
  assert.deepEqual(totals(rows),[[6,5,0,1],[8,0,0,8],[4,0,0,4]]);
  assert.deepEqual(rows[0].lines.map(v=>v.source),['Counterflow','Oak wheel','Village meals','Reedbank garden route','Winch','Feed the foundry']);
  assert.equal(line(rows[1],'Tide League').amount,1);
  assert.equal(line(rows[2],'Ironfall').amount,1);
  assert.equal(s.hauled,false);
  assert.equal(s.found,false);
  s.flour=10;
  assert.match(ledgerHTML(s),/use 2 flour for lunch/);
  s.research.active='heat';
  assert.match(ledgerHTML(s),/use 1 flour for lunch/);
  prepareBoard(s,begin);s.board.favor=true;
  assert.match(ledgerHTML(s),/free guild lunch/);
  assert.equal(forecast(s)[0].used,5);
});

test('Conditional partners compare stock after prior deliveries, with no hidden income at threshold',()=>{
  const s=town({wheel:'patch',machine:'saw',landing:'mill',flour:5,timber:9,ore:3});
  s.research.active='sluice';
  s.age.results.gear={};
  Object.assign(s.life,{river:'orchard',rail:'larkspur',priority:'flour'});
  const [flour,timber,ore]=forecast(s);
  assert.equal(line(flour,'Counterflow').amount,1);
  assert.equal(line(flour,'Orchard Keepers').amount,0);
  assert.equal(line(timber,'Larkspur').amount,0);
  assert.match(line(timber,'Larkspur').detail,/Already at 12/);
  assert.equal(line(ore,'Fill the pantry').amount,-1);
  assert.equal(flour.delta,4);
});

test('Idle orders explain the actual post-delivery limits and protected stock',()=>{
  const s=town({wheel:'patch',machine:'saw',landing:'mill',flour:2,ore:0,timber:0});
  s.life.priority='timber';
  assert.match(line(forecast(s)[2],'Restock timber').detail,/Needs 3 ore/);
  s.timber=8;
  assert.match(line(forecast(s)[2],'Restock timber').detail,/At 11 timber after deliveries/);
  s.life.priority='ore';s.age.results.gear={};
  assert.match(line(forecast(s)[0],'Feed the foundry').detail,/Needs 5 flour/);
  s.ore=7;
  assert.match(line(forecast(s)[2],'Feed the foundry').detail,/At 9 ore after deliveries/);
});
