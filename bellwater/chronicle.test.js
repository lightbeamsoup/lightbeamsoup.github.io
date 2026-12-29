import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,loadTown,move,saveTown} from './campaign.js';
import {memories,readChronicle,recordChronicle} from './chronicle.js';
import {chroniclePages} from './chronicle-ui.js';
import {waterfrontLife,waterfrontLine} from './ambient.js';
import {arrange,choosePath,hire,onField,choosePair} from './company.js';
import {readBoard} from './board.js';
import {routes} from './atlas.js';
import {route} from './industry.js';
import {studies} from './research.js';
import {hearth} from './hearth.js';

const now=Date.parse('2026-02-10T03:13:00Z');
function town(){
  const s=fresh(now,11);
  s.board=readBoard();
  s.almanac.zone='America/New_York';
  return s;
}

test('First accomplishments retain date and save order across zones, reloads, repeated visits and ordinary absences',t=>{
  const s=town();
  const store=new Map();
  const old=globalThis.localStorage;
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  t.after(()=>{if(old)globalThis.localStorage=old;else delete globalThis.localStorage});
  assert.equal(recordChronicle(s,now),null);
  assert.ok(hire(s,'rue'));
  const first=recordChronicle(s,now);
  assert.match(first.title,/Rue/);
  assert.equal(first.day,'2026-02-09');
  s.almanac.zone='Asia/Tokyo';
  move(s,'patch',now);
  const second=recordChronicle(s,now);
  assert.equal(second.day,'2026-02-10');
  assert.equal(second.age,1);
  move(s,'loaves',now);
  recordChronicle(s,now);
  assert.ok(saveTown(s));
  const returned=loadTown(now);
  assert.deepEqual(returned.chronicle,s.chronicle);
  assert.equal(recordChronicle(returned,now+86_400_000*365),null);
  // A standalone fight saves its receipt away from the main town UI.
  move(returned,'keeper',now);saveTown(returned);
  const morning=now+86400000;
  const bell=loadTown(morning);
  assert.equal(memories(bell)[0].art,'keeper');
  assert.equal(memories(bell)[0].day,'2026-02-10');
  assert.equal(recordChronicle(bell,morning),null);
  assert.deepEqual(memories(bell).slice(2),[second,first]);
});

test('Legacy milestones are undated, malformed pages and duplicate claims cannot invent an outcome',()=>{
  const s=town();s.wheel='oak';s.orin=true;s.ending='lamp';
  s.chronicle=readChronicle(null,s);
  assert.ok(memories(s).every(m=>m.age===0&&m.day===''));
  assert.equal(recordChronicle(s),null);
  assert.deepEqual(readChronicle([null,'bad',['bogus',20300512],['bell',20260230],['bell',20260101]],s),[['bell',0]]);
  assert.equal(memories(s)[0].art,'lamp');
});

