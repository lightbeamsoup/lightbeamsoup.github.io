import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './iron.js';
import {clear,guideDig,nextSquare} from './iron-seam.js';
import {advice,stable,hurt,pipes,flood,useful} from './iron-kiln.js';
import {nextCog,advance,wheels} from './iron-gear.js';

function play(s,id){
  const e=episodes[s.id],v=e.view(s);
  const before=JSON.parse(JSON.stringify(s));
  assert.ok(v.actions.length<=4);
  assert.ok(v.body.length<=(v.actions.length>=3?90:125),v.body);
  assert.ok(v.quote.length<=106,v.quote);
  assert.ok(v.title.length<=26&&v.place.length<=22&&v.kicker.length<=32);
  for(const a of v.actions){
    assert.ok(a.label.length<=28,a.label);
    assert.ok(a.detail.length<=(v.actions.length<=2?48:v.actions.length===3?34:0),a.detail);
  }
  for(const item of v.spots){
    assert.ok(item.x>=item.w/2&&item.x+item.w/2<=384,item.id);
    assert.ok(item.y>=item.h/2&&item.y+item.h/2<=180,item.id);
  }
  assert.ok([...v.actions,...v.spots].some(a=>!a.disabled&&a.id===id),s.phase+' · '+id);
  e.act(s,'unknown');
  assert.deepEqual(s,before);
  e.act(s,id);
}
function command(s,alt,all){
  const v=episodes[s.id].view(s);
  const ready=k=>v.actions.some(a=>a.id===k&&!a.disabled);
  if(all&&['start','terrace','bridge','tower','lift'].includes(s.phase)&&v.spots.length)return v.spots[0].id;
  switch(s.phase){
    case 'fork':return alt&&ready('level1')?'level1':v.actions[0].id;
    case 'mine':return clear(s)&&(!all||guideDig(s)==null)?'climb':s.mark!=null?'cut'+s.mark:'suggest';
    case 'assay':return ready('dry')?'dry':s.mark!=null?'square'+s.mark:'show';
    case 'terms':return alt?'yield':'spring';
    case 'fight':{
      if(stable(s))return 'ashore';
      if(s.f.hull===0)return 'assist';
      if(all)return s.mark||(s.book?'advise':'orders');
      const id=advice(s);
      return (['patch','arc','guard'].includes(id)&&s.book||id==='slow'&&!s.book)?'orders':id;
    }
    case 'bridge':return alt?'channel1':'channel0';
    case 'water':{
      if(ready('flow'))return 'flow';
      if(!s.mark)return 'hint';
      const i=[...pipes[s.pipe].join('')].findIndex((c,i)=>c===s.mark&&!s.wet.includes(i));
      return 'valve'+i;
    }
    case 'platform':return alt?'shield':'hook';
    case 'salvage':return alt?'flux':'wax';
    case 'pattern':return ready('lift')?'lift':s.mark==null?'aim':s.mark==='undo'?'undo':'seat'+s.mark;
    case 'fire':return ready('spare')&&all?'spare':ready('cool')?'cool':s.mark==null?'hint':s.mark==='undo'?'undo':'bar'+s.mark;
    case 'fit':return ready('next')?'next':s.mark!=null?'cog'+s.mark:'hint';
    case 'drive':return alt?'speed':'torque';
    default:return v.actions[0].id;
  }
}
function journey(ctx,id,alt,all){
  const e=episodes[id],before=structuredClone(ctx),s=e.initial(ctx),orders=[];
  while(!s.done){
    const cmd=command(s,alt,all);
    play(s,cmd);orders.push(cmd);
    assert.ok(orders.length<320,id+' stalled in '+s.phase);
  }
  assert.ok(s.result.summary.length<110);
  assert.deepEqual(ctx,before);
  const resumed=e.initial(ctx);
  for(const cmd of orders)e.act(resumed,cmd,ctx);
  assert.deepEqual(resumed,s);
  e.act(s,orders.at(-1));
  assert.deepEqual(resumed,s);
  return s.result;
}
for(const alt of [true,false])for(const all of [true,false]){
  test('Ironfall to Bellwater · '+(alt?'speed':'torque')+' · '+(all?'all finds':'essential work'),()=>{
    const ctx={town:{machine:alt?'saw':'winch',ending:alt?'keeper':'lamp'},results:{},kit:{},support:{}};
    if(all){
      ctx.support={parts:2,scouts:2,guards:2};
      ctx.kit={charm:true,anchor:true,lining:true,seal:true,standard:'field'};
      ctx.results.reedbank={charter:alt?'orchard':'school'};
    }
    const r=ctx.results;
    r.seam=journey(ctx,'seam',alt,all);
    assert.equal(r.seam.vein,alt?'yield':'spring');
    if(all){assert.equal(r.seam.pages,3);ctx.kit.lantern=true;ctx.kit.seal=false}
    r.kiln=journey(ctx,'kiln',alt,all);
    assert.equal(r.kiln.salvage,alt?'flux':'wax');
    if(all){assert.equal(r.kiln.helped,0);ctx.kit.anchor=false;ctx.kit.hook=true}
    r.gear=journey(ctx,'gear',alt,all);
    assert.equal(r.gear.drive,alt?'speed':'torque');
    assert.equal(r.gear.spares,all);
  });
}

