import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move} from './campaign.js';
import {onField,readCompany} from './company.js';
import {readBoard} from './board.js';
import {route,isAssignment} from './industry.js';
import {connectionEpisodes,connectionIds} from './connection.js';
import {openEpisode,play,undoTrip} from './chapters.js';
import {masterTitle,masterKey} from './mastery.js';
import {blueprint,equip,outfit,relics} from './equipment.js';
import {readWorks} from './fabrication.js';
import {fieldBrief,fieldPlan,fieldOptions,fieldSummary,fieldReceipt} from './field-orders.js';
import {kitBrief,orderStrip} from './field-ui.js';
import {missionRows} from './mission-help.js';
import {captainPlan} from './story-captain.js';
import {gearComparison} from './gear-compare.js';

const choices={mara:['storm','haven'],orin:['tow','sling'],tess:['shield','dial'],pip:['pass','light']};
function trained(masters){
  const s=fresh(0,7);
  for(const action of 'oak loaves keeper saw work mill teach cast haul lead marked power ring people'.split(' ')){
    assert.ok(move(s,action,0));
  }
  const results=s.age.results;
  Object.assign(results,{order:{},reedbank:{charter:'school'},forge:{masterwork:true},survey:{hamlet:true}});
  for(const id of route)results[id]={};
  s.company.teams.crewRiver=['mara','tess'];
  s.board=readBoard(s.board);
  for(const founder of Object.keys(choices)){
    results['job'+founder[0].toUpperCase()+founder.slice(1)]={hero:founder};
    s.board.xp[founder]=['survey','repair','rescue'];
    for(const k of s.board.xp[founder])onField(s,founder,k);
  }
  s.company.masters=masters;
  for(const [hero,choice] of Object.entries(masters)){
    const stow=masterKey(hero,choice);
    assert.ok(equip(s,Object.keys(relics).find(k=>k!==stow&&relics[k][0]===hero)));
  }
  return s;
}
function run(s,trip,commands){
  for(const cmd of commands.split(' '))assert.ok(play(s,trip,cmd),trip.id+' · '+cmd);
}
function restored(s){
  const next=JSON.parse(JSON.stringify(s));
  next.company=readCompany(next.company);
  return next;
}

test('A Master lends the stowed move at the first exchange, with no bonus to stock or extra charge',()=>{
  const s=trained({tess:'dial'});
  delete s.age.results.exchange;
  const title=masterTitle('tess','dial');
  const before=structuredClone(s);
  const card=fieldSummary(s,'exchange').find(a=>a.id==='gauge');
  assert.ok(card.source.includes(title));
  assert.equal(card.ally,false);
  assert.ok(gearComparison(s,'exchange','gauge').techniques.some(t=>t.includes('Keep “Sell a survey”')));
  assert.deepEqual(s,before);
  const trip=openEpisode(s,'exchange');
  assert.equal(trip.ctx.kit.gauge,false);
  assert.equal(trip.ctx.fieldPlan.tools.gauge,'master');
  assert.equal(trip.ctx.fieldPlan.tools.charm,'hero');
  assert.equal(trip.ctx.captain,undefined);
  const plain=structuredClone(before);
  plain.company.masters={};
  assert.deepEqual(trip.state.stock,openEpisode(plain,'exchange').state.stock);
  run(s,trip,'pick0 use:gauge');
  assert.ok(trip.feedback.includes(title));
  assert.ok(fieldOptions(trip).find(a=>a.id==='charm').spent);
  run(s,trip,'send next town local next town local next town local next sign');
  const receipt=s.age.results.exchange.dispatch;
  assert.deepEqual(receipt.used,['gauge']);
  assert.ok(fieldReceipt('exchange',receipt).includes(title));
  assert.match(fieldReceipt('exchange',receipt),/Sell a survey/);
});

test('A regional lesson freezes on departure, rewinds, signs once, and survives a replay with other gear',()=>{
  const s=trained({pip:'light'});
  const title=masterTitle('pip','light');
  const trip=openEpisode(s,'cPostbag');
  run(s,trip,'ren brin book arch use:lantern');
  assert.equal(trip.state.phase,'ring');
  assert.ok(equip(s,'lantern'));
  const saved=restored(s),resumed=openEpisode(saved,trip.id);
  assert.equal(resumed.ctx.fieldPlan.tools.lantern,'master');
  assert.deepEqual(resumed.state,trip.state);
  const undo=undoTrip(saved,resumed);
  assert.equal(undo.state.phase,'arch');
  assert.ok(fieldOptions(undo)[0].source.includes(title));
  run(saved,undo,'use:lantern shine');
  const first=structuredClone(saved.age.results.cPostbag);
  assert.ok(fieldReceipt('cPostbag',first.fieldReceipt).includes(title));
  const practice=openEpisode(saved,trip.id);
  assert.equal(practice.ctx.fieldPlan.tools.lantern,'hero');
  run(saved,practice,'ren brin book arch use:lantern shine');
  assert.deepEqual(saved.age.results.cPostbag,first);
});

