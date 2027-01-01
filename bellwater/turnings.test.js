import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard} from './board.js';
import {hallAlbum} from './hallbook.js';
import {townGuide,townOffices,taskGroups} from './town-guide.js';
import {drawing} from './sketchbook.js';
import {versions} from './sketch-paths.js';
import {pendingTurnings,turningInvitation,turningPages,rememberedTown} from './turnings.js';
import {highRiver,milestones,routeNote} from './skyline.js';

const now=Date.UTC(2026,3,5);
const ui={heading:(a,b)=>a+b,small:String,esc:String,tag:String,light:()=>({minutes:660,phase:'morning',season:'spring',weather:'sun'})};
function town(age=3){
  const s=fresh(now,7);
  s.almanac.zone='UTC';
  Object.assign(s,{wheel:'oak',ending:'keeper',machine:'saw',orin:true,second:true,
    landing:'mill',taught:true,third:true,hauled:true,sign:true,car:age>1?'people':null});
  const r=s.age.results;
  if(age>1)Object.assign(r,{yard:{civic:'glass'},departure:{stamp:'wheel'},apprentice:{},pass:{},seam:{}});
  if(age>=3)Object.assign(r,{exchange:{office:'Shared dispatch office'},cSignature:{captain:'Vela',deputy:'Jo'},
    cStation:{dedication:'passage'}});
  prepareBoard(s,now);
  if(age>=4)s.ascent={crew:'crewWatch',lane:'river',done:[...milestones],records:{crew4:{team:'crewRiver',members:['ida','jo']}}};
  return s;
}
test('A returning town has a single invitation, gated by the ages actually reached. Replays do not earn or save twice',()=>{
  let writes=0;
  const pages=turningPages(ui,()=>writes++);
  assert.deepEqual(pendingTurnings(town(1)),[]);
  assert.deepEqual(pendingTurnings(town(2)),[2]);
  const s=town(),before=structuredClone(s),invite=()=>turningInvitation(s,(_,label)=>label);
  assert.deepEqual(pendingTurnings(s),[2,3]);
  assert.match(invite(),/Age I → Age II · Age II → Age III$/);
  assert.equal(pages.select(s,'turn-4'),undefined);
  assert.equal(pages.select(s,'turnings'),'turnings');
  assert.match(pages.views.turnings(s),/oak spoke/);
  assert.doesNotMatch(pages.views.turnings(s),/Shared dispatch office|Age IV/);
  assert.deepEqual(pendingTurnings(s),[3]);
  pages.select(s,'turn-cam-hall');
  const back=pages.snapshot();
  pages.select(s,'turn-3');
  assert.match(pages.views.turnings(s),/Shared dispatch office/);
  assert.match(pages.views.turnings(s),/Guildhall · Age III/);
  back();
  assert.match(pages.views.turnings(s),/Guildhall · Age I · Rediscovery/);
  pages.select(s,'turnings');
  assert.equal(invite(),'');
  assert.equal(writes,2);
  assert.deepEqual(s,{...before,turnings:3});
});
test('Older views exclude later projects, buildings, agreements, air service and current assignments',()=>{
  const s=town(4),before=structuredClone(s),a=rememberedTown(s,1),b=rememberedTown(s,2),c=rememberedTown(s,3);
  assert.equal(a.car,null);
  assert.equal(a.age.results.yard,undefined);
  assert.equal(b.car,'people');
  assert.equal(b.age.results.yard.civic,'glass');
  assert.equal(b.age.results.exchange,undefined);
  assert.equal(b.age.results.cStation,undefined);
  assert.equal(c.ascent,undefined);
  assert.equal(c.age.results.cStation.dedication,'passage');
  assert.deepEqual(s,before);
});
test('The first duty card preserves the original sitters after reassignment. Air view, task link and photo wait for their proper milestones',()=>{
  const s=town(),guide=townGuide(ui);
  assert.equal(guide.select(s,'office-sky'),undefined);
  assert.doesNotMatch(guide.views.directory(s),/Air view/);
  s.ascent=town(4).ascent;
  s.turnings=3;
  assert.deepEqual(pendingTurnings(s),[4]);
  assert.equal(guide.select(s,'office-sky'),'directory');
  assert.match(guide.views.directory(s),/data-office="sky"/);
  assert.equal(taskGroups(townOffices(s,ui.light()).rooms).flatMap(([,list])=>list).filter(([id])=>id==='ascent').length,1);
  const pages=hallAlbum(s);
  const photo=pages.find(p=>p.id==='flight');
  assert.deepEqual(photo.sitters,['ida','jo']);
  assert.match(photo.details.join(),/Riverhands/);
  assert.match(pages.find(p=>p.id==='room-4').details.join(),/Pass Watch/);
  s.ascent.done=['lift4'];
  assert.ok(!hallAlbum(s).some(p=>p.id==='flight'));
});
test('Nia can collect an original before or after its flight milestone without duplicating the subject',()=>{
  const s=town(4);
  Object.assign(s.age.results,{cJunction:{},cRide:{},cCount:{}});
  s.almanac.album=[0];
  assert.equal(drawing(s,1,4),null);
  s.ascent.done=['lift4'];
  assert.deepEqual(versions(s,0).ages,[1,2,3,4]);
  s.almanac.album.push(1,2,3);
  assert.deepEqual(versions(s,1).ages,[1,2,3]);
  assert.match(versions(s,1).tip,/Age IV/);
  s.ascent.done=[...milestones];
  const before=structuredClone(s);
  assert.equal(new Set([0,1,2].map(i=>drawing(s,i,4).note)).size,3);
  for(const id of [0,1,2])assert.ok(drawing(s,id,4).air);
  assert.deepEqual(versions(s,3).ages,[1,2,3]);
  assert.deepEqual(s,before);
});
test('Each district shows every flight milestone and a distinct final route, with no overlays before departure',()=>{
  const s=town(4);
  function view(id,stage,lane){
    const lines=[],brush=Object.fromEntries(['line','box','glow','disc'].map(k=>[k,(...a)=>lines.push([k,...a])]));
    highRiver(brush,{...s,ascent:stage<0?null:{done:milestones.slice(0,stage),lane}},id,1,true);
    return JSON.stringify(lines);
  }
  for(const id of ['town','quay','station','foundry','mill','exchange']){
    assert.equal(view(id,-1),'[]');
    assert.equal(new Set([0,1,2,3,4].map(n=>view(id,n,'ridge'))).size,5,id);
    assert.notEqual(view(id,4,'river'),view(id,4,'ridge'));
  }
  assert.match(routeNote(s.ascent),/river circuit/);
});

test('District comparisons follow the chosen ceremony, including the bank before the Exchange',()=>{
  const s=town(4),book=turningPages(ui,()=>{});
  book.select(s,'turn-2');
  assert.doesNotMatch(book.views.turnings(s),/turn-cam-exchange/);
  assert.equal(book.select(s,'turn-cam-exchange'),undefined);
  for(const district of ['quay','mill','foundry','station','hall','map']){
    assert.equal(book.select(s,'turn-cam-'+district),'turnings');
  }
  book.select(s,'turn-3');
  assert.equal(book.select(s,'turn-cam-exchange'),'turnings');
  assert.match(book.views.turnings(s),/Exchange · Age II · Industry/);
  book.select(s,'turn-4');
  assert.match(book.views.turnings(s),/Exchange · Age IV/);
  book.select(s,'turn-2');
  assert.match(book.views.turnings(s),/Quay · Age I · Rediscovery/);
});
