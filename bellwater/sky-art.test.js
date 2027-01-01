import test from 'node:test';
import assert from 'node:assert/strict';
import {paintSky} from './sky-art.js';
import {sorties} from './sky-stories.js';

// Keep this independent of platform rasterization. Check the actual mark
// positions as well as the palette, without storing image fixtures in Git.
function render(state){
  let code=0,count=0;
  const colors=new Map();
  const gradient=()=>({addColorStop(){}});
  const pen={
    createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(x,y,w,h){
      if(!Number.isFinite(x+y+w+h))assert.fail('Invalid pixel in '+state.id);
      if(!colors.has(this.fillStyle))colors.set(this.fillStyle,colors.size+1);
      count++;
      code=(Math.imul(code,31)+x*97+y*53+w*19+h*7+colors.get(this.fillStyle))|0;
    }
  };
  const canvas={getContext:()=>pen};
  paintSky(canvas,Object.freeze(state));
  assert.equal(canvas.width,320);
  assert.equal(canvas.height,160);
  assert.ok(count>1000);
  return code;
}
test('Every main and optional flight outing has a distinct view and restores identically',()=>{
  const scenes=new Set();
  for(const t of sorties){
    const scene=render({...t});
    assert.equal(render({...t}),scene,t.title);
    scenes.add(scene);
  }
  assert.equal(scenes.size,28);
});
test('Live field instruments follow the saved draft and show both sides of the landing',()=>{
  const scene=(phase,options={})=>render({project:'route',number:3,phase,...options});
  const different=(phase,a,b)=>assert.notEqual(scene(phase,a),scene(phase,b),phase);
  different('echo',{played:[0,1,2]},{played:[1,0,2]});
  different('splice',{mask:5},{mask:10});
  different('bearing',{needle:1,target:2},{needle:2,target:2});
  different('trim',{pitch:-2},{pitch:2});
  different('lift',{car:3,target:3},{car:3,target:4});
  different('lift',{car:0},{car:6});
  different('fly',{altitude:2},{altitude:3});
  different('fly',{lane:'ridge'},{lane:'river'});
  different('crossing',{hp:2},{hp:0});
  different('crossing',{line:3},{line:1});
  different('crossing',{cliff:1},{cliff:2});
  different('fronts',{air:1,ground:3},{air:2,ground:3});
  different('fronts',{air:1,ground:3},{air:1,ground:2});
  different('fronts',{threat:'air'},{threat:'ground'});
  different('fronts',{storm:true},{storm:false});
  assert.equal(new Set([0,1,2,3].map(intent=>scene('crossing',{intent}))).size,4);
});