test('Older trips and equipped, copied, taught or allied methods never get displaced by a Master',()=>{
  const s=trained({});
  const first=openEpisode(s,'cPostbag');
  assert.equal(first.ctx.fieldPlan.tools.lantern,undefined);
  s.company.masters={pip:'light'};
  assert.equal(openEpisode(restored(s),'cPostbag').ctx.fieldPlan.tools.lantern,undefined);
  assert.equal(fieldPlan(s,'cPostbag').tools.lantern,'master');
  s.age.results[blueprint('lantern')]={};
  equip(s,'issue-lantern');
  assert.equal(fieldPlan(s,'cPostbag').tools.lantern,'pattern');
  equip(s,'stow');
  s.works=readWorks({built:['bench','ironfall'],methods:['lantern'],method:'lantern'});
  assert.equal(fieldPlan(s,'cPostbag').tools.lantern,'crew');
  s.works=readWorks({...s.works,shared:['lantern'],ally:'lantern'});
  assert.equal(fieldPlan(s,'cPostbag').tools.lantern,'ally');
  assert.ok(!fieldPlan(s,'cPostbag').master);
});

test('A captain never chooses a Master’s move and shares its charge with a taught order',()=>{
  const s=trained({orin:'sling'});
  for(const id of connectionIds.slice(0,connectionIds.indexOf('cPosts')))s.age.results[id]={};
  s.age.results[blueprint('gauge')]={};
  s.works=readWorks({built:['bench','ironfall'],methods:['gauge'],method:'gauge'});
  const t=openEpisode(s,'cPosts');
  assert.equal(t.ctx.fieldPlan.tools.hook,'master');
  assert.deepEqual(t.ctx.captain.keys,['gauge']);
  assert.ok(missionRows(t).some(([,text])=>text.includes('same charge')));
  run(s,t,'weather rain none captain');
  const manual=restored(s),left=openEpisode(manual,'cPosts');
  run(manual,left,'use:hook');
  assert.equal(play(manual,left,'watch:on'),false);
  assert.deepEqual(left.used,['hook']);
  run(s,t,'watch:on');
  assert.deepEqual(t.used,['gauge']);
  assert.equal(play(s,t,'use:hook'),false);
});

test('The packing brief, gear menu and help identify the same teacher before using or undoing a lesson',t=>{
  const node=tag=>({tag,children:[],dataset:{},textContent:'',classList:{add(){}},
    append(child){this.children.push(child)},replaceChildren(){this.children=[]},setAttribute(){}});
  const prior=globalThis.document,bar=node('section');
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  globalThis.document={createElement:node,getElementById:()=>bar};
  const all=n=>[n,...n.children.flatMap(all)];
  const text=n=>all(n).map(c=>c.textContent).join(' ');
  const s=trained({tess:'dial'}),title=masterTitle('tess','dial');
  kitBrief(bar,s,'exchange');
  assert.match(text(bar),/Sell a survey \(Master\)/);
  assert.ok(text(bar).includes(title));
  let trip=openEpisode(s,'exchange');
  assert.ok(missionRows(trip).some(([label,info])=>label==='Master’s lesson'&&info.includes(title)));
  run(s,trip,'pick0');
  const show=()=>orderStrip(trip,cmd=>run(s,trip,cmd),()=>{trip=undoTrip(s,trip)});
  show();
  const offer=all(bar).find(c=>c.dataset.tactic==='gauge');
  assert.ok(text(offer).includes(title));
  offer.onclick();
  show();
  assert.ok(text(bar).includes(title));
  all(bar).find(c=>c.textContent.includes('Undo')).onclick();
  show();
  assert.deepEqual(trip.used,[]);
  assert.ok(all(bar).find(c=>c.dataset.tactic==='gauge'));
});

test('All schools share one opening in each Age II and III kit and grant no captain permission',()=>{
  const trips=[...route.filter(isAssignment),...Object.keys(connectionEpisodes)];
  const seen=new Set();
  for(let mask=0;mask<16;mask++){
    const masters=Object.fromEntries(Object.entries(choices).map(([hero,paths],i)=>[hero,paths[(mask>>i)&1]]));
    const s=trained(masters),plain={...s,company:{...s.company,masters:{}}};
    const selected=Object.entries(masters).map(([id,key])=>masterKey(id,key));
    assert.deepEqual(outfit(s),outfit(plain));
    for(const id of trips){
      const plan=fieldPlan(s,id),base=fieldPlan(plain,id);
      if(!plan)continue;
      assert.deepEqual(captainPlan(s,id,plan),captainPlan(plain,id,base));
      for(const [key,source] of Object.entries(base.tools))assert.equal(plan.tools[key],source);
      const taught=Object.keys(plan.tools).filter(k=>plan.tools[k]==='master');
      const first=fieldBrief(id).find(a=>!base.tools[a.id]&&selected.includes(a.id));
      assert.deepEqual(taught,first?[first.id]:[]);
      if(taught.length)seen.add(taught[0]);
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(relics)));
});
