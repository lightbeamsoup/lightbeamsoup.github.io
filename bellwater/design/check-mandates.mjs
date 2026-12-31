// Proposal only. Compare the live standing queue with route-specific work
// on the existing chapter watch. No game clock, reward resolver or save.
import assert from 'node:assert/strict';
import {fresh} from '../campaign.js';
import {prepareBoard, standingRows, mapped} from '../board.js';
import {arrange, canWork, crewIds, hire, jobs, people, register, seats, recorded} from '../company.js';
import {houseIds} from '../guild-charters.js';
import {postSquad} from '../guild-command.js';
import {setOperation, enabledPosts, instruction} from '../operations.js';
import {standingReceipt, writeStanding} from '../standing.js';

const now=Date.UTC(2026,5,1,8);
const pairs=[['flour','repair'],['survey','rescue'],['timber','ore']];
const boards=pairs.reduce((lists,pair)=>lists.flatMap(a=>pair.map(k=>[...a,k])),[[]]);
const squads=['crewRiver','crewRail','crewPost','crewRidge'];
const orders=kinds=>kinds.map((kind,i)=>({hero:squads[i],kind}));
function town(){
  const s=Object.assign(fresh(now,31),{wheel:'oak',machine:'saw',orin:true,landing:'mill',taught:true,
    second:true,hauled:true,tunnel:true,third:true,power:true,ending:'keeper',car:'people'});
  Object.assign(s.age.results,{reedbank:{},forge:{},pass:{},seam:{},apprentice:{},convoy:{},
    exchange:{},cJunction:{},cRide:{},cDesk:{},cSignature:{},cStation:{}});
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  for(const id of Object.keys(people))hire(s,id);
  for(const [i,id] of crewIds(s).entries()){
    for(const h of s.company.enlisted.slice(2*i,2*i+2))assert.ok(arrange(s,id,h,'add'));
    assert.equal(seats(s,id).length,2);
  }
  for(const h of register(s))s.company.fields[h]=63;
  for(const k of jobs)s.board.best['1-'+k]=4;
  for(const h of houseIds(s))assert.ok(setOperation(s,h,'balanced'));
  return s;
}

// Look only at routes that can direct a chapter's work. An unfilled
// route here leaves the ordinary watch in place. The needs set stands
// for known jobs on a proven route with room for support. No new roll.
function watch(s,needs=jobs,prior={}){
  const rows=standingRows(s);
  const paid=standingReceipt(s)||rows.find(r=>r.state==='working');
  const crews=new Set(paid?[paid.crew]:[]);
  const chosen=[];
  // Isolate Rotation for the study. Explicit job preferences and Reserve
  // keep their existing purpose and do not volunteer for substitute work.
  for(const house of enabledPosts(s)){
    const matches=rows.filter(r=>r.house===house&&!r.parked&&r.hero!==paid?.hero&&r.kind!==paid?.kind&&
      needs.includes(r.kind)&&mapped(s,r.kind)&&
      !crews.has(r.crew)&&canWork(s,r.crew)&&instruction(s,r.crew)==='balanced'&&
      seats(s,r.crew).some(h=>recorded(s.company.fields[h]).includes(r.kind)));
    const pick=matches.find(r=>r.kind!==prior[house])||matches[0];
    if(pick){chosen.push(pick);crews.add(pick.crew)}
  }
  assert.equal(crews.size,chosen.length+Number(!!paid));
  assert.ok(chosen.length<=houseIds(s).length);
  return {winner:paid,chosen};
}
function compare(kinds,flight=null,needs=jobs,priority=kinds.map((_,i)=>i)){
  const s=town();
  const routes=orders(kinds);
  writeStanding(s.board,priority.map(i=>routes[i]));
  // The flight temporarily occupies an existing travel slot. No flight
  // resolver is assumed. The availability check reads the party ID. The
  // synthetic kind leaves all three Wisp requests available.
  if(flight)s.board.away={hero:flight,kind:'flight'};
  const wins=kinds.map(()=>0),prepared=kinds.map(()=>0);
  for(const offers of boards){
    s.board.day={since:'2026-06-01',offers,done:[]};
    const before=structuredClone(s);
    const {winner,chosen}=watch(s,needs);
    assert.deepEqual(s,before);
    if(winner)wins[kinds.indexOf(winner.kind)]++;
    for(const job of chosen)prepared[kinds.indexOf(job.kind)]++;
    assert.ok(![winner,...chosen].some(r=>r?.crew===flight));
  }
  const total=xs=>xs.reduce((a,b)=>a+b,0);
  console.log('routes',kinds.join('/'),'priority',priority.map(i=>i+1).join(''),flight||'all home',
    'needs',needs.join('/')||'none','wins',wins,'prepared',prepared,
    'totals',total(wins),total(prepared));
  return [total(wins),total(prepared)];
}
const complementary=['timber','ore','rescue','repair'];
const mixed=['timber','repair','rescue','ore'];
assert.deepEqual(compare(complementary.slice(0,2)),[8,8]);
assert.deepEqual(compare(complementary),[8,24]);
assert.deepEqual(compare(mixed),[8,22]);
assert.deepEqual(compare(complementary,'crewSky'),[8,24]);
assert.deepEqual(compare(complementary,'crewPost'),[8,16]);
assert.deepEqual(compare(complementary,'crewRiver'),[7,17]);
assert.deepEqual(compare(complementary,null,[]),[8,0]);

