import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,act,paint,ticketPlan,manifest} from './highrail-trial.js';
import {rose} from './highrail-scenes.js';

function surface(){
  const text=[],pixels=[];
  const gradient=()=>({addColorStop(){}});
  const c={drawImage(){},createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(x,y,w,h){if(w>2)pixels.push([x,y,w,h,this.fillStyle])},
    save(){},restore(){},strokeText(){},fillText(value,x,y){text.push({value,x,y,color:this.fillStyle})}};
  return {getContext:()=>c,text,pixels};
}
function dock(t){
  const old=globalThis.document;
  t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old});
  globalThis.document={createElement:surface};
  const canvas=surface();
  return s=>{
    canvas.text.length=canvas.pixels.length=0;
    paint(canvas,s,{},0);
    return canvas;
  };
}
test('All loading dock tickets have their own artwork, including the heat vote and operator',t=>{
  const draw=dock(t),art=new Map();
  for(const car of ['people','freight'])for(const civic of ['glass','baths'])for(const operator of ['fen','ivo']){
    const start=initial({town:{car},results:{yard:{civic},shift:{operator}}});
    for(const run of [0,1,2]){
      const s={...start,phase:'manifest',run};
      const saved=structuredClone(s);
      const {pixels,text}=draw(s);
      assert.deepEqual(s,saved);
      manifest(s).forEach(([name],i)=>{
        assert.ok(text.some(label=>label.value===name));
        // Compare the icon alone without lettering, selection colour or snow.
        const x=30+i%3*126,y=63+Math.floor(i/3)*75;
        const icon=pixels.filter(([u,v])=>Math.abs(u-x)<=17&&v>=y-28&&v<=y+4)
          .map(([u,v,...rest])=>[u-x,v-y,...rest]);
        assert.ok(icon.length>5,name);
        if(art.has(name))assert.deepEqual(icon,art.get(name),name);
        art.set(name,icon);
      });
    }
  }
  assert.equal(art.size,20);
  assert.equal(new Set([...art.values()].map(v=>JSON.stringify(v))).size,20);
});
test('Loading dock previews the next axle, replacement and exact undo sequence',t=>{
  const draw=dock(t);
  const s={...initial({town:{car:'people'},results:{}}),phase:'manifest'};
  function footers(){
    return draw(s).text.filter(({y})=>y===80||y===155).map(({value})=>value);
  }
  assert.deepEqual(footers(),Array(6).fill('+ Front'));
  for(const i of [0,1])act(s,'pick-'+i);
  assert.deepEqual(footers(),['Front 1  ✓','Front 2  ✓',...Array(4).fill('+ Rear')]);
  for(const i of [2,3])act(s,'pick-'+i);
  assert.deepEqual(footers(),['Front 1  ✓','Front 2  ✓','Rear 1  ✓','Rear 2  ✓','Swap rear 2','Swap rear 2']);
  act(s,'pick-5');
  assert.deepEqual(s.load,[0,1,2,5]);
  assert.equal(footers()[5],'Undo · Rear 2');
  assert.equal(draw(s).text.find(label=>label.value==='Rear · 5').color,rose,'5 is in range but does not match the front axle');
  for(const run of [0,1,2]){
    s.run=run;
    s.load=[1,5,0,3];
    while(s.load.length){
      const labels=footers(),{undo}=ticketPlan(s);
      assert.deepEqual(labels.map((label,i)=>label.startsWith('Undo')?i:-1).filter(i=>i>=0),
        s.load.slice(s.load.length-undo).sort());
      act(s,'undo');
    }
  }
});
