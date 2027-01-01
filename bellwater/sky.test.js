import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,loadTown,townKey} from './campaign.js';
import {prepareBoard,leave,outingAccess} from './board.js';
import {people,crewIds,arrange,hire,jobs,register,busy} from './company.js';
import {setOperation} from './operations.js';
import {houseIds} from './guild-charters.js';
import {servicePlan} from './service.js';
import {currentAge} from './campaign-age.js';
import {skyScene,phase} from './sky-scenes.js';
import {sorties,mainLine,skyMilestones} from './sky-stories.js';
import {skyAction,beginSky,departSky,quoteSky,readSky} from './sky.js';
import {skyHelp} from './sky-ui.js';

const now=Date.UTC(2026,5,1,8);
function town(station='passage'){
  const now=Date.UTC(2026,5,1,8);
  const s=Object.assign(fresh(now,31),{wheel:'oak',machine:'saw',orin:true,landing:'mill',taught:true,
    second:true,hauled:true,leader:'self',tunnel:true,third:true,power:true,ending:'keeper',car:'people'});
  s.almanac.zone='UTC';
  Object.assign(s.age.results,{reedbank:{},forge:{},pass:{},seam:{},apprentice:{},convoy:{},
    exchange:{},cJunction:{stop:'market'},cRide:{},cContract:{train:'freight'},
    cDesk:{},cHandoff:{line:'school'},cSignature:{}});
  if(station)s.age.results.cStation={dedication:station};
  prepareBoard(s,now);
  for(const id of Object.keys(people))hire(s,id);
  for(const [i,id] of crewIds(s).entries()){
    for(const h of s.company.enlisted.slice(i*2,i*2+2))assert.ok(arrange(s,id,h,'add'));
  }
  for(const h of register(s))s.company.fields[h]=63;
  for(const k of jobs)s.board.best['1-'+k]=4;
  for(const h of houseIds(s))assert.ok(setOperation(s,h,'balanced'));
  return s;
}
function sign(s,choose=()=>{},check=false){
  let n=0;
  while(s.ascent.run){
    const r=s.ascent.run,p=skyScene(r);
    assert.ok(++n<75,r.id+' · '+p.title);
    const key=choose(p,r)||p.best||p.acts[0].id;
    assert.ok(skyAction(s,key,now),r.id+' · '+key);
    if(check){
      const base=structuredClone(s);
      delete base.ascent;
      const a=readSky(base,JSON.parse(JSON.stringify(s.ascent)));
      if(s.ascent.run){
        const before=structuredClone(r);
        assert.ok(skyHelp(s).length);
        assert.deepEqual(r,before);
        for(const k of ['members','deputy','index','v','flags','used','paid','orders','id','team','note','load','storm'])
          assert.deepEqual(a.run?.[k],r[k],k+' after '+key+' in '+r.id);
      }
      assert.deepEqual(a.done,s.ascent.done);
    }
  }
  return n;
}
function travel(s,id,opt,choose,check){
  assert.ok(departSky(s,id,opt),id);
  const n=sign(s,choose,check);
  if(!['practice','courier'].includes(id))assert.ok(s.ascent.done.includes(id));
  return n;
}
test('High Station is opt-in. Earlier checks, outings and crew commitments survive the transition',()=>{
  const s=town(null);
  assert.equal(currentAge(s),3);
  assert.equal(beginSky(s),false);
  assert.equal(readSky(s,{done:[]}),undefined);
  s.age.results.cStation={dedication:'freight'};
  s.age.notice='cStation';
  assert.ok(leave(s,'survey','mara',false,now));
  const old=structuredClone(s.board.run);
  assert.equal(old.kit.combat,3);
  assert.ok(beginSky(s));
  assert.equal(currentAge(s),4);
  assert.equal(s.age.notice,null);
  assert.equal(beginSky(s),false);
  assert.equal(departSky(s,'lift1'),false);
  assert.deepEqual(s.board.run,old);
  s.board.run=null;
  assert.equal(departSky(s,'route5'),false);
  assert.equal(departSky(s,'liftSide1'),false);
  const initial=structuredClone(s),q=quoteSky(s,'lift1');
  assert.deepEqual(s,initial);
  assert.ok(departSky(s,'lift1'));
  assert.equal(outingAccess(s,'survey').lead,false);
  assert.ok(q.r.members.length>=2);
  assert.ok(q.r.members.every(h=>busy(s,h)));
  assert.ok(busy(s,q.r.team));
  assert.ok(!skyAction(s,'sign'));
  assert.ok(!skyAction(s,'turn99'));
  assert.ok(skyAction(s,'leave'));
  assert.ok(!busy(s,q.r.team));
  assert.ok(leave(s,'survey','mara',false,now));
  assert.equal(s.board.run.kit.combat,4);
});
test('Both station dedications restore a frozen crew, paid fitting, map and draft after every field order',()=>{
  for(const path of ['passage','freight']){
    const s=town(path);
    s.works={built:['siding'],parts:4,kits:4};
    beginSky(s);
    for(const t of sorties){
      const load=t.steps.includes('splice')?'parts':'kits';
      travel(s,t.id,{load:s.works[load]?load:null},p=>p.acts.find(a=>a.tag==='load')?.id,true);
      assert.ok(servicePlan(s,[],'plan',now).active.length<=3);
    }
    assert.equal(s.ascent.done.length,28);
    assert.ok(skyMilestones(s).every(p=>p.done));
    for(const [k,v] of Object.entries({parts:4,kits:4})){
      const used=Object.values(s.ascent.records).filter(x=>x.used===k).length;
      assert.ok(used>0&&used<=v);
      assert.equal(v-s.works[k],used);
    }
  }
});
test('All four agreements, both stations, both pilot policies and both lanes can finish with empty shelves and no detours',()=>{
  const offices=['Shared dispatch office','Ironfall workshop','Larkspur workshop','Seasonal service'];
  for(let i=0;i<32;i++){
    const s=town(i&4?'passage':'freight');
    s.age.results.exchange={office:offices[i%4]};
    s.age.results.cHandoff.line=['school','yard','runner','both'][i%4];
    s.seed=i;s.works={parts:0,kits:0};beginSky(s);
    const opt={lane:i&8?'river':'ridge',policy:i&16?'speed':'shelter',tool:['ward','rigging','field'][i%3]};
    for(const t of mainLine){
      travel(s,t.id,opt,p=>p.kind==='delivery'&&i%2?'trail':p.kind==='relief'&&i%2&&p.acts.some(x=>x.id==='person')?'person':null);
    }
    assert.equal(s.ascent.done.length,18);
    assert.deepEqual(s.works,{parts:0,kits:0});
    assert.ok(quoteSky(s,'returnSide3'));
    assert.equal(!!s.ascent.records.return3.trail,!!(i%2));
    const before=structuredClone(s.board);
    travel(s,'courier',opt);
    assert.deepEqual(s.board,before);
    assert.equal(s.ascent.voyages,1);
  }
});
test('Undo, retries and free replays never spend twice or repeat a credit. Replays can finish a half-read map',()=>{
  const s=town();
  s.works={parts:1,kits:0};
  beginSky(s);
  travel(s,'lift1',{},p=>p.kind==='walk'?p.acts.find(a=>a.next)?.id:null);
  assert.ok(!s.ascent.records.lift1.trails);
  const before=structuredClone(s.board);
  travel(s,'lift1');
  assert.equal(s.ascent.records.lift1.trails,1);
  assert.deepEqual(s.board,before);
  assert.ok(departSky(s,'lift2',{load:'parts'}));
  for(let i=0;phase(s.ascent.run)!=='splice';i++){
    assert.ok(i<25);
    const p=skyScene(s.ascent.run);
    assert.ok(skyAction(s,p.best||p.acts[0].id,now));
  }
  assert.equal(s.works.parts,1);
  for(const key of ['aid','undo','retry','aid']){
    assert.ok(skyAction(s,key,now));
    assert.equal(s.works.parts,0);
  }
  sign(s);
  const paid=structuredClone(s.board);
  travel(s,'lift2',{load:'parts'},p=>p.acts.find(a=>a.tag==='load')?.id,true);
  assert.deepEqual(s.board,paid);
  assert.equal(s.works.parts,0);
  const broken=structuredClone(s.ascent);
  broken.done.push('return5','bogus','lift1');
  broken.run={id:'lift3',team:'faculty',orders:['sign']};
  const a=readSky(s,broken);
  assert.deepEqual(a.done,['lift1','lift2']);
  assert.equal(a.run,undefined);
});
test('The qualification follows one real team. Reassignment requires a new demonstration and leaves the photo alone',()=>{
  const s=town();
  beginSky(s);
  for(const t of mainLine.slice(0,8))travel(s,t.id);
  const first=s.ascent.crew,next=crewIds(s).find(c=>c!==first);
  assert.ok(first&&first!=='faculty'&&next);
  assert.deepEqual(quoteSky(s,'route1').teams,[first]);
  travel(s,'practice',{team:next});
  assert.equal(s.ascent.crew,next);
  assert.equal(s.ascent.records.crew4.team,first);
  assert.deepEqual(quoteSky(s,'route1').teams,[next]);
});

