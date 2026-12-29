import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {plan,prepareBoard,dispatch,leave,work} from './board.js';
import {compareTools,equipFieldTool,taskTools} from './field-tools.js';

const now=Date.UTC(2026,5,1);
function town(){
  const s=fresh(now,123);
  s.almanac.zone='UTC';
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',taught:true,second:true,hauled:true,tunnel:true,power:true,third:true,car:'people'});
  prepareBoard(s,now);
  Object.assign(s.board,{tools:['line','lamp','shield','cell','sail'],tool:'line',lead:1});
  return s;
}

test('Tools compare against the selected site without changing the loadout or rolling the search',()=>{
  const s=town(),before=structuredClone(s),trip={kind:'timber',hero:'mara',follow:true};
  const info=compareTools(s,trip,now);
  assert.equal(info.title,'A sunken crane');
  assert.equal(info.action,'plan-site-mara');
  const next={...s,board:{...s.board,tool:'lamp'}};
  const odds=t=>plan(t,'timber','mara',true,now).odds;
  const lines=info.describe('lamp').join(' ');
  assert.ok(lines.includes(odds(s)+'% → '+odds(next)+'%'));
  assert.match(lines,/free hauling/);
  assert.match(lines,/sentry core/);
  assert.deepEqual(s,before);
  s.board.patterns=['line'];
  assert.match(compareTools(s,trip,now).describe('lamp').join(' '),/unchanged.*patrol pattern/);
});

test('Unplanned tool swaps include gains and losses by job, respecting permanent patterns and loans',()=>{
  const s=town();
  const describe=id=>compareTools(s,null,now).describe(id).join(' ');
  assert.match(describe('lamp'),/\+10 search points · Survey and Repair.*−10 search points · Woodcutting and Salvage/);
  s.borough.accords.ironfall='gear';
  assert.match(describe(null),/Restores loans for Salvage.*−10 search points · Woodcutting\./);
  s.board.patterns=['line'];
  assert.doesNotMatch(describe('lamp'),/−10/);
  s.board.lead=4;
  const info=compareTools(s,{kind:'ore',hero:'mara',follow:true},now);
  assert.match(info.describe(null).join(' '),/Same trail effect · borrow Hauling line.*unchanged/);
});

test('Workshop comparisons show shared protection and distinguish a fixed order from a new search',()=>{
  const s=town(),trip={kind:'rescue',hero:'mara',follow:false};
  s.board.tool='shield';
  s.board.day.offers=['rescue'];
  const info=compareTools(s,trip,now);
  assert.equal(info.action,'ask-rescue-mara');
  assert.match(info.describe('cell').join(' '),/Keep the shield and recover 1 stamina.*Search ·/);
  s.board.away={kind:'ore',hero:'patrol',follow:false};
  const fixed=compareTools(s,trip,now);
  assert.match(fixed.delegated,/odds are fixed/);
  assert.doesNotMatch(fixed.describe('cell').join(' '),/Search/);
});

test('A personal outing credits Orin’s training and does not promise a guild search',()=>{
  const s=town();
  s.age.skills.orin='hook';
  s.board.day.offers=[];
  s.board.week.done=['ore'];
  const info=compareTools(s,{kind:'ore',hero:'orin',follow:false},now);
  assert.match(info.delegated,/Lead in person/);
  const text=info.describe('sail').join(' ');
  assert.match(text,/Hauling is already free/);
  assert.doesNotMatch(text,/Lose|Search/);
});

test('A Wisp crew kit compares costs and delegated odds with the selected tool still in place',()=>{
  const s=town(),trip={kind:'timber',hero:'mara',follow:true};
  s.age.gear.standard='field';
  const before=structuredClone(s);
  const choices=compareTools(s,trip,now).kits;
  const rig=choices.find(k=>k.id==='rigging').lines.join(' ');
  const from=plan(s,'timber','mara',true,now).odds;
  const t=structuredClone(s);
  t.age.gear.standard='rigging';
  const to=plan(t,'timber','mara',true,now).odds;
  assert.match(rig,/Double hauls stay free/);
  assert.match(rig,/Risky moves/);
  assert.ok(rig.includes(from+'% → '+to+'%'));
  assert.match(choices.find(k=>k.id==='ward').lines.join(' '),/Gain · Block/);
  assert.deepEqual(s,before);
  s.board.tool=null;
  assert.match(compareTools(s,trip,now).kits.find(k=>k.id==='rigging').lines.join(' '),/Double haul stamina/);
  s.orin=false;
  assert.deepEqual(compareTools(s,trip,now).kits,[]);
});

test('Every Wisp briefing offers the right owned search tool and previews the actual odds without starting the trip',()=>{
  for(const industry of [false,true])for(const [kind,[,,,match]] of Object.entries(work)){
    const s=industry?town():fresh(now,123);
    prepareBoard(s,now);
    Object.assign(s.board,{tool:'grip',tools:['grip','line','lamp','shield']});
    s.board.day.offers=[kind];
    const before=structuredClone(s);
    const offer=taskTools(s,kind,'mara',false,now);
    assert.equal(offer.pick.id,match);
    assert.deepEqual(s,before);
    assert.ok(equipFieldTool(s,match));
    const odds=t=>plan(t,kind,'mara',false,now).odds;
    assert.ok(offer.pick.lines.includes('Search · '+odds(before)+'% → '+odds(s)+'%.'));
    const active=taskTools(s,kind,'mara',false,now);
    assert.equal(active.pick,null);
    assert.match(active.search,/\+10 search points/);
  }
});

