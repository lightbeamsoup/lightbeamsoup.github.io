import test from 'node:test';
import assert from 'node:assert/strict';
import {readLife,vote,trade} from './settlement.js?v=11';
import {
  readBorough,census,quote,draft,build,motion,decide,deal,contract,boroughTool,
  boroughBonus,residents,onMilestone
} from './borough.js';
import {nations,relations,race} from './neighbors.js';
import {boroughPages} from './borough-ui.js';
import {heatChange} from './search-help.js';
import {paintBorough} from './borough-art.js';

function village(){
  return {borough:readBorough(),life:readLife(),age:{results:{}},flour:24,timber:48,ore:24};
}
function late(hall='glass'){
  const s=village();
  Object.assign(s,{ending:'keeper',landing:'quay',second:true,power:true,taught:true,third:true,car:'freight'});
  s.age.results={gear:{drive:'torque'},reedbank:{charter:'school'},yard:{civic:hall}};
  return s;
}
function place(s,id){
  assert.ok(draft(s,id));
  assert.ok(build(s,id));
}
test('A saved plan is free to revise. An occupied parcel is never cleared by the steward',()=>{
  const s=village();
  assert.equal(census(s).people,72);
  assert.equal(draft(s,'green'),false);
  s.landing='mill';
  assert.equal(draft(s,'siding'),false);
  assert.ok(draft(s,'green'));
  assert.ok(draft(s,'market'));
  s.borough=readBorough(JSON.parse(JSON.stringify(s.borough)));
  assert.equal(build(s,'green'),false);
  assert.ok(build(s,'market'));
  assert.equal(draft(s,'green'),false);
  assert.ok(draft(s,'lofts'));
  s.timber=5;
  assert.equal(build(s,'lofts'),false);
  assert.equal(s.timber,5);
  s.research={active:'masonry'};
  assert.equal(quote(s,'lofts').n,2);
  assert.ok(build(s,'lofts'));
  assert.equal(s.timber,3);
  assert.equal(build(s,'lofts'),false);
  s.car='people';s.third=true;
  assert.equal(draft(s,'lift'),false);
  assert.equal(quote(s,'siding').n,5);
  s.research.active='power';
  assert.equal(quote(s,'siding').n,4);
  place(s,'siding');
  assert.equal(s.ore,20);
  assert.equal(boroughBonus(s,'ore'),'Hill siding');
  assert.equal(boroughBonus(s,'rescue'),'Loft watch');
});
test('All layouts preserve households, including when depot placement comes first',()=>{
  for(const square of ['green','market'])for(const depot of ['siding','lift'])
  for(const hall of ['glass','baths'])for(const heat of ['share','keep']){
    const s=late(hall);
    vote(s,'home','row');
    const sequence=[depot,depot==='siding'?'lofts':'cottages',square];
    for(const id of sequence){
      const before=census(s);
      place(s,id);
      const c=census(s);
      assert.ok(c.families>=before.families);
      assert.equal(c.families,Math.min(c.interest,c.homes,c.jobs,c.food));
    }
    vote(s,'heat',heat);
    const c=census(s);
    assert.ok(c.people<=132&&c.people>=120);
    assert.ok(decide(s,'pipe'));
    const final=census(s);
    assert.equal(final.people,132);
    s.flour=s.timber=s.ore=0;
    assert.deepEqual(census(s),final);
  }
});
test('Two votes are required. A failed draft is free and an evening off does not prevent a later pipe',()=>{
  const s=late();
  assert.equal(decide(s,'pipe'),false);
  vote(s,'heat','keep');
  assert.equal(census(s).wards[1].mood,'Under strain');
  assert.equal(boroughBonus(s,'repair'),null);
  const old=structuredClone(s);
  assert.equal(motion(s,'trial').yes,1);
  assert.equal(decide(s,'trial'),false);
  assert.deepEqual(s,old);
  assert.ok(decide(s,'evening'));
  assert.equal(boroughBonus(s,'rescue'),'Off-duty apprentices');
  s.ore=3;
  assert.equal(motion(s,'pipe').n,5);
  assert.equal(decide(s,'pipe'),false);
  assert.equal(s.ore,3);
  s.research={active:'heat'};
  assert.equal(motion(s,'pipe').n,3);
  assert.equal(decide(s,'pipe'),true);
  assert.equal(s.ore,0);
  assert.equal(s.borough.shift,'evening');
  assert.equal(decide(s,'pipe'),false);
  assert.equal(boroughBonus(s,'repair'),'Volunteer fitters');
  const shared=late('baths');
  vote(shared,'heat','share');
  assert.ok(decide(shared,'trial'));
  assert.equal(boroughBonus(shared,'ore'),'Trial hoist');
});
test('The four societies progress without intervention. Local promises can change who runs the first service',()=>{
  const s=village();
  assert.equal(deal(s,'tide','freight'),false);
  for(const id of ['keeper','quay','cast','power','departure','gear','yard','shift','pass'])onMilestone(s,id);
  for(const id of nations)assert.equal(relations(s,id).step,3);
  assert.deepEqual([s.borough.berth,s.borough.lift],['league','hearths']);
  const once=structuredClone(s);
  onMilestone(s,'power');onMilestone(s,'pass');
  assert.deepEqual(s,once);
  const partner=late();
  partner.power=false;
  trade(partner,'river','tide');
  onMilestone(partner,'power');
  assert.equal(partner.borough.berth,'joint');
  assert.ok(deal(partner,'larkspur','gear'));
  place(partner,'lift');
  onMilestone(partner,'pass');
  assert.equal(partner.borough.lift,'joint');
  assert.equal(boroughTool(partner,'repair'),'line');
  assert.match(race(partner,'ironfall'),/Three marks/);
  const old=late();
  old.age.results.pass={};
  onMilestone(old,'restore');
  assert.ok(deal(old,'tide','gear'));
  place(old,'lift');
  assert.ok(deal(old,'ironfall','gear'));
  assert.deepEqual([old.borough.berth,old.borough.lift],['league','hearths']);
});
test('Only the first unfamiliar river charter costs more before rail. Deeds and trail help still count',()=>{
  for(const [id,stock,reserve] of [['tide','flour',3],['orchard','timber',2]]){
    const s=village();
    s.landing='mill';
    const direct=structuredClone(s),helped=structuredClone(s);
    const p=contract(s,id);
    assert.equal(p.fee.n,5);
    assert.match(p.reason,new RegExp('2 '+stock));
    direct[stock]=reserve+4;
    assert.equal(deal(direct,id,'freight'),false);
    direct[stock]++;
    assert.ok(deal(direct,id,'freight'));
    assert.equal(direct[stock],reserve);
    direct.car='freight';
    assert.equal(deal(direct,id,'gear'),false);
    assert.equal(contract(direct,id).load.n,p.load.n);
    helped[stock]=0;
    helped.board={best:{['1-'+p.kind]:4}};
    assert.ok(deal(helped,id,'gear',true));
    assert.equal(helped[stock],0);
    s.age.results.reedbank={rescued:1,charter:'orchard'};
    assert.equal(contract(s,id).fee.n,2);
    s.car='people';
    assert.equal(contract(s,id).fee.n,2);
    delete s.age.results.reedbank;
    assert.equal(contract(s,id).fee.n,4);
  }
});
test('A society shares gear or ships goods. Repeating shipments never creates stock or breaches a reserve',()=>{
  for(const id of nations){
    const s=late(),sister=late();
    const p=contract(s,id);
    assert.equal(boroughTool(s,p.kind),null);
    assert.ok(deal(s,id,'gear'));
    assert.equal(boroughTool(s,p.kind),p.tool);
    assert.equal(deal(s,id,'ship'),false);
    assert.equal(deal(s,id,'freight'),false);
    assert.ok(deal(sister,id,'freight'));
    const initial=structuredClone(sister);
    assert.equal(deal(sister,id,'ship'),false);
    assert.deepEqual(sister,initial);
    sister[p.get]=0;
    const n=sister[p.give];
    while(deal(sister,id,'ship'))assert.ok(sister[p.give]+sister[p.get]<=n);
    if(p.give==='timber')assert.ok(sister.timber>=2);
    if(p.give==='flour')assert.ok(sister.flour>=3);
    assert.ok(sister[p.get]>0);
  }
});
test('Old or malformed saves cannot build twice on the same parcel or create unbounded event logs',()=>{
  assert.deepEqual(readBorough(null),readBorough());
  const b=readBorough({homes:'quay',depot:'quay',draft:'constructor',square:'other',
    events:Array(2000).fill('pass'),accords:{tide:'gear',bogus:'freight',larkspur:'bad'}});
  assert.deepEqual([b.homes,b.depot,b.draft,b.square],['quay',null,null,null]);
  assert.deepEqual(b.events,['pass']);
  assert.deepEqual(b.accords,{tide:'gear'});
  assert.ok(JSON.stringify(b).length<350);
});
test('Visit routines and planning sketches render without changing town state',()=>{
  const s=late();
  place(s,'market');place(s,'cottages');place(s,'lift');
  const day={phase:'morning'},night={phase:'night'};
  assert.equal(residents(s,day).length,2);
  assert.notDeepEqual(residents(s,day),residents(s,night));
  const text=(...parts)=>parts.join(' ');
  const ui=boroughPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,
    stash:text,done:text,landscape:'',esc:text,light:()=>day});
  const old=structuredClone(s);
  for(const page of Object.values(ui.views))assert.doesNotMatch(page(s),/undefined|NaN/);
  assert.equal(ui.select(s,'not-a-command'),null);
  const gradient={addColorStop(){}};
  const c=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{})});
  const canvas={getContext:()=>c};
  ui.paint(s,{querySelector:()=>canvas});
  paintBorough(canvas,s,1,night);
  assert.deepEqual(s,old);
});