test('The town loader opens a pre-update save and preserves an actual flight through a full checkpoint',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)
  }});
  try{
    const previous=town('freight');
    previous.age.results.exchange={office:'Ironfall workshop'};
    previous.works={parts:2,kits:2};
    data.set(townKey,JSON.stringify(previous));
    let s=loadTown(now);
    assert.equal(currentAge(s),3);
    assert.equal(s.ascent,undefined);
    assert.ok(beginSky(s));
    s.turnings=7;
    for(const t of mainLine){
      assert.ok(departSky(s,t.id,{lane:'river'}));
      const run=s.ascent.run;
      const p=skyScene(run);
      assert.ok(skyAction(s,p.best||p.acts[0].id,now));
      data.set(townKey,JSON.stringify(s));
      s=loadTown(now);
      assert.equal(s.turnings,7);
      assert.equal(s.age.results.exchange.office,'Ironfall workshop');
      assert.equal(s.age.results.cStation.dedication,'freight');
      assert.deepEqual(s.ascent.run.orders,run.orders);
      assert.deepEqual(s.ascent.run.members,run.members);
      assert.deepEqual(skyScene(s.ascent.run),skyScene(run));
      sign(s);
    }
    data.set(townKey,JSON.stringify(s));
    const restored=loadTown(now);
    assert.deepEqual(restored.ascent,s.ascent);
    assert.ok(quoteSky(restored,'courier'));
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  }
});
