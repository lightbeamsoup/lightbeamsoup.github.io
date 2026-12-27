import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {createHash} from 'node:crypto';
import {paintFamily,familyCaptions} from './family-art.js';
import {recordChronicle,memories} from './chronicle.js';
import {readFamily,chooseFamily,familyView,familyLesson} from './family.js';

function town(){
  const s=fresh(Date.UTC(2026,0,1),23);
  s.life={family:readFamily(),other:'kept'};
  return s;
}
function industry(){
  const s=town();
  Object.assign(s,{wheel:'oak',ending:'keeper',taught:true,car:'people'});
  s.age.results={mill:{memory:'fishing'},forge:{trade:'smith'},apprentice:{certified:true},pass:{}};
  return s;
}
const scenes=s=>familyView(s).scenes;
const moment=(s,id)=>scenes(s).find(m=>m.id===id);

test('Every family illustration has its own composition and remembers choices in the chronicle',()=>{
  const s=industry(),all=scenes(s);
  function picture(id,family){
    const town={...s,life:{...s.life,family}};
    const gradient={addColorStop(){}},draw=createHash('sha256');
    const c={createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
      save(){},restore(){},translate(){},scale(){},rotate(){},
      fillRect(x,y,w,h){draw.update([x,y,w,h,this.fillStyle].join(','))}};
    paintFamily({getContext:()=>c},id,town,{phase:'morning'});
    return draw.digest('hex');
  }
  const art=new Set([picture('mill',{})]);
  for(const scene of all){
    const {id,choices:[a,b]}=scene;
    assert.ok(familyCaptions[id]);
    art.add(picture(id,{}));
    assert.notEqual(picture(id,{[id]:a.id}),picture(id,{[id]:b.id}),id);
    s.life.family[id]=a.id;
  }
  assert.equal(art.size,6);
  assert.notEqual(picture('crossing',{bank:'bread'}),picture('crossing',{bank:'eddies'}));
  assert.notEqual(picture('lesson',{bench:'samples'}),picture('lesson',{bench:'notes'}));
  assert.notEqual(picture('atlas',{crossing:'orin'}),picture('atlas',{crossing:'tess'}));
  recordChronicle(s);
  for(const {id} of all){
    const entries=memories(s).filter(m=>m.art==='family-'+id);
    assert.deepEqual(entries.map(m=>m.id),['f-'+id]);
  }
});

test('Story milestones unlock conversations independently, with no calendar or sketch requirements',()=>{
  const s=town(),r=s.age.results;
  delete s.life;
  delete s.almanac;
  assert.deepEqual(scenes(s),[]);
  assert.equal(chooseFamily(s,'bank','bread'),false);
  assert.equal('life' in s,false);
  s.at+=10*365*86400000;
  assert.deepEqual(scenes(s),[]);
  s.wheel='patch';
  assert.deepEqual(scenes(s).map(m=>m.id),['bank']);
  s.ending='lamp';
  assert.deepEqual(scenes(s).map(m=>m.id),['bank','crossing']);
  r.forge={trade:'caster'};
  assert.equal(scenes(s).length,3);
  s.car='freight';
  assert.equal(scenes(s).length,3);
  r.apprentice={certified:true};
  assert.equal(moment(s,'lesson').selected,null);
  assert.equal(chooseFamily(s,'atlas','survey'),false);
  r.pass={};
  assert.ok(chooseFamily(s,'atlas','survey'));
  assert.deepEqual(s.life.family,{atlas:'survey'});
  assert.equal(familyLesson(s),'survey');
  assert.ok(chooseFamily(s,'bank','eddies'));
  assert.equal(scenes(s).length,5);
});

test('Invalid choices, repeated decisions and premature lessons have no effect',()=>{
  const s=industry();
  delete s.age.results.pass;
  s.life.family=readFamily({atlas:'rescue'});
  assert.equal(familyLesson(s),null);
  assert.equal(familyView(s).legacy,'');
  assert.ok(chooseFamily(s,'crossing','tess'));
  const before=structuredClone(s);
  for(const [scene,id] of [['crossing','tess'],['crossing','orin'],['bench','tess'],['constructor','notes'],['lesson',null]]){
    assert.equal(chooseFamily(s,scene,id),false);
  }
  assert.deepEqual(s,before);
  assert.deepEqual(readFamily({unrelated:'bread',bank:'lost',lesson:['stop'],crossing:'orin'}),{crossing:'orin'});
  assert.deepEqual(readFamily(null),{});
});

test('Early memories follow their owners into later scenes and Visit',()=>{
  const s=industry(),r=s.age.results;
  assert.match(moment(s,'bank').body,/scale/);
  r.mill.memory='compass';
  assert.match(moment(s,'bank').body,/compass/);
  assert.ok(chooseFamily(s,'bank','bread'));
  assert.match(moment(s,'crossing').body,/roll/);
  assert.match(familyView(s).visit,/roll/);
  assert.ok(chooseFamily(s,'crossing','orin'));
  assert.match(moment(s,'atlas').body,/Orin/);
  assert.ok(chooseFamily(s,'bench','notes'));
  assert.match(moment(s,'lesson').body,/thumbprint/);
  assert.ok(chooseFamily(s,'lesson','swap'));
  assert.match(familyView(s).legacy,/Jo/);
  assert.ok(chooseFamily(s,'atlas','rescue'));
  assert.match(familyView(s).visit,/red cord/);
  assert.equal(familyLesson(s),'rescue');
});

test('Work in the field changes bonds without writing history or requiring extra outings',()=>{
  const s=industry();
  chooseFamily(s,'crossing','tess');
  const earlier=familyView(s);
  s.board={xp:{mara:['survey'],tess:['repair']}};
  const before=structuredClone(s);
  const after=familyView(s);
  assert.notDeepEqual(after.bonds,earlier.bonds);
  assert.match(after.bonds.find(b=>b.name.includes('Mara')).detail,/surveyed/);
  assert.match(after.bonds.find(b=>b.name.includes('Tess')).detail,/pin/);
  assert.deepEqual(after.scenes,earlier.scenes);
  assert.deepEqual(s,before);
});

test('All 32 paths round-trip as five IDs and leave campaign, gear and crew untouched',()=>{
  for(let path=0;path<32;path++){
    const s=industry(),before=structuredClone(s);
    const all=scenes(s);
    assert.equal(all.length,5);
    for(const [i,m] of all.entries()){
      assert.ok(m.title&&m.body);
      assert.equal(m.result,'');
      assert.equal(m.choices.length,2);
      const choice=m.choices[(path>>i)&1];
      assert.ok(choice.label&&choice.detail);
      assert.ok(chooseFamily(s,m.id,choice.id));
      const chosen=moment(s,m.id);
      assert.equal(chosen.selected,choice.id);
      assert.ok(chosen.result);
    }
    const view=familyView(s);
    assert.ok(view.headline&&view.intro&&view.legacy&&view.visit);
    assert.equal(view.bonds.length,3);
    assert.deepEqual(Object.keys(s.life.family),all.map(m=>m.id));
    assert.ok(JSON.stringify(s.life.family).length<128);
    assert.deepEqual({...s,life:{...s.life,family:{}}},before);
    const restored=industry();
    restored.life.family=readFamily(JSON.parse(JSON.stringify(s.life.family)));
    assert.deepEqual(familyView(restored),view);
    assert.equal(familyLesson(restored),s.life.family.atlas);
  }
});
