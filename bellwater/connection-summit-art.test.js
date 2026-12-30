import test from 'node:test';
import assert from 'node:assert/strict';
import {summit} from './connection-summit.js';
import {brushes} from './craft-art.js';
import {watchPlatform,lastWatch} from './connection-summit-art.js';

const watch=summit.find(t=>t.id==='relief');
// Record the overlays separately so a change to the sky or to a clock hand
// cannot make two otherwise identical outcomes look distinct to this test.
function scene(t,facts){
  const draw=[],names=[];
  const grad=()=>({addColorStop(){}});
  const c={save(){},restore(){},translate(x,y){draw.push([x,y])},scale(){},strokeText(){},
    fillText(name){names.push(name)},fillRect(x,y,w,h){draw.push([x,y,w,h,this.fillStyle])},
    createLinearGradient:grad,createRadialGradient:grad};
  const canvas={getContext:()=>c};
  watchPlatform(canvas);
  assert.ok(draw.length);
  draw.length=0;
  lastWatch(brushes(canvas),Object.freeze({...t}),Object.freeze({...facts}),1);
  return {draw:JSON.stringify(draw),names};
}
test('The last watch shows both head counts, the return signal, luggage, handover and ways home',()=>{
  const ctx={facts:{line:'school',deputy:'Vela',trunks:false}},states=new Set();
  function route(commands){
    const t=watch.initial(ctx);
    for(const cmd of commands){
      assert.ok(watch.view(t,ctx).actions.some(a=>a.id===cmd&&!a.disabled));
      watch.act(t,cmd,ctx);
    }
    const page=scene(t,ctx.facts);
    assert.ok(page.names.includes('Vela'));
    states.add(page.draw);
    return page;
  }
  const entries=['','walk','walk walk','wire','wire clear take','wire clear take tag',
    'wire clear take tag family','wire clear take escort'];
  for(const steps of entries)route(steps?steps.split(' '):[]);
  assert.equal(states.size,entries.length);
  assert.deepEqual(route(['walk','walk']),route(['wire','clear']));
  ctx.facts.trunks=true;
  route(['walk','walk','take','family']);
  assert.equal(states.size,entries.length+1);
});
test('Both local and traveling deputies appear in uniform at the counter',()=>{
  const names=['Jo','Vela','Ida','Nell','Ren','Brin','Toma','Iven','Linn'];
  const art=names.map(deputy=>{
    const page=scene({count:12,relieved:true},{deputy});
    assert.deepEqual(page.names,[deputy]);
    return page.draw;
  });
  assert.equal(new Set(art).size,names.length);
});
