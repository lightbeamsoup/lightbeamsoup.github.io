import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {versions,returnPage} from './sketch-paths.js';
import {drawing,shelf} from './sketchbook.js';
import {plates,drawPlate} from './ridge-sketches.js';
import {pages,pageIndex,placeStatus,readAlmanac,observe,refresh,explainVisits,selectStudy} from './almanac.js';
import {regionEnds,branchIds} from './connection.js';

const now=Date.parse('2026-02-02T12:00:00Z');
const waterfront={mill:{story:'spell'},family:{story:'rods'},arch:{story:'dawn'},towers:{story:'bells-0'}};
const originals=pages.map((_,id)=>id);

test('Every page has its own drawing, thumbnail and field note. Revisiting the first four in Industry keeps the originals',()=>{
  const s={almanac:readAlmanac({album:originals})};
  const art=new Set(),thumbs=new Set(),notes=new Set();
  function read(path){
    const file=readFileSync(new URL(path,import.meta.url));
    assert.equal(file.toString('ascii',8,12),'WEBP');
    assert.ok(file.length>4000);
    return file.toString('base64');
  }
  for(const id of originals){
    const sketch=drawing(s,id);
    assert.equal(sketch.title,pages[id][2]);
    assert.equal(sketch.description,pages[id][3]);
    assert.ok(sketch.alt&&sketch.note&&sketch.medium);
    assert.deepEqual(drawing(s,id,true),sketch);
    art.add(read(sketch.src));
    notes.add(sketch.note);
    thumbs.add(read(sketch.thumb));
  }
  assert.equal(art.size,16);
  assert.equal(thumbs.size,16);
  s.car='freight';
  for(const id of originals){
    const a=drawing(s,id),b=drawing(s,id,true);
    assert.equal(a.compare,id<4);
    if(id>=4)assert.deepEqual(a,b);
    else{
      assert.equal(a.revised,false);
      assert.ok(b.revised);
      assert.equal(a.title,b.title);
      assert.equal(a.thumb,b.thumb);
      art.add(read(b.src));notes.add(b.note);
    }
  }
  assert.equal(art.size,20);
  assert.equal(notes.size,20);
});

test('A second gold ring unlocks the existing field note. Redraws need no new visits and never count twice',()=>{
  const a=readAlmanac({zone:'UTC'}),s={almanac:a};
  observe(a,waterfront,'family',now);
  assert.equal(drawing(s,0),null);
  observe(a,waterfront,'mill',now);
  assert.equal(drawing(s,0).title,'The borrowed light');
  const loaded={car:'people',almanac:readAlmanac(JSON.parse(JSON.stringify(a)))};
  const saved=structuredClone(loaded);
  assert.equal(drawing(loaded,1,true),null);
  assert.ok(drawing(loaded,0,true).revised);
  assert.deepEqual(loaded,saved);
  assert.equal(loaded.almanac.days,1);
  assert.deepEqual(loaded.almanac.album,[0]);
});

test('The explanation is once per earlier town and does not mark visits or consume weekly credit',()=>{
  const a=readAlmanac({zone:'UTC'});
  observe(a,waterfront,'family',now);
  assert.equal(explainVisits(a),false);
  delete a.stories;
  delete a.readingTipSeen;
  const old=readAlmanac(a);
  refresh(old,waterfront,now);
  const before=structuredClone(old);
  assert.equal(explainVisits(old),true);
  assert.deepEqual(old,{...before,readingTipSeen:true});
  assert.equal(explainVisits(old),false);
  assert.equal(explainVisits(readAlmanac(old)),false);
  assert.equal(explainVisits(before),true);
});

