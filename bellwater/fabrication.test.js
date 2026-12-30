import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,loadTown,townKey} from './campaign.js';
import {resourceLedger,hour} from './resource-ledger.js';
import {blueprint,relics} from './equipment.js';
import {keepWork} from './works-keepsakes.js';
import {fieldPlan,applyTechnique} from './field-orders.js';
import {fabricationPages,workshopUses} from './fabrication-ui.js';
import {
  readWorks,worksLimits,worksStock,canteen,make,makeOffer,produce,recipe,investment,invest,
  worksMethods,sharedMethods,selectedMethod,selectMethod,setOrder,collectParcel
} from './fabrication.js';

function town(opts={}){
  return Object.assign(fresh(Date.now(),13),{
    wheel:'oak',orin:true,ending:'keeper',machine:'saw',worked:true,landing:'mill',
    taught:true,second:true,hauled:true,leader:'self',tunnel:true,power:true,third:true,
    car:'freight',flour:24,timber:48,ore:24,works:readWorks()
  },opts);
}
const stores=s=>[s.flour,s.timber,s.ore,s.works?.parts,s.works?.kits];
function copy(s,k){
  s.age.results[relics[k][2]]={};
  s.age.results[blueprint(k)]={};
}

test('No age I orders or investments. An older train save opens with empty shelves and automation off',t=>{
  const first=town({car:null,works:readWorks({order:'both'})});
  assert.equal(worksStock(first),'');
  assert.equal(produce(first),null);
  assert.equal(investment(first,'build','bench'),null);
  assert.ok(!setOrder(first,'kits')&&!make(first,'kits'));
  const old=town();
  delete old.works;
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{if(prev)Object.defineProperty(globalThis,'localStorage',prev);else delete globalThis.localStorage});
  const data=new Map([[townKey,JSON.stringify(old)]]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  const s=loadTown(old.at);
  assert.deepEqual(s.works,readWorks());
  assert.deepEqual(stores(s),[24,48,24,0,0]);
  setOrder(s,'both');
  assert.ok(make(s,'kits'));
  data.set(townKey,JSON.stringify(s));
  assert.deepEqual(loadTown(old.at).works,s.works);
});

test('Damaged stock and method registries are bounded and deduplicated',()=>{
  const w=readWorks({parts:99,kits:-2,order:'constructor',claimed:[-1,9,0,0,'1'],methods:['reed'],method:'reed'});
  assert.deepEqual(w,{...readWorks(),parts:2,claimed:[0]});
  const s=town({works:readWorks({built:['bench','bench','bad','siding'],methods:['bad','reed','reed'],
    shared:['reed'],ally:'reed',method:'reed',parts:99,kits:1.2})});
  assert.deepEqual(s.works.built,['bench','siding']);
  assert.deepEqual(s.works.methods,['reed']);
  assert.deepEqual(s.works.shared,[]);
  assert.equal(selectedMethod(s),null);
  assert.ok(!selectMethod(s,'reed')&&!setOrder(s,'__proto__')&&!make(s,['parts']));
  assert.deepEqual(stores(s),[24,48,24,4,0]);
});

test('Instant goods and hourly orders protect stores, try the other shelf and stop at capacity',()=>{
  const s=town({flour:5,ore:7,timber:15});
  assert.ok(!make(s,'parts'));
  assert.match(makeOffer(s,'parts').why,/Need 1 more ore/);
  assert.equal(produce(s),null);
  setOrder(s,'both');
  assert.equal(produce(s),'kits');
  assert.deepEqual(stores(s),[3,4,7,0,1]);
  assert.equal(produce(s),null);
  Object.assign(s,{flour:10,ore:24,timber:48});
  s.life.priority='flour';
  assert.equal(produce(s),null);
  s.flour=15;
  assert.deepEqual([produce(s),produce(s),produce(s)],['parts','parts','kits']);
  assert.deepEqual(stores(s),[9,37,12,2,2]);
  s.flour=24;
  const before=structuredClone(s);
  assert.equal(produce(s),null);
  assert.deepEqual(s,before);
});

test('Forecast runs after trade, itemizes actual costs and never spends shared stock',()=>{
  const s=town({flour:5,ore:7,timber:1});
  s.life.priority='timber';
  setOrder(s,'both');
  const original=structuredClone(s),ledger=resourceLedger(s);
  assert.deepEqual(s,original);
  const ore=ledger.stock.find(r=>r.id==='ore');
  assert.deepEqual(ore.lines.map(x=>x.amount),[2,-1,-6]);
  assert.equal(ore.lines.at(-1).source,'Machine part');
  const w=s.works;
  hour(s);
  assert.equal(w.parts,0);
  assert.equal(s.works.parts,1);
  for(const row of ledger.stock)assert.equal(row.after,s[row.id]);
});

