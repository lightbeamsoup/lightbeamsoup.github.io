import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawing} from './sketchbook.js';
import {pages,readAlmanac,observe,refresh,explainVisits} from './almanac.js';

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
