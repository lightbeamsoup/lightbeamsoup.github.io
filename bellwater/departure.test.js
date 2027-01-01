import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {cartOptions} from './connection.js';
import {routeSupport} from './connection-gear.js';
import {comparisons,gearComparison} from './gear-compare.js';
import {departureActions} from './field-ui.js';

function town(){
  const s=Object.assign(fresh(0,3),{car:'people',orin:true,flour:48,timber:60,ore:50});
  Object.assign(s.age.results,{jobMara:{},apprentice:{},jobOrin:{},kiln:{},cCouncilMap:{councilFirst:'school'}});
  return s;
}

test('The packing card and gear comparison agree when the beacon or jetty is already staffed',()=>{
  const s=town(),r=s.age.results;
  const cove='cCouncilCove',grove='cCouncilGrove';
  assert.match(comparisons(s,cove).note,/Beacon already lit/);
  assert.deepEqual(gearComparison(s,cove,'reed').techniques,[]);
  r.cCouncilCove={councilPilot:'tug'};
  assert.equal(routeSupport(s,grove),undefined);
  assert.match(gearComparison(s,grove,'hook').techniques.join(),/Lose “Make a floating jetty”/);
  r.cCouncilCove.councilPilot='skiff';
  assert.match(routeSupport(s,grove).detail,/skiff/);
  assert.deepEqual(gearComparison(s,grove,'hook').techniques,[]);
  r.cCouncilMap.councilFirst='grove';
  r.cCouncilCove.councilPilot='tug';
  const original=structuredClone(s);
  assert.match(routeSupport(s,grove).detail,/nursery/);
  assert.equal(routeSupport(s,cove),undefined);
  assert.match(gearComparison(s,cove,'reed').techniques.join(),/Gain “Strike the beacon”/);
  assert.deepEqual(s,original);
});

function controls(t,id){
  const s=town(),events=[];
  const all=n=>[n,...n.children.flatMap(all)];
  const node=tag=>({tagName:tag.toUpperCase(),children:[],dataset:{},className:'',textContent:'',
    append(child){this.children.push(child)},setAttribute(k,v){this[k]=v},scrollIntoView(){},
    querySelectorAll(){return all(this).filter(el=>el.dataset.loadChoice)}});
  const prior=globalThis.document,el=node('div');
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  globalThis.document={createElement:node,getElementById:key=>key==='pages'?{querySelector:()=>null}:{close(){events.push('close')}}};
  departureActions(el,s,id,code=>events.push(code),()=>events.push('equip'),()=>events.push('refresh'),()=>cartOptions(s,id));
  const bar=el.children.at(-1);
  assert.equal(bar.className,'departureActions');
  assert.equal(bar.children.length,2);
  const [compare,depart]=bar.children;
  assert.equal(depart.dataset.depart,id);
  assert.equal(all(el).filter(b=>b.className.includes('solid')).length,1);
  return {s,events,compare,depart,option:id=>all(el).find(n=>(n.dataset.cart||n.dataset.loadChoice)===id)};
}

test('A short regional departure has exactly two actions and no empty cart',t=>{
  const {depart,compare,events}=controls(t,'cCouncilCove');
  assert.equal(compare.textContent,'Compare gear');
  assert.equal(depart.textContent,'Depart · Free');
  compare.onclick();
  assert.deepEqual(events,['close','equip']);
});

test('A cargo price toggles the single departure between paid and free without starting the outing',t=>{
  const {s,events,depart,option}=controls(t,'cPosts');
  const original=structuredClone(s);
  option('load-parts').onclick();
  assert.match(depart.textContent,/12 ore/);
  option('load-scouts').onclick();
  assert.equal(option('load-parts')['aria-pressed'],'false');
  assert.match(depart.textContent,/24 timber/);
  option('load-scouts').onclick();
  assert.equal(depart.textContent,'Depart · Free');
  assert.deepEqual(s,original);
  assert.deepEqual(events,[]);
  depart.onclick();
  assert.deepEqual(events,['close','none']);
});

test('A cart quote refreshes without departing if the available supplies change',t=>{
  const cart=controls(t,'cJunction');
  assert.equal(cart.option('local')['aria-pressed'],'true');
  cart.option('parts').onclick();
  assert.match(cart.depart.textContent,/6 timber/);
  cart.s.timber=0;
  cart.depart.onclick();
  assert.deepEqual(cart.events,['refresh']);
});

test('A ridge load also rechecks its cost before departure',t=>{
  const ridge=controls(t,'cRidge1');
  ridge.option('load-parts').onclick();
  ridge.s.ore=0;
  ridge.depart.onclick();
  assert.deepEqual(ridge.events,['refresh']);
});