test('Investment costs compete for the same shelf, survive restoration and never charge twice',()=>{
  const s=town();
  assert.deepEqual(worksLimits(s),{parts:2,kits:2});
  assert.ok(make(s,'parts')&&make(s,'kits')&&make(s,'kits'));
  assert.ok(invest(s,'build','siding'));
  assert.deepEqual(worksLimits(s),{parts:4,kits:4});
  assert.ok(!invest(s,'build','canteen')&&!invest(s,'build','siding'));
  assert.ok(make(s,'kits')&&make(s,'kits'));
  assert.ok(invest(s,'build','canteen'));
  assert.ok(canteen(s));
  assert.deepEqual(stores(s),[8,4,18,0,0]);
  assert.equal(investment(s,'build','ironfall'),null);
  assert.deepEqual(readWorks(s.works),s.works);
});

test('A personal blueprint becomes a crew method and an optional regional order',()=>{
  const s=town({works:readWorks({parts:2,kits:2})});
  assert.ok(invest(s,'build','bench'));
  assert.ok(!invest(s,'teach','charm'));
  copy(s,'charm');copy(s,'gauge');
  assert.ok(invest(s,'teach','charm'));
  assert.equal(selectedMethod(s),'charm');
  assert.deepEqual(recipe(s,'kits').price,{timber:11,flour:1});
  assert.ok(!invest(s,'teach','charm')&&!invest(s,'share','charm'));
  Object.assign(s.age.results,{gear:{drive:'torque'},trial:{link:'ironfall'},exchange:{}});
  assert.deepEqual(investment(s,'build','ironfall').price,{parts:2,kits:1,flour:2});
  assert.ok(make(s,'parts')&&make(s,'kits')&&invest(s,'build','ironfall'));
  assert.ok(make(s,'parts')&&invest(s,'share','charm'));
  assert.ok(make(s,'parts')&&invest(s,'teach','gauge'));
  assert.deepEqual(worksMethods(s),['charm','gauge']);
  assert.deepEqual(sharedMethods(s),['charm']);
  assert.equal(selectedMethod(s),'gauge');
  assert.equal(selectedMethod(s,true),'charm');
  assert.ok(!selectMethod(s,'gauge',true));
  assert.deepEqual(recipe(s,'parts').price,{ore:3,flour:2});
  assert.deepEqual(recipe(s,'kits').price,{timber:11,flour:2});
  assert.ok(selectMethod(s,'off')&&selectMethod(s,'off',true));
  assert.deepEqual(recipe(s,'parts').price,{ore:4,flour:2});
  assert.equal(selectedMethod(s,true),null);
});

test('Only an assigned method travels. A matching ally brings a distinct regional order without duplicating it',()=>{
  const s=town({works:readWorks({built:['bench','ironfall'],methods:['charm','gauge','lining'],shared:['charm','lining']})});
  for(const key of ['gauge','lining','charm','reed'])copy(s,key);
  s.age.gear.slots={mara:'reed',tess:'lining'};
  s.age.results.exchange={};
  assert.ok(selectMethod(s,'charm',true));
  assert.equal(fieldPlan(s,'seam').tools.charm,undefined);
  assert.ok(selectMethod(s,'charm'));
  assert.equal(fieldPlan(s,'seam').tools.charm,'crew');
  assert.equal(fieldPlan(s,'cJunction').tools.gauge,undefined);
  assert.ok(selectMethod(s,'gauge')&&selectMethod(s,'lining',true));
  const trip={id:'cJunction',ctx:{ordersV:1,fieldPlan:fieldPlan(s,'cJunction')},used:[],state:{phase:'sound',buoy:1}};
  assert.equal(trip.ctx.fieldPlan.tools.gauge,'crew');
  assert.equal(trip.ctx.fieldPlan.tools.lining,'ally');
  selectMethod(s,'off');selectMethod(s,'off',true);
  assert.ok(applyTechnique(trip,'use:gauge')&&applyTechnique(trip,'use:lining'));
  assert.ok(!applyTechnique(trip,'use:lining'));
  assert.equal(trip.state.buoy,4);
  assert.ok(trip.state.quiet);
});

