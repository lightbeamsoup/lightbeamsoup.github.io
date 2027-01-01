import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDistricts} from './district-art.js';
import {agreements} from './agreement.js';
import {fresh} from './campaign.js';

test('Landmarks are rebuilt from saved agreements, first tools and the original car without writing back',t=>{
  const original=globalThis.document;
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document});
  const gradient=()=>({addColorStop(){}});
  const pixels=[];
  const context={createLinearGradient:gradient,createRadialGradient:gradient,drawImage(){},
    save(){},restore(){},beginPath(){},rect(){},clip(){},fillText(){},strokeText(){},
    fillRect(x,y,w,h){pixels.push([x,y,w,h,String(this.fillStyle)])}};
  const canvas=()=>({getContext:()=>context});
  globalThis.document={createElement:canvas};
  const s=fresh(Date.UTC(2027,0,1),30);
  Object.assign(s,{third:true,car:'people',wheel:'oak',machine:'winch'});
  s.age.results.gear={drive:'speed'};
  const draw=makeDistricts(canvas()),render=id=>{
    const before=structuredClone(s);
    pixels.length=0;
    draw(s,id,0,{phase:'morning',season:'autumn',minutes:690,weather:'sun'},{open:['mill','foundry','station','exchange']});
    assert.deepEqual(s,before);
    assert.ok(pixels.every(draw=>draw.slice(0,4).every(Number.isFinite)));
    return JSON.stringify(pixels);
  };
  const plans=new Set(),houses=new Set();
  for(const {name} of Object.values(agreements)){
    s.age.results.exchange={office:name};
    plans.add(render('town'));houses.add(render('exchange'));
  }
  assert.equal(plans.size,4);
  assert.equal(houses.size,4);
  const winch=render('foundry'),passengers=render('station');
  s.machine='saw';
  assert.notEqual(render('foundry'),winch);
  s.car='freight';
  assert.notEqual(render('station'),passengers);
});
