import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move} from './campaign.js';
import {episodes,openEpisode,play,available} from './chapters.js';
import {roster} from './guild.js';
import {beforeLeaving} from './optional-paths.js';
import {shipments} from './order.js';
import {oreGrid} from './iron-seam.js';
import {charges} from './iron-gear.js';

function steps(s,episode,...commands){
  for(const cmd of commands)assert.ok(play(s,episode,cmd),episode.id+' · '+cmd);
}
function opening(){
  const s=fresh(Date.now(),12);
  for(const id of ['patch','loaves','lamp','saw'])assert.ok(move(s,id,s.at));
  return s;
}
function actions({id,state,ctx}){
  const v=episodes[id].view(state,ctx);
  return [...v.actions,...v.spots||[]].filter(a=>!a.disabled).map(a=>a.id);
}
// Test the actual chapter actions, including the route back from a warning.
// A review never counts as an order and must be safe to repeat on resume.
function review(episode,cmd,stay){
  const legal=actions(episode),snapshot=structuredClone(episode.state);
  assert.ok(legal.includes(cmd),episode.id+' offers '+cmd);
  const note=beforeLeaving(episode,cmd);
  assert.deepEqual(episode.state,snapshot);
  if(stay===null){assert.equal(note,null);return}
  assert.ok(note?.short&&note.title&&note.back&&note.details.length);
  assert.equal(note.stay,stay);
  if(stay){
    assert.ok(legal.includes(stay),episode.id+' can return via '+stay);
    assert.equal(beforeLeaving(episode,stay),null);
  }
  return note.details.join(' ');
}

test('Landing order review protects the kit, resumes exactly and leaves the original receipt intact on replay',()=>{
  let s=opening(),e=openEpisode(s,'order');
  const xp=roster(s);
  steps(s,e,'mill','yard','run','next','mill','mill','yard','run');
  const first=review(e,'finish','orders');
  assert.match(first,/bakehouse · Ready now/);
  assert.match(first,/School benches · Need 3 timber/);
  assert.match(first,/Emergency kits · Need 1 timber/);
  assert.match(first,/1 XP either way/);
  steps(s,e,'orders','send1');
  assert.deepEqual([e.state.flour,e.state.timber,e.state.sent],[9,11,[]]);
  steps(s,e,'send0','board');
  const left=review(e,'finish','orders');
  assert.doesNotMatch(left,/bakehouse/);
  assert.match(left,/2 flour \+ 1 timber/);
  const saved=JSON.stringify(s);
  s=JSON.parse(saved);
  e=openEpisode(s,'order');
  assert.equal(review(e,'finish','orders'),left);
  assert.equal(JSON.stringify(s),saved);
  steps(s,e,'finish');
  assert.deepEqual([s.flour,s.timber,s.age.results.order.favors],[5,9,1]);
  for(const hero of ['mara','orin','tess'])assert.equal(roster(s)[hero].xp,xp[hero].xp+1);
  const result=structuredClone(s.age.results.order),earned=roster(s);
  e=openEpisode(s,'order');
  steps(s,e,'mill','yard','run','next','mill','mill','yard','run',
    'next','mill','yard','yard','run','orders','send0','send1','send2');
  assert.deepEqual(shipments(e.state),[]);
  review(e,'finish',null);
  steps(s,e,'finish');
  assert.equal(e.state.result.favors,3);
  assert.deepEqual(s.age.results.order,result);
  assert.deepEqual(roster(s),earned);
  assert.deepEqual([s.flour,s.timber],[5,9]);
});

test('Building the landing first keeps all three requests available and a late delivery respects the caps',()=>{
  const s=opening();
  for(const cmd of ['work','quay'])assert.ok(move(s,cmd,s.at));
  assert.ok(available(s,'order'));
  s.flour=23;s.timber=47;
  const e=openEpisode(s,'order');
  steps(s,e,'mill','yard','run','next','mill','mill','yard','run','next','mill','yard','yard','run');
  assert.equal(shipments(e.state).filter(j=>!j.need).length,3);
  steps(s,e,'orders','send2','send0','board');
  assert.equal(beforeLeaving(e,'finish').short,'Closes 1 village order');
  steps(s,e,'orders','send1');
  review(e,'finish',null);
  steps(s,e,'finish');
  assert.deepEqual([s.flour,s.timber,s.landing,s.age.results.order.favors],[24,48,'quay',3]);
});