test('A technique preview names only the outings the player has finished',()=>{
  const s=town({works:readWorks({built:['bench']})});
  copy(s,'charm');
  const pages=fabricationPages({tag:String,small:String,esc:String,btn:(id,t,d)=>[id,t,d].join(' ')});
  pages.select(s,'fab-tab-teach');
  assert.doesNotMatch(pages.views.fabrication(s),/The Last Lantern|The breathing kiln/);
  s.age.results.seam={};
  const page=pages.views.fabrication(s);
  assert.match(page,/The Last Lantern/);
  assert.doesNotMatch(page,/The breathing kiln/);
});

test('Every pattern still requires raw inputs even after both exchanges and the cheapest drive',()=>{
  for(const car of ['people','freight'])for(const drive of ['speed','torque']){
    const s=town({car,works:readWorks({built:['bench','ironfall','larkspur'],methods:Object.keys(relics)})});
    Object.assign(s.age.results,{gear:{drive},exchange:{}});
    for(const k of Object.keys(relics)){
      copy(s,k);
      assert.ok(selectMethod(s,k));
      const part=recipe(s,'parts').price,kit=recipe(s,'kits').price;
      assert.ok(part.ore>=3&&kit.timber>=6&&part.flour>=1&&kit.flour>=1);
    }
  }
});

test('The first qualifying replay grants a single parcel, retained until there is shelf space',()=>{
  const s=town({works:readWorks({parts:2})});
  Object.assign(s.age.results,{seam:{},kiln:{}});
  assert.ok(!collectParcel(s,0,'kits'));
  keepWork(s,'seam');
  assert.ok(!collectParcel(s,0,'parts'));
  assert.ok(collectParcel(s,0,'kits'));
  keepWork(s,'kiln');
  s.works=readWorks(s.works);
  assert.ok(!collectParcel(s,0,'parts')&&!collectParcel(s,0,'kits'));
  assert.equal(s.age.keepsakes[0],'seam');
  assert.deepEqual(stores(s),[24,48,24,2,1]);
});

test('Workshop preview, cancellation, confirmation and navigation preserve the correct page and stock',()=>{
  const s=town({works:readWorks({parts:1,kits:1})});
  const pages=fabricationPages({tag:String,small:String,esc:String,btn:(id,t,d)=>[id,t,d].join(' ')});
  const run=key=>pages.select(s,key),view=()=>pages.views.fabrication(s);
  run('fab-tab-build');
  const back=pages.snapshot();
  run('fab-review-build-bench');
  assert.match(view(),/fab-do-accept-build-bench/);
  back();
  assert.match(view(),/fab-review-build-bench/);
  run('fab-do-accept-build-bench');
  assert.deepEqual(stores(s),[24,48,24,1,1]);
  run('fab-review-build-bench');run('fab-do-accept-build-bench');
  assert.deepEqual(stores(s),[24,48,24,0,0]);
  assert.match(view(),/✓ Guild teaching bench/);
  run('fab-tab-keeps');
  assert.doesNotMatch(view(),/Age III/);
  s.age.results.exchange={};
  assert.match(view(),/Age III/);
});

test('Even a patched wheel with a lone winch can fill eight slots and go idle before the offline cap',()=>{
  for(const car of ['people','freight'])for(const priority of ['mill','flour','timber']){
    const s=town({wheel:'patch',landing:'quay',machine:'winch',car,flour:0,timber:0,ore:0,
      works:readWorks({built:['siding'],order:'both'})});
    s.life.priority=priority;
    for(let i=0;i<168;i++)hour(s);
    assert.equal(s.works.parts,4);
    assert.equal(s.works.kits,4);
    const full=stores(s);
    hour(s);
    assert.deepEqual(stores(s),full);
  }
});

test('Workshop previews only affordable investments and eligible first loads, without packing or paying',()=>{
  const s=town({works:readWorks({parts:2,kits:2})});
  s.age.results.firstBell={};
  const before=structuredClone(s);
  const uses=workshopUses(s);
  assert.ok(uses.some(o=>o.id==='fab-review-build-bench'));
  assert.match(uses.find(o=>o.id==='episode-seam').line,/1 machine part replaces 8 ore/);
  assert.deepEqual(s,before);
  s.age.files.seam={};
  assert.ok(!workshopUses(s).some(o=>o.id==='episode-seam'));
  delete s.age.files.seam;
  s.age.results.seam={};
  assert.ok(!workshopUses(s).some(o=>o.id==='episode-seam'));
  s.works=readWorks();
  assert.deepEqual(workshopUses(s),[]);
  assert.deepEqual(workshopUses(town({car:null})),[]);
});