test('Each signed day school lesson keeps its own illustrated People page alongside earlier family memories',()=>{
  const s=town(),r=s.age.results;
  Object.assign(s,{wheel:'oak',ending:'lamp',taught:true});
  Object.assign(s.life.family,{bank:'eddies',crossing:'orin',bench:'notes'});
  recordChronicle(s,now);
  s.car='freight';
  Object.assign(r,{apprentice:{},pass:{}});
  Object.assign(s.life.family,{lesson:'swap',atlas:'rescue'});
  recordChronicle(s,now);
  const earlier=memories(s);
  assert.deepEqual(earlier.filter(p=>p.id.startsWith('f-')).map(p=>p.age),[2,2,1,1,1]);
  r.cPostbag={};
  s.age.files.cHearthDrift={orders:['lane0']};
  assert.equal(recordChronicle(s,now),null);
  delete s.age.files.cHearthDrift;
  const facts={keeper:'watch'},choices=['chart','jig','orin','porter','pilot','jo'];
  for(const [i,ep] of hearth.entries()){
    const id='cH'+ep.id.slice(1),choice=choices[i];
    r[id]=ep.result({choice,lead:choice,helped:'boat'},{town:s,facts});
    Object.assign(facts,r[id]);
    const page=recordChronicle(s,now+86400000);
    assert.equal(page.id,id);
    assert.equal(page.art,id);
    assert.equal(page.kind,'People');
    assert.equal(page.title,ep.title);
    assert.equal(page.story,r[id].summary);
    assert.equal(page.age,3);
    assert.equal(page.day,'2026-02-10');
    assert.equal(recordChronicle(s,now+172800000),null);
  }
  s.chronicle=readChronicle(JSON.parse(JSON.stringify(s.chronicle)),s);
  assert.deepEqual(memories(s).slice(6),earlier);
  const fn=(...a)=>a.join(' '),ui=chroniclePages({cols:fn,btn:fn,heading:fn,esc:fn,para:fn,small:fn,tag:fn});
  ui.select(s,'ch-kind-People');
  assert.match(ui.views.chronicle(s),/Jo’s pupil fits a latch/);
  ui.select(s,'ch-page-cHearthDrift');
  assert.match(ui.views.chronicle(s),/aria-label="A boat the size of a leaf · Mara and Nia/);
  ui.select(s,'ch-page-f-bank');
  assert.match(ui.views.chronicle(s),/At the willow pool/);
});

test('A craft, shared work, signed apprenticeship and founder letters remain distinct firsts',()=>{
  const s=town();
  s.wheel='oak';s.taught=true;
  assert.ok(hire(s,'fen'));
  for(const h of ['mara','tess'])assert.ok(arrange(s,'crewRiver',h,'add'));
  assert.ok(choosePath(s,'mara','trace'));
  onField(s,'crewRiver','survey');
  onField(s,'crewRiver','repair');
  assert.ok(choosePair(s,'steel','repair'));
  recordChronicle(s,now);
  assert.match(memories(s).find(e=>e.id==='b-steel').title,/tap/);
  s.car='freight';
  assert.equal(recordChronicle(s,now).id,'train');
  s.age.results.gear={};
  assert.equal(recordChronicle(s,now).id,'l-mara');
  s.company.pupil={mentor:'mara',stage:'signed'};
  assert.deepEqual(recordChronicle(s,now).art,['mara','fen']);
  assert.ok(memories(s).find(e=>e.id==='p-mara'));
  assert.equal(recordChronicle(s,now),null);
});

test('Chronicle data is bounded by permanent receipts, paged and grouped without saving generated art or stories',()=>{
  const s=town();
  Object.assign(s,{wheel:'oak',car:'people',landing:'mill',second:true,third:true,taught:true});
  for(const id of route)s.age.results[id]={choice:'parts',summary:id.repeat(25)};
  for(const r of routes)for(const id of [r.id,r.again])s.atlas.log[id]={way:1,open:true,choice:1};
  s.research.known=Object.keys(studies);
  s.life.family.bank='bread';
  s.board.firstRun[1]={hero:'crewRiver',kind:'timber',members:['mara','tess']};
  s.borough.homes='hill';
  recordChronicle(s,now);
  for(let i=0;i<300;i++)assert.equal(recordChronicle(s,now+i),null);
  const list=memories(s);
  assert.ok(list.length>35);
  assert.equal(list.filter(e=>e.id.startsWith('a-')).length,12);
  assert.match(list.find(e=>e.id==='w1').story,/Mara and Tess/);
  assert.match(list.find(e=>e.id==='f-bank').story,/roll/);
  assert.match(list.find(e=>e.id==='homes').story,/Six doors/);
  assert.ok(JSON.stringify(s.chronicle).length<1300);
  const fn=(...a)=>a.join(' '),ui=chroniclePages({cols:fn,btn:fn,heading:fn,esc:fn,para:fn,small:fn,tag:fn});
  const open=id=>{assert.equal(ui.select(s,id),'chronicle');return ui.views.chronicle(s)};
  assert.match(open('chronicle'),/ch-older/);
  assert.match(open('ch-older'),/2 \/ /);
  assert.match(open('ch-kind-Valley'),/Chronicle · Valley/);
  assert.match(open('ch-page-a-ring'),/High mooring/);
  assert.equal(ui.select(s,'guild'),null);
});

test('A full crew actually leaves the waterfront and night practice respects off-duty apprentices',()=>{
  const s=town();
  Object.assign(s,{wheel:'oak',car:'people',taught:true,second:true,orin:true});
  s.age.results.apprentice={};
  assert.ok(hire(s,'fen'));
  for(const h of ['mara','fen','orin','pip'])assert.ok(arrange(s,'crewRiver',h,'add'));
  s.life.family.crossing='tess';
  s.board.away={hero:'crewRiver'};
  const dawn={phase:'dawn',weather:'rain'},night={phase:'night',weather:'mist'};
  const gone=waterfrontLife(s,dawn);
  assert.ok(!gone.mara&&!gone.pip&&!gone.ferryman&&!gone.fen&&gone.rain);
  assert.match(waterfrontLine(s,dawn,'original'),/Tess/);
  s.board.away=null;s.board.run={hero:'fen'};
  assert.ok(!waterfrontLife(s,night).fen);
  s.board.run=null;s.company.pairing.steel='repair';s.borough.shift='evening';
  const afternoon=waterfrontLife(s,{phase:'afternoon'});
  assert.equal(afternoon.activity,'steel');
  assert.ok(afternoon.fen);
  const evening=waterfrontLife(s,night);
  assert.equal(evening.teacher,'jo');
  assert.ok(evening.late&&evening.mist&&!evening.fen);
});

test('The first party on each version of Wisp keeps the age of its orders, even across the exchange',()=>{
  const s=town();
  s.car='people';
  s.age.results.exchange={};
  for(const age of [1,2,3])s.board.firstRun[age]={kind:'timber',hero:'mara',members:['mara']};
  recordChronicle(s,now);
  s.board=readBoard(s.board);
  s.chronicle=readChronicle(s.chronicle,s);
  for(const age of [1,2,3]){
    const page=memories(s).find(e=>e.id==='w'+age);
    assert.equal(page.age,age);
    assert.match(page.story,/Mara/);
  }
  assert.equal(memories(s).find(e=>e.id==='exchange').age,2);
});
