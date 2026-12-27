import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {plan,prepareBoard} from './board.js';
import {compareTools} from './field-tools.js';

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
