import test from 'node:test';
import assert from 'node:assert/strict';
import {paintFestival} from './festival-art.js';

// A compact fingerprint of the strokes without browser-dependent image data.
// Only compare scenes to one another, never to a fixed picture.
function picture(id,stage,era,town,choices,t=0){
  let depth=0,signature=0;
  const mark=(...coords)=>{
    for(const n of coords){
      if(!Number.isFinite(n))assert.fail('Invalid festival coordinate for '+id);
      signature=Math.imul(31,signature)+Math.round(n*1000)|0;
    }
  };
  function paint(k){
    if(typeof k==='string')for(let i=0;i<k.length;i++)mark(k.charCodeAt(i));
  }
  const gradient=(...coords)=>{mark(...coords);return {addColorStop:(offset,k)=>paint(k)}};
  const c={
    save(){depth++},restore(){assert.ok(depth>0);depth--},
    set fillStyle(k){paint(k)},fillRect:mark,translate:mark,scale:mark,
    createLinearGradient:gradient,createRadialGradient:gradient
  };
  paintFestival(c,id,stage,era,town,t,choices);
  assert.equal(depth,0);
  return signature;
}

test('Each celebration has a distinct scene, visible choices and a fresh skyline in every later age',()=>{
  const seen=new Set();
  const town={ending:'keeper',car:'people',age:{results:{}}},before=structuredClone(town);
  for(const [i,id] of ['bell','river','sparks','jubilee','rivers','invention'].entries()){
    for(let era=1+Math.floor(i/2);era<=3;era++){
      const frames=[picture(id,0,era,town,[])];
      for(let stage=1;stage<=3;stage++)for(const first of [0,1]){
        const choices=Array(stage).fill(0);
        choices[0]=first;
        frames.push(picture(id,stage,era,town,choices));
      }
      for(const first of [0,1])frames.push(picture(id,3,era,town,[first,0,1]));
      for(const frame of frames){
        assert.ok(!seen.has(frame),id+' age '+era+' repeated another scene');
        seen.add(frame);
      }
      assert.notEqual(frames[0],picture(id,0,era,town,[],1470));
    }
  }
  assert.deepEqual(town,before);
});

test('The crossing, train, teacher and resonance service appear in their own celebrations',()=>{
  for(const [id,left,right] of [
    ['bell',{ending:'lamp'},{ending:'keeper'}],
    ['river',{ending:'lamp'},{ending:'keeper'}],
    ['jubilee',{car:'people'},{car:'freight'}],
    ['invention',{age:{results:{cHearthKey:{hearthHeir:'nia'}}}},{age:{results:{cHearthKey:{hearthHeir:'jo'}}}}],
    ['invention',{age:{results:{cBrassNetwork:{brassService:'river'}}}},{age:{results:{cBrassNetwork:{brassService:'ridge'}}}}]
  ])assert.notEqual(picture(id,3,3,left,[0,0,0]),picture(id,3,3,right,[0,0,0]));
});