test('Changing the shared slot never modifies a trail, its costs, or a sent search',()=>{
  const s=town();
  assert.ok(leave(s,'ore','mara',false,now));
  const run=structuredClone(s.board.run);
  assert.ok(equipFieldTool(s,'lamp'));
  const pending=taskTools(s,'timber','tess',true,now);
  assert.equal(pending.pick.id,'line');
  assert.equal(pending.effect,'');
  assert.doesNotMatch(pending.pick.lines.join(' '),/Lead/);
  assert.ok(equipFieldTool(s,'line'));
  assert.ok(dispatch(s,'timber','tess',true,now));
  const before=structuredClone(s);
  assert.equal(taskTools(s,'rescue','orin',false,now),null);
  for(const invalid of ['probe','missing','constructor','__proto__',undefined,false])
    assert.equal(equipFieldTool(s,invalid),false);
  assert.deepEqual(s,before);
  assert.ok(equipFieldTool(s,null));
  before.board.tool=null;
  assert.deepEqual(s,before);
  assert.deepEqual(s.board.run,run);
});

test('The slot explains real loans, free hauling, repeat patterns and redundant protection',()=>{
  const s=town();
  s.board.tool='lamp';
  s.board.tools=['lamp','cell','shield','probe'];
  s.board.lead=4;
  s.borough.accords.ironfall='gear';
  const loan=taskTools(s,'ore','mara',true,now);
  assert.equal(loan.pick.id,null);
  assert.match(loan.pick.label,/Borrow Hauling line/);
  assert.ok(equipFieldTool(s,null));
  assert.match(taskTools(s,'ore','mara',true,now).current,/Loan/);
  s.board.tools.push('line');
  s.board.patterns=['line'];
  s.age.skills.orin='hook';
  assert.ok(equipFieldTool(s,'lamp'));
  const pattern=taskTools(s,'ore','orin',true,now);
  assert.match(pattern.search,/pattern/);
  assert.equal(pattern.pick,null);
  assert.match(pattern.choices.find(t=>t.id==='line').lines.join(' '),/Search stays.*already free/);
  assert.ok(equipFieldTool(s,'cell'));
  s.board.day.offers=[];
  s.board.week.closed=true;
  const free=taskTools(s,'rescue','mara',false,now);
  assert.equal(free.pick,null);
  assert.equal(free.search,'');
  assert.match(free.choices.find(t=>t.id==='shield').lines.join(' '),/Lose the 1 stamina refund/);
  assert.doesNotMatch(JSON.stringify(free.choices),/Search/);
});

test('Industry previews the two-load hoist with the current standard, lifting aid and trained leader',()=>{
  const s=town(),trip={kind:'timber',hero:'mara',follow:true};
  const current=()=>compareTools(s,trip,now);
  assert.match(current().current,/Two-load hoist · 0–1 stamina with Hauling line/);
  assert.match(current().describe('lamp').join(' '),/hoist · 0–1 → 0–2 stamina/);
  assert.match(current().describe('sail').join(' '),/far lane.*hoist stays at 0–1 stamina/);
  assert.match(current().kits.find(k=>k.id==='rigging').lines.join(' '),/hoist stays.*Hauling line/);
  s.board.tool='shield';
  assert.match(current().kits.find(k=>k.id==='rigging').lines.join(' '),/hoist · 0–2 → 0–1 stamina with Rigging/);
  s.age.skills.orin='hook';
  const offer=taskTools(s,'timber','orin',false,now);
  assert.match(offer.effect,/0–1 stamina with Line master/);
  assert.match([offer.pick,...offer.choices].find(a=>a?.id==='line').lines.join(' '),/hoist stays.*Line master/);
});
test('Connection replaces the catwalk lane bonus with two distinct partner costs, including overlapping discounts',()=>{
  const s=town(),trip={kind:'ore',hero:'mara',follow:false};
  s.age.results.exchange={office:'shared'};
  s.age.gear.standard='ward';
  s.board.tool='shield';
  const compare=()=>compareTools(s,trip,now);
  const catwalk=compare().describe('sail').join(' ');
  assert.match(catwalk,/Ironfall freight · 1–2 → 0–1 stamina with Folding catwalk/);
  assert.match(catwalk,/Larkspur clue · 2 → 1 stamina with Folding catwalk/);
  assert.doesNotMatch(catwalk,/lane/);
  s.board.tool='sail';
  const back=compare().describe('lamp').join(' ');
  assert.match(back,/Ironfall freight · 0–1 → 1–2 stamina/);
  assert.match(back,/Larkspur clue stays at 1 stamina/);
  assert.doesNotMatch(back,/lane/);
  assert.match(compare().kits.find(k=>k.id==='field').lines.join(' '),/Larkspur clue stays.*Folding catwalk/);
  const info=taskTools(s,'ore','mara',false,now);
  assert.match(info.effect,/Ironfall freight · 0–1 stamina.*Larkspur clue · 1 stamina/);
  assert.doesNotMatch(info.effect,/lane/);
  assert.match(info.choices.find(a=>a.id==='lamp').lines.join(' '),/Ironfall freight.*Larkspur clue stays/);
  s.board.tool=null;
  const kit=compare().kits.find(k=>k.id==='field').lines.join(' ');
  assert.match(kit,/Larkspur clue · 2 → 1 stamina with Survey satchel/);
  assert.doesNotMatch(kit,/Ironfall/);
  const general=compareTools(s,null,now).describe('sail').join(' ');
  assert.match(general,/Ironfall freight.*Larkspur clue/);
  assert.doesNotMatch(general,/lane/);
});