test('A shared stop can finish both sketches but gives just one pennant and one daily round',()=>{
  const a=readAlmanac({zone:'UTC'});
  observe(a,waterfront,'mill',now);
  assert.ok(selectStudy(a,waterfront,14));
  assert.equal(selectStudy(a,waterfront,2),false);
  assert.equal(selectStudy(a,waterfront,pages.length),false);
  assert.ok(placeStatus(a,'arch',waterfront.arch).sketch);
  observe(a,waterfront,'arch',now);
  const b=readAlmanac(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(b.study,{id:14,seen:['arch']});
  assert.ok(selectStudy(b,waterfront,14));
  assert.ok(observe(b,waterfront,'family',now));
  assert.deepEqual(new Set(b.album),new Set([0,14]));
  assert.equal(b.days,1);
  assert.equal(b.study,undefined);
  assert.deepEqual(b.weekly.seen,['mill','arch','family']);
  assert.equal(selectStudy(b,waterfront,14),false);
  assert.equal(observe(b,waterfront,'family',now),false);
});

test('Overnight, a catch-up page keeps its first mark and stays separate from the new daily pair',()=>{
  const a=readAlmanac({zone:'UTC'});
  for(const id of ['mill','family'])observe(a,waterfront,id,now);
  selectStudy(a,waterfront,1);
  observe(a,waterfront,'arch',now);
  const tomorrow=now+86400000;
  refresh(a,waterfront,tomorrow);
  assert.deepEqual(a.study,{id:1,seen:['arch']});
  assert.equal(pageIndex(a.daily),14);
  assert.ok(placeStatus(a,'towers',waterfront.towers).sketch);
  assert.ok(!placeStatus(a,'family',waterfront.family).sketch);
  observe(a,waterfront,'towers',tomorrow);
  assert.deepEqual(a.album,[0,1]);
  assert.equal(a.days,1);
  assert.deepEqual(a.daily.seen,[]);
  assert.ok(placeStatus(a,'family',waterfront.family).sketch);
  selectStudy(a,waterfront,15);
  observe(a,waterfront,'arch',tomorrow);
  assert.ok(selectStudy(a,waterfront,14));
  assert.equal(a.study,undefined);
  assert.deepEqual(a.daily.seen,['arch']);
  assert.equal(a.days,1);
});

test('Earlier notebooks recover completed daily pages and discard stale, locked or invalid catch-up markers',()=>{
  const daily={since:'2026-02-02',targets:['mill','family'],seen:['mill','family']};
  for(const id of [0,99,'1',-1,1.5]){
    const a=readAlmanac({zone:'UTC',days:7,daily,study:{id,seen:['mill']}});
    assert.equal(a.study,undefined);
    assert.deepEqual(a.album,[0]);
    assert.equal(a.days,7);
  }
  const a=readAlmanac({zone:'UTC',daily,stories:{},study:{id:12,seen:['station','station','mill']}});
  assert.deepEqual(a.study,{id:12,seen:['station']});
  refresh(a,waterfront,now);
  assert.equal(a.study,undefined);
  assert.deepEqual(a.album,[0]);
  assert.equal(a.days,0);
});

test('Switching pages remembers only the first mark until that drawing resumes or becomes the daily pair',()=>{
  const a=readAlmanac({zone:'UTC'});
  refresh(a,waterfront,now);
  selectStudy(a,waterfront,1);
  observe(a,waterfront,'arch',now);
  selectStudy(a,waterfront,14);
  observe(a,waterfront,'arch',now);
  selectStudy(a,waterfront,null);
  assert.deepEqual(a.pencil,{1:'arch',14:'arch'});
  Object.assign(a.pencil,{22:'arch',2:'mill',0:'bell'});
  const b=readAlmanac(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(b.pencil,{1:'arch',14:'arch'});
  selectStudy(b,waterfront,14);
  assert.deepEqual(b.study,{id:14,seen:['arch']});
  observe(b,waterfront,'family',now);
  observe(b,waterfront,'mill',now);
  refresh(b,waterfront,now+86400000);
  assert.equal(pageIndex(b.daily),1);
  assert.deepEqual(b.daily.seen,['arch']);
  assert.equal(b.days,1);
  assert.equal(b.pencil,undefined);
  observe(b,waterfront,'towers',now+86400000);
  assert.equal(b.days,2);
  assert.deepEqual(b.album,[14,0,1]);
});

test('The regional inserts follow signed reports, including previously completed projects, without changing the almanac',()=>{
  const s={car:'people',almanac:readAlmanac({album:originals}),age:{results:{},files:{cJunction:{orders:['inspect']}}}};
  const before=structuredClone(s.almanac);
  assert.deepEqual(shelf(s).map(c=>[c.owned.length,c.ids.length,c.complete]),[[11,11,true],[5,5,true],[0,6,false]]);
  assert.deepEqual(plates.slice(0,5).map(([key])=>key),regionEnds);
  assert.ok(branchIds.includes(plates[5][0]));
  assert.equal(new Set(plates.flatMap(([,title,alt,note])=>[title,alt,note])).size,18);
  for(const [i,[id]] of plates.entries()){
    assert.equal(drawing(s,pages.length+i),null);
    s.age.results[id]={summary:'Report '+i};
    const sheet=drawing(s,pages.length+i);
    assert.equal(sheet.title,plates[i][1]);
    assert.equal(sheet.description,'Report '+i);
    assert.deepEqual(drawing(s,pages.length+i,true),sheet);
    assert.equal(shelf(s)[2].owned.length,i+1);
    assert.equal(shelf(s)[2].complete,i===5);
  }
  assert.equal(new Set(shelf(s).flatMap(c=>c.owned)).size,22);
  assert.deepEqual(s.almanac,before);
  assert.match(drawing(s,0,true).src,/17\.webp$/);
});

test('Six full regional plates and matching thumbnail compositions render at separate resolutions',t=>{
  const old=[globalThis.document,globalThis.Path2D];
  t.after(()=>{
    for(const [i,name] of ['document','Path2D'].entries()){
      if(old[i]===undefined)delete globalThis[name];else globalThis[name]=old[i];
    }
  });
  globalThis.Path2D=class{
    constructor(path){assert.doesNotMatch(path,/NaN|undefined/);this.path=path}
  };
  globalThis.document={createElement:()=>{
    const marks=[];
    const p=new Proxy({stroke:path=>{if(path)marks.push(path.path)},ellipse:(...args)=>marks.push(args),fillRect(){}},{get:(o,k)=>o[k]||(()=>{})});
    return {marks,getContext:()=>p};
  }};
  const prints=new Set();
  for(const i of plates.keys()){
    const big=drawPlate(i),thumb=drawPlate(i,true);
    assert.deepEqual([big.width,big.height],[900,600]);
    assert.deepEqual([thumb.width,thumb.height],[300,200]);
    assert.deepEqual(thumb.marks,big.marks);
    prints.add(JSON.stringify(thumb.marks));
  }
  assert.equal(prints.size,6);
});


test('Six subjects grow with signed reports even if the original is collected later. Versions never earn extra pages',()=>{
  const s={car:'people',age:{results:{}},almanac:readAlmanac({album:[]})};
  const subjects=[0,1,2,3,9,11],notes=new Set();
  for(const [i,id] of subjects.entries()){
    const [key]=plates[i];
    s.age.results[key]={summary:'Signed'};
    assert.equal(returnPage(s,key),'');
    assert.equal(drawing(s,id,3),null);
    s.almanac.album.push(id);
    assert.deepEqual(versions(s,id).ages,id<4?[1,2,3]:[2,3]);
    assert.ok(returnPage(s,key).includes(String(id+1).padStart(2,'0')));
    const original=drawing(s,id),regional=drawing(s,id,3);
    assert.ok(regional.regional&&regional.alt!==original.alt&&regional.note!==original.note);
    notes.add(regional.note);
    assert.equal(shelf(s).flatMap(g=>g.owned).length,2*(i+1));
    const copy=structuredClone(s);
    delete copy.age.results[key];
    assert.match(versions(copy,id).tip,/Age III/);
    assert.equal(drawing(copy,id,3).regional,undefined);
  }
  assert.equal(notes.size,6);
  s.almanac.album=originals;
  assert.deepEqual(originals.filter(id=>drawing(s,id).compare),subjects);
  assert.equal(s.almanac.days,0);
  assert.equal(shelf(s).flatMap(g=>g.owned).length,22);
});