// If the morning's only problems are a rescue and a broken pump,
// a crew on each of the first two routes is enough for credit alone.
const problems=['rescue','repair'];
assert.deepEqual(compare(complementary.slice(0,2),null,problems),[8,0]);
assert.deepEqual(compare(complementary,null,problems),[8,16]);
assert.deepEqual(compare(mixed,null,problems),[8,13]);
// Changing priority alone sends the remote squads on more requests.
// Only the order of the rows changes. No squad moves chapter.
const remoteFirst=[2,3,0,1];
assert.deepEqual(compare(complementary,null,problems,remoteFirst),[8,10]);
assert.deepEqual(compare(complementary.slice(0,2),null,['timber']),[8,4]);
assert.deepEqual(compare(complementary,null,['timber']),[8,4]);
assert.deepEqual(compare(complementary,null,['timber'],remoteFirst),[8,7]);

// Authority to cover one mapped job has a cost. Move a free squad
// from home to the junction, match the chapter focus and grant Auto.
const out=town();
out.board.day={since:'2026-06-01',offers:['flour','survey','timber'],done:[]};
writeStanding(out.board,orders(complementary));
out.board.away={hero:'crewPost',kind:'flight'};
const cover=()=>watch(out,['rescue']).chosen[0]?.crew;
assert.equal(cover(),undefined);
assert.ok(postSquad(out,'crewWatch','crossing'));
out.age.results.cJunction.stop='market';
assert.equal(cover(),undefined);
out.company.management={crewWatch:{mode:'auto'}};
assert.equal(cover(),'crewWatch');
out.board.run={hero:'crewWatch',kind:'survey'};
assert.equal(cover(),undefined);
out.board.run=null;
out.age.results.cJunction.stop='spur';
assert.equal(cover(),undefined);
console.log('Single-squad junction, relief authority, focus and flight checks passed.');

const s=town();
s.board.day={since:'2026-06-01',offers:['flour','rescue','timber'],done:[]};
const rows=orders(mixed);
writeStanding(s.board,[2,0,1,3].map(i=>rows[i]));
const home=prior=>watch(s,jobs,prior).chosen.find(r=>r.house==='home')?.kind;
assert.equal(home(),'timber');
assert.equal(home({home:'timber'}),'repair');
assert.equal(home({home:'repair'}),'timber');
assert.ok(setOperation(s,'crewRail','training'));
assert.equal(home({home:'timber'}),'timber');
assert.ok(setOperation(s,'crewRail','reserve'));
assert.equal(home({home:'timber'}),'timber');
assert.ok(setOperation(s,'home','off'));
assert.equal(home(),undefined);
assert.ok(setOperation(s,'home','balanced'));
assert.ok(setOperation(s,'crewRail','inherit'));
delete s.board.best['1-timber'];
assert.equal(home(),'repair');
for(const id of seats(s,'crewRail'))delete s.company.fields[id];
assert.equal(home(),undefined);
// A signed civic exchange changes which order wins, not the number of
// daily requests. A route with no relevant problem prepares nothing.
s.board.day.exchange={from:'survey',to:'rescue'};
writeStanding(s.board,orders(['survey','repair','rescue','ore']));
assert.equal(watch(s).winner.kind,'survey');
assert.equal(watch(s,[]).chosen.length,0);
// The actual daily receipt survives cancellation or a changed priority.
const paid=town();
paid.board.day={since:'2026-06-01',offers:['flour','survey','timber'],done:[]};
writeStanding(paid.board,orders(complementary));
prepareBoard(paid,now);
assert.equal(standingReceipt(paid).crew,'crewRiver');
writeStanding(paid.board,orders(complementary).reverse());
const held=watch(paid);
assert.equal(held.winner.crew,'crewRiver');
assert.equal(held.chosen.length,3);
assert.ok(held.chosen.every(r=>r.crew!=='crewRiver'));
console.log('Rotation, reserve, pause, practice, daily receipt and civic exchange checks passed.');