// Start each fixture with the real chapter's defaults. Skip only the orders
// leading to the decision so changes in the chapter's buttons fail here.
function scene(id,patch){
  const ctx={town:{machine:'saw',landing:'quay'},crew:{pip:{}},results:{},kit:{},support:{}};
  return {id,ctx,state:{...episodes[id].initial(ctx),...patch}};
}
test('Reedbank distinguishes the first whistle, missing charter options and a reachable keepsake',()=>{
  const e=scene('reedbank',{page:'reach'}),t=e.state;
  assert.match(review(e,'next','whistle'),/voyage/);
  t.river.index=1;
  review(e,'next',null);
  t.page='boarding';t.choice=0;t.pledges=[0,null,2];t.river.mail=[0];
  const partial=review(e,'depart','charter');
  assert.match(partial,/Sol/);
  assert.doesNotMatch(partial,/compass/);
  t.pledges[1]=1;t.river.mail.push(1);
  assert.match(review(e,'depart','charter'),/compass/);
  t.keepsake=true;
  review(e,'depart',null);
});
test('Fen’s second order upgrades the chosen tool and the third still unlocks both trades',()=>{
  const e=scene('forge',{phase:'finish',tool:'lens',emblem:'wheel',commissions:['boat']});
  assert.match(review(e,'deliver','back'),/\+12 to \+16/);
  e.state.tool='brace';
  assert.match(review(e,'deliver','back'),/4 to 6 seconds/);
  e.state.commissions.push('aqueduct');
  const last=review(e,'deliver','back');
  assert.match(last,/both trades/);
  assert.doesNotMatch(last,/extra XP/);
  e.state.commissions.push('compass');
  review(e,'deliver',null);
});
test('Filing the survey and leaving the switchboard distinguish Lowfern from the district post',()=>{
  const e=scene('survey',{phase:'report',route:'road',routes:[{route:'road'}]});
  const first=review(e,'send','village');
  assert.match(first,/Lowfern/);
  assert.match(first,/Kestrel Ridge/);
  e.state.hamlet=true;
  assert.doesNotMatch(review(e,'send','other'),/Lowfern/);
  e.state.routes.push({route:'ridge'});
  review(e,'send',null);
  const board=scene('signal',{phase:'board',mail:true,doneJobs:[0,1,2,3]});
  const options=review(board,'fix7');
  assert.match(options,/Pump/);assert.match(options,/Crossing/);
  assert.doesNotMatch(options,/ridge choir/);
  board.state.doneJobs.push(4,5);
  assert.match(review(board,'fix7'),/1 scout/);
  board.state.doneJobs.push(6);
  review(board,'fix7',null);
  board.state.doneJobs.pop();board.state.mail=false;
  review(board,'fix7',null);
});
test('Each gallery checks its own journal and only the rim can lead to spare pinions',()=>{
  for(let level=0;level<3;level++){
    const e=scene('seam',{phase:'mine',level,history:[],pings:0});
    const map=oreGrid(e.state);
    e.state.dug=Array.from(map,(k,i)=>'*ES'.includes(k)?i:null).filter(i=>i!==null);
    assert.match(review(e,'climb'),/journal/);
    e.state.dug.push(map.indexOf('s'));
    review(e,'climb',null);
  }
  for(const [batch,d] of charges.entries()){
    const e=scene('gear',{phase:'fire',batch,bars:[0,2,4,6],heat:d.target,carbon:d.carbon});
    if(batch===1)assert.match(review(e,'cool','spare'),/hoist pulls/);
    else review(e,'cool',null);
  }
});
test('Industry warnings lead to the annex, postal lesson and optional fourth shift',()=>{
  const yard=scene('yard',{phase:'found'});
  assert.match(review(yard,'layout','annex'),/two crates/);
  const e=scene('apprentice',{phase:'school',lesson:2,finished:[0,1,2],marks:3});
  assert.match(review(e,'exam','another'),/1 map/);
  e.state.marks=4;
  assert.match(review(e,'exam','another'),/part is secured/);
  e.state.lesson++;e.state.finished.push(3);
  review(e,'exam',null);
  const shift=scene('shift',{phase:'next',night:2,operator:'fen'});
  assert.match(review(shift,'office','another'),/market/);
  shift.state.night++;
  review(shift,'office',null);
});
test('The last route comparison also closes a slope. Only missing tracks and flags are named',()=>{
  for(const [area,effect] of [/hound/,/wisp/,/during the fight/].entries()){
    const e=scene('pass',{phase:'gate',area,found:[],fixes:['A','B']});
    const left=review(e,'advance','back');
    assert.match(left,effect);
    assert.match(left,/spare/);
    if(area===2)assert.match(left,/Comparing routes/);
    e.state.fixes.push('C');
    assert.doesNotMatch(review(e,'advance','back'),/spare/);
    e.state.found.push(area);
    review(e,'advance',null);
    e.state.fixes.pop();
    assert.doesNotMatch(review(e,'advance','back'),effect);
  }
});