test('Scouting and cuts undo cleanly, even after the last lamp goes out',()=>{
  const s=episodes.seam.initial();
  play(s,'meet');play(s,'level0');
  const {pings,oil,seen}=s;
  play(s,'scan');play(s,'cut6');
  assert.equal(s.pings,pings-1);
  assert.ok(s.seen.length>seen.length);
  play(s,'undo');assert.equal(s.pings,pings);assert.deepEqual(s.seen,seen);
  play(s,'cut0');play(s,'undo');
  assert.equal(s.oil,oil);
  for(let n=0;n<28&&!clear(s);n++){
    const choices=episodes.seam.view(s).spots;
    const step=choices.find(a=>a.id!=='cut20')||choices[0];
    play(s,step.id);
  }
  assert.ok(s.oil<=0);play(s,'climb');assert.equal(s.records[0].lit,false);
  play(s,'square0');
  assert.equal(nextSquare(s),0);
  play(s,'show');assert.equal(s.mark,0);
  play(s,'undo');assert.equal(s.selected.length,0);
});
test('Parts, scouts, guards, the ferry charter and role equipment improve real supplies',()=>{
  const reach=ctx=>{
    const s=episodes.seam.initial(ctx);
    play(s,'meet');play(s,'level0');return [s.drills,s.pings,s.oil];
  };
  const ctx={town:{machine:'saw',ending:'lamp'}};
  const plain=reach(ctx);
  assert.deepEqual(reach({...ctx,support:{parts:2,scouts:1,guards:2}}),[plain[0]+2,plain[1]+1,plain[2]+4]);
  assert.deepEqual(reach({...ctx,kit:{standard:'field',anchor:true,lining:true},results:{reedbank:{charter:'freight'}}}),
    [plain[0]+2,plain[1]+1,plain[2]+1]);
});
test('Flash, guard and rewinds preserve timing. A broken skiff can be refitted or rescued',()=>{
  const s=episodes.kiln.initial();
  play(s,'launch');
  const f=structuredClone(s.f);
  assert.ok(hurt(s)>0);
  play(s,'guard');
  assert.equal(s.f.hull,f.hull);
  const known=structuredClone(s.f);
  play(s,'orders');play(s,'slow');
  assert.equal(s.f.turn,known.turn);
  play(s,'orders');play(s,'undo');
  assert.deepEqual(s.f,known);
  for(let round=0;round<2;round++){
    for(let n=0;n<16&&s.f.hull;n++)play(s,episodes.kiln.view(s).spots.filter(a=>a.id.startsWith('haul'))[0].id);
    assert.equal(s.f.hull,0);
    if(!round){play(s,'again');assert.ok(s.f.limit>f.limit)}
    else{play(s,'assist');assert.equal(s.phase,'bridge');assert.equal(s.helped,1)}
  }
});
test('Both valve routes always have a productive color after a wrong choice',()=>{
  for(const [pipe,grid] of pipes.entries()){
    const s={pipe,wet:[0]};
    for(let k=0;k<24&&s.wet.length<24;k++){
      const next=flood(s,useful(s));
      assert.ok(next.length>s.wet.length);
      s.wet=next;
    }
    assert.equal(s.wet.length,grid.join('').length);
  }
});
test('A misplaced stamp can be lifted, and both templates have complete solutions',()=>{
  const s=episodes.gear.initial();
  play(s,'begin');
  for(let n=0;n<2;n++){
    play(s,'turn');play(s,'turn');
    const piece=episodes.gear.view(s).spots.find(a=>a.id.startsWith('seat'));
    if(piece){play(s,piece.id);play(s,'undo');assert.equal(s.layers.length,0)}
    for(let j=0;j<22&&s.phase==='pattern'&&s.pattern===n;j++)play(s,command(s,true,true));
  }
  assert.equal(s.phase,'charge');
  play(s,'pour');play(s,'bar0');play(s,'undo');
  assert.equal(s.heat,4);assert.equal(s.carbon,0);
});
test('Every linkage has a short path to alignment after detours',()=>{
  for(const [i,w] of wheels.entries())for(let n=0;n<6;n++){
    const s={wheel:i,angles:w.initial};
    for(let j=0;j<n;j++)s.angles=advance(w,j%s.angles.length,s.angles);
    let m=0;
    while(s.angles.some(Boolean)){
      const step=nextCog(s);
      assert.ok(Number.isInteger(step)&&m++<16);
      s.angles=advance(w,step,s.angles);
    }
  }
});
