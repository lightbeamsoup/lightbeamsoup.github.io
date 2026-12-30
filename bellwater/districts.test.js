import test from 'node:test';
import assert from 'node:assert/strict';
import {districts,districtList,districtOf,districtLine,districtName,nextSketch,showMarker} from './districts.js';
import {makeDistricts} from './district-art.js';
import {waterfront} from './waterfront.js';
import {fresh} from './campaign.js';
import {pages,observe,refresh,placeStatus,selectStudy} from './almanac.js';

const today=Date.parse('2026-09-14T08:00:00Z');
const light={season:'autumn',phase:'morning',minutes:480,weather:'sun'};
const freshTown=()=>fresh(today,11);
function railway(){
  const s=freshTown();
  Object.assign(s,{orin:true,ending:'keeper',wheel:'patch',machine:'winch',landing:'quay',sign:true,car:'freight',second:true,third:true});
  s.life.home='row';
  Object.assign(s.borough,{square:'green',homes:'hill',depot:'quay'});
  return s;
}

test('Every original story has one home and every sketch stop stays reachable',()=>{
  const ids=Object.values(districts).flatMap(d=>Object.keys(d.pins||{}));
  const stories=new Set([...pages.flatMap(row=>row.slice(0,2)),'local','home','porter','commons','regional','school','receiver','civic','contour','foglight','fair','charts']);
  assert.equal(ids.length,stories.size);
  assert.deepEqual(new Set(ids),stories);
  for(const id of ids){
    const [x,y]=districts[districtOf(id)].pins[id];
    assert.ok(x>=30&&x<=354&&y>=30&&y<=158,id);
  }
});
test('Old towns open districts directly from receipts and place availability, without a second progression track',()=>{
  const s=freshTown(),open=()=>districtList(s,waterfront(s,light));
  assert.deepEqual(open(),['mill','quay']);
  s.landing='mill';
  assert.deepEqual(open(),['mill','quay','foundry']);
  s.sign=true;
  assert.deepEqual(open(),['mill','quay','foundry','station']);
  assert.equal(districtName(s,'station'),'Old railway');
  const old=railway();
  old.age.results.exchange={office:'Ironfall workshop'};
  const before=structuredClone(old);
  const p=waterfront(old,light);
  assert.deepEqual(districtList(old,p),['mill','quay','foundry','station','exchange']);
  assert.equal(districtName(old,'station'),'Station Quarter');
  for(const id of Object.keys(p))assert.ok(districtList(old,p).includes(districtOf(id)));
  assert.deepEqual(old,before);
});

test('Travel is free. Selecting a sketch can guide two districts without awarding a visit on arrival',()=>{
  const s=railway(),a=s.almanac,p=waterfront(s,light);
  refresh(a,p,today);
  const i=pages.findIndex(([x,y])=>x==='workshop'&&y==='mill');
  assert.equal(selectStudy(a,p,i),true);
  const from=nextSketch(s,p),status=()=>placeStatus(a,from,p[from]),before=structuredClone(a);
  const bank=districtOf(from);
  assert.ok(['mill','foundry'].includes(bank));
  assert.ok(showMarker('focus',status()));
  assert.equal(showMarker('off',status(),true),false);
  assert.deepEqual(a,before);
  observe(a,p,from,today);
  assert.equal(a.weekly.seen.length,1);
  assert.notEqual(districtOf(nextSketch(s,p)),bank);
  assert.equal(showMarker('focus',status()),false);
  assert.ok(showMarker('focus',status(),true));
  assert.ok(showMarker('all',status()));
  observe(a,p,nextSketch(s,p),today);
  assert.ok(a.album.includes(i));
  assert.equal(a.weekly.seen.length,2);
});
test('Headlines follow the saved decision, active civic dedication or latest guild round',()=>{
  const s=railway();
  assert.match(districtLine(s,'mill'),/willow/);
  assert.match(districtLine(s,'foundry'),/hook/);
  assert.match(districtLine(s,'station'),/freight/);
  s.age.results.cStation={dedication:'passage'};
  assert.match(districtLine(s,'station'),/passenger/);
  const duty={place:'mill',title:'Bread boat',line:'A warm table.'},civic={id:'wire',name:'A wire',echo:'Two messages.'};
  assert.match(districtLine(s,'mill',duty),/warm table/);
  assert.match(districtLine(s,'station',duty,civic),/Two messages/);
  assert.match(districtLine(s,'town',duty,civic,{name:'Blue lanterns'}),/Blue lanterns/);
});

test('District paintings are projections of the save. Only a small animated layer runs after the first frame',t=>{
  let draws=0,fills=0;
  const gradient=()=>({addColorStop(){}});
  const ctx={fillRect(){fills++},drawImage(){draws++},createLinearGradient:gradient,createRadialGradient:gradient,
    save(){},restore(){},beginPath(){},clip(){},rect(){},fillText(){},strokeText(){}};
  const canvas=()=>({getContext:()=>ctx});
  const document=globalThis.document;
  t.after(()=>{if(!document)delete globalThis.document;else globalThis.document=document});
  globalThis.document={createElement:canvas};
  const draw=makeDistricts(canvas()),s=railway();
  Object.assign(s.age.results,{exchange:{office:'Shared dispatch office'},yard:{civic:'glass'},cStation:{dedication:'freight'},cContract:{train:'freight'}});
  const before=structuredClone(s),open=districtList(s,waterfront(s,light));
  for(const id of ['town',...open.filter(k=>k!=='quay')]){
    const state={open,banner:{color:'#ffaa88'},round:{place:'mill'},civic:{id:'wire',mode:'passage'}};
    const sky={...light,phase:'night',weather:'rain'};
    fills=0;
    draw(s,id,0,sky,state);
    const first=fills;
    draw(s,id,1,sky,state);
    assert.ok(fills>first&&fills-first<first/2,id);
  }
  assert.equal(draws,10);
  assert.deepEqual(s,before);
});