test('Personal trail records cover only one-time shortfalls. No waiting, transfers or reserve spending',()=>{
  const s=late('baths');
  s.flour=1;s.ore=0;s.timber=3;
  s.board={best:{'1-timber':3}};
  draft(s,'cottages');
  assert.equal(build(s,'cottages',true),false);
  s.board.best['1-timber']=4;
  assert.ok(build(s,'cottages',true));
  assert.equal(s.timber,2);
  assert.equal(build(s,'cottages',true),false);
  for(const kind of ['rescue','survey','ore','repair'])s.board.best['2-'+kind]=4;
  for(const id of nations){
    assert.ok(deal(s,id,'freight',true));
    assert.equal(deal(s,id,'ship',true),false);
    assert.equal(deal(s,id,'ship'),false);
  }
  draft(s,'lift');
  assert.ok(build(s,'lift',true));
  assert.equal(decide(s,'pipe',true),false);
  vote(s,'heat','keep');
  assert.ok(decide(s,'pipe',true));
  assert.equal(decide(s,'pipe',true),false);
  assert.deepEqual([s.flour,s.ore,s.timber],[1,0,2]);
});
test('The on-screen action for a shortfall leads to a matching trip and a separate assisted confirmation',()=>{
  const s=late();
  s.timber=0;
  s.board={best:{}};
  const text=(...parts)=>parts.join(' ');
  const ui=boroughPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,stash:text,done:text,esc:text});
  assert.equal(ui.select(s,'bo-draft-lofts'),'review');
  assert.match(ui.views.review(s),/ask-timber/);
  s.board.best['1-timber']=5;
  assert.match(ui.views.review(s),/bo-aid-build-lofts/);
  assert.equal(ui.select(s,'bo-aid-build-lofts'),'sites');
  assert.equal(s.borough.homes,'quay');
  assert.equal(s.timber,0);
});

