import test from 'node:test';
import assert from 'node:assert/strict';
import {visitMandate,schoolPennant} from './mandate-visit.js';
import {readMandates} from './mandates.js';

function town(){
  const s={car:'people',age:{results:{exchange:{},cJunction:{},cSignature:{}}},board:{service:{}}};
  s.board.service.operations={posts:{crossing:'balanced'}};
  const post={team:'crewRiver',member:'rue',day:'2026-06-02'};
  s.board.service.mandates={enabled:true,scenes:{
    home:{...post,kind:'timber',service:'bridge'},
    high:{...post,team:'crewRidge',kind:'rescue',service:'shelter'},
    crossing:{...post,team:'crewPost',kind:'rescue',service:'school'}
  }};
  return s;
}

test('Chapter scenes belong to their districts and never create a story, sketch stop or credit',()=>{
  const s=town(),before=structuredClone(s);
  assert.equal(visitMandate(s,'quay'),null);
  assert.equal(visitMandate(s,'town'),null);
  assert.equal(visitMandate(s,'foundry'),null);
  for(const [district,service] of [['mill','bridge'],['station','shelter'],['exchange','school']]){
    const entry=visitMandate(s,district);
    assert.equal(entry.service,service);
    assert.ok(entry.text);
  }
  assert.deepEqual(s,before);
  delete s.age.results.exchange;
  assert.equal(visitMandate(s,'exchange'),null);
  s.age.results.exchange={};
  delete s.board.service.mandates;
  assert.equal(visitMandate(s,'exchange'),null);
});

test('A pupil’s letter follows the first school return and survives the workshop taking over',()=>{
  const s=town(),v=s.board.service.mandates;
  assert.ok(schoolPennant(s,'exchange'));
  assert.ok(!schoolPennant(s,'mill'));
  assert.doesNotMatch(visitMandate(s,'exchange').text,/knot/);
  v.letter=true;
  const letter=visitMandate(s,'exchange').text;
  assert.match(letter,/one knot/);
  assert.ok(!schoolPennant(s,'exchange'));
  Object.assign(v.scenes.crossing,{kind:'repair',service:'workshop'});
  s.board.service.mandates=readMandates(JSON.parse(JSON.stringify(v)));
  const later=visitMandate(s,'exchange');
  assert.equal(later.service,'workshop');
  assert.equal(later.text,letter);
  assert.doesNotMatch(visitMandate(s,'mill').text,/one knot/);
});