test('A draft names shared Atlas and district help before an irreversible vote or building',()=>{
  const s=late();
  const text=(...pieces)=>pieces.join(' ');
  const ui=boroughPages({btn:text,cols:text,heading:text,tag:text,para:text,small:text,stash:text,done:text,esc:text});
  s.atlas={log:{ring:{choice:0}}};
  assert.equal(ui.select(s,'bo-draft-green'),'review');
  assert.match(ui.views.review(s),/Survey · \+0 extra. Existing \+5 from High mooring/i);
  assert.equal(s.borough.square,null);
  s.borough.homes='quay';
  s.life.heat='share';
  const before=structuredClone(s);
  assert.match(ui.views.floor(s),/Rescue · \+0 extra. Existing \+5 from Loft watch/);
  assert.match(ui.views.floor(s),/Salvage · \+5 search points/);
  assert.deepEqual(s,before);
});

test('The first heat main can displace or restore Grain help, unless the Atlas covers it',()=>{
  const s=late('baths');
  s.borough.square='market';
  const old={...s,age:{results:{}}};
  assert.match(heatChange(old,s),/Grain · −5.*Repair · \+5/);
  s.atlas=old.atlas={log:{orchard:{choice:0}}};
  const warm={...s,borough:{...s.borough,pipe:true}};
  assert.match(heatChange(s,warm),/Grain · \+0 extra/);
  assert.doesNotMatch(heatChange(old,s),/−5/);
});
