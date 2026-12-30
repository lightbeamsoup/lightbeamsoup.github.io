import test from 'node:test';
import assert from 'node:assert/strict';
import {
  valley,routes,locations,visit,atlasFinds,atlasBonus,readAtlas,
  exploreCredit,inspect,trace,sendAtlas,settleAtlas
} from './atlas.js';
import {atlasPages} from './atlas-ui.js';
import {fresh as settlement} from './campaign.js';
import {atlasSearch,atlasField,prepareBoard,scouts,plan} from './board.js';
import {upgrades} from './upgrades.js';
import {arrange,hire,recorded,crewName} from './company.js';
import {fieldTraining} from './field-training.js';
import {trainingSummary,trainingPanel} from './training-ui.js';

const fresh=(seed=123)=>({seed,atlas:readAtlas(),board:{},age:{results:{}}});
const reload=s=>{s.atlas=readAtlas(JSON.parse(JSON.stringify(s.atlas)))};
const player={id:'orin',name:'Orin',odds:100};
test('1,000 town seeds keep a stable map, river landmarks and separate touch targets',()=>{
  const seen=new Set();
  for(let seed=0;seed<1000;seed++){
    const l=valley(seed);
    assert.deepEqual(l,valley(seed));
    seen.add(l.variant);
    assert.equal(l.sites.chain[0],l.bends[4]);
    assert.equal(l.sites.span[0],l.bends[2]);
    const points=Object.values(l.sites);
    for(const [x,y] of points){
      assert.ok(x>=24&&x<=360&&y>=22&&y<=158);
      for(const [u,v] of points)if(u!==x||v!==y)assert.ok(Math.abs(x-u)>49||Math.abs(y-v)>42);
    }
  }
  assert.equal(seen.size,3);
});
test('Wisp marks a shortcut once. Story progress can find each lead independently',()=>{
  const s=fresh();
  assert.deepEqual(locations(s).filter(r=>r.known).map(r=>r.page),['ring']);
  assert.equal(inspect(s,'seam',0),false);
  for(const r of routes){
    assert.ok(exploreCredit(s,r.kind));
    assert.equal(exploreCredit(s,r.kind),null);
    reload(s);
    assert.ok(visit(s,r.id).ways.every(w=>w.via));
    assert.equal(visit(s,r.again),null);
  }
  assert.equal(atlasFinds(s).length,0);
  assert.equal(exploreCredit(s,'bogus'),null);
  const late={...fresh(),ending:'lamp',landing:'quay',machine:'saw',hauled:true,tunnel:true};
  assert.ok(locations(late).every(r=>r.known));
});
test('Conditions reverse the open path. Equipment, finding both clues or returning later opens the alternative',()=>{
  const s=fresh(),id='ring';
  const way=visit(s,id,'sun').ways.findIndex(w=>w.via);
  assert.equal(visit(s,id,'rain').ways[way].via,null);
  assert.ok(inspect(s,id,way));
  assert.equal(sendAtlas(s,id,player),false);
  assert.equal(trace(s,id,'rain'),false);
  s.board.tool='lamp';
  assert.ok(trace(s,id,'rain'));
  reload(s);
  assert.equal(settleAtlas(s,id,1-way),false);
  assert.ok(inspect(s,id,1-way));
  assert.ok(settleAtlas(s,id,1-way));
  assert.equal(atlasFinds(s)[0],id);
});
test('Both approaches and all twelve investigations survive save/load and only award one field credit per find',()=>{
  for(const choice of [0,1]){
    const s=fresh();
    let calls=0;
    const field=(town,id,kind,found)=>{calls++;assert.equal(id,null);assert.ok(found)};
    for(const r of routes){
      exploreCredit(s,r.kind);
      assert.ok(inspect(s,r.id,choice));
      assert.ok(trace(s,r.id));
      reload(s);
      assert.ok(settleAtlas(s,r.id,choice,field));
      assert.ok(atlasBonus(s,choice?r.next:r.kind));
      reload(s);
      assert.equal(settleAtlas(s,r.id,1-choice,field),false);
      assert.equal(visit(s,r.again),null);
    }
    assert.equal(calls,6);
    s.car='people';
    for(const r of routes){
      const id=r.again;
      assert.equal(visit(s,id).prior,choice);
      assert.ok(inspect(s,id,0));
      assert.ok(inspect(s,id,1));
      reload(s);
      assert.ok(settleAtlas(s,id,1-choice,field));
      assert.ok(atlasBonus(s,choice?r.kind:r.next));
      assert.equal(settleAtlas(s,id,choice,field),false);
    }
    assert.equal(calls,12);
    reload(s);
    assert.equal(atlasFinds(s).length,12);
    assert.ok(locations(s).every(r=>r.done));
    assert.ok(JSON.stringify(s.atlas).length<2000);
  }
});
test('A search is stable across reloads. A missed search gives the player the lead. The player still makes permanent decisions',()=>{
  for(const odds of [0,100]){
    const s=fresh();
    assert.ok(sendAtlas(s,'ring',{...player,odds}));
    reload(s);
    assert.equal(sendAtlas(s,'ring',player),false);
    assert.equal(!!visit(s,'ring').record.open,!!odds);
    if(!odds){inspect(s,'ring',0);inspect(s,'ring',1)}
    assert.deepEqual(atlasFinds(s),[]);
    assert.ok(settleAtlas(s,'ring',1,(town,id,kind)=>{assert.equal(id,odds?'orin':null);assert.equal(kind,'survey')}));
    assert.equal(atlasBonus(s,'survey'),null);
    assert.ok(atlasBonus(s,'repair'));
  }
});
test('Unknown keys and return visits without a first result are discarded',()=>{
  const log={ghost:{choice:1},glass:{way:1,open:true,choice:1},chain:{choice:2}};
  assert.deepEqual(readAtlas({log,notes:['ghost']}),readAtlas());
  assert.deepEqual(readAtlas(null),readAtlas());
});
test('Board controls render and route a manual trip, a return trip and a crew visit',()=>{
  const s=fresh(),u=(...args)=>args.join(' ');
  const api=atlasPages({btn:u,cols:u,para:u,tag:u,small:u,done:u,heading:u,esc:String,
    light:()=>({weather:'sun'}),scouts:()=>[player]});
  const press=id=>{assert.equal(api.select(s,id),'atlas');return api.views.atlas(s)};
  assert.equal(api.select(s,'gear'),null);
  assert.match(press('atlas'),/at-site-ring/);
  const ring=press('at-site-ring');
  assert.match(ring,/at-look-0/);
  assert.match(ring,/Survey · New help for crews/);
  assert.match(ring,/Repair · New help for crews/);
  press('at-look-0');press('at-look-1');
  const first=press('at-set-1');
  assert.match(first,/Folding catwalk/);
  assert.match(first,/rs-study-optics/);
  assert.match(first,/\+5 Repair search points/);
  s.car='freight';
  assert.match(press('atlas'),/at-site-glass/);
  press('at-site-glass');press('at-crew');
  assert.match(press('at-send-orin'),/at-set-0/);
  assert.match(press('at-set-0'),/Thunder jar/);
  assert.deepEqual(atlasFinds(s),['ring','glass']);
});

function scouting({rail=false,odds=100}={}){
  const now=Date.UTC(2026,3,17),s=settlement(now,123),team=rail?'crewRail':'crewRiver';
  if(rail){
    s.car='people';
    s.atlas.log.ring={way:0,both:true,open:true,choice:0};
  }
  prepareBoard(s,now);
  for(const id of ['rue','noll']){
    assert.ok(hire(s,id));
    assert.ok(arrange(s,team,id,'add'));
  }
  const u=(...parts)=>parts.join(' ');
  const api=atlasPages({btn:u,cols:u,para:u,tag:u,small:u,done:u,heading:u,esc:String,
    light:()=>({weather:'sun'}),scouts:()=>[{id:team,name:crewName(team),odds}],
    scouted:atlasSearch,field:(...args)=>atlasField(...args,now)});
  const press=id=>{assert.equal(api.select(s,id),'atlas');return api.views.atlas(s)};
  return {s,team,press};
}
test('Atlas shows conditional training for the actual job and keeps the original crew on return in both ages',()=>{
  for(const rail of [false,true]){
    const {s,team,press}=scouting({rail});
    const page=rail?'glass':'ring',kind=rail?'repair':'survey';
    const before=structuredClone(s),expected=fieldTraining(s,team,kind);
    press('at-site-'+page);
    const options=press('at-crew'),summary=trainingSummary(expected,'scout');
    assert.match(summary,/Rue/);
    assert.match(summary,/Noll/);
    assert.ok(options.includes(summary));
    assert.deepEqual(s,before);
    const returned=press('at-send-'+team),earned=trainingPanel(expected,String,'earned');
    assert.match(earned,/Rue/);
    assert.ok(returned.includes(earned));
    assert.deepEqual(recorded(s.company.fields.rue),[kind]);
    assert.deepEqual(recorded(s.company.bonds.lunch),[kind]);
    assert.ok(arrange(s,team,'rue','drop'));
    assert.ok(arrange(s,team,'tess','add'));
    assert.ok(press('at-set-0').includes(earned));
    assert.equal(s.company.fields.tess,undefined);
    assert.equal(s.company.fields.mara,undefined);
    reload(s);
    assert.ok(!press('at-site-'+page).includes(earned));
  }
});
test('A missed atlas search trains nobody. Leading the recovery credits only an available Mara',()=>{
  for(const busy of [false,true]){
    const {s,team,press}=scouting({odds:0});
    if(busy)s.board.away={hero:'mara'};
    const personal=fieldTraining(s,'mara','survey');
    const route=press('at-site-ring');
    if(busy)assert.match(route,/Mara is on duty/);
    else assert.ok(route.includes('Lead in person · '+trainingSummary(personal,'preview')));
    press('at-crew');
    const miss=press('at-send-'+team);
    assert.match(miss,/No crew practice/);
    assert.deepEqual(s.company.fields,{});
    press('at-look-0');press('at-look-1');
    const result=press('at-set-1');
    assert.equal(result.includes(trainingPanel(personal,String,'earned')),!busy);
    assert.deepEqual(recorded(s.company.fields.mara),busy?[]:['survey']);
    assert.equal(s.company.fields.rue,undefined);
    assert.equal(s.company.fields.noll,undefined);
  }
});

function outfitting(){
  const s=settlement(Date.UTC(2026,3,17),14);
  prepareBoard(s,s.at);
  s.board.tools=['line','lamp','shield'];
  const u=(...parts)=>parts.flat().join(' ');
  const api=atlasPages({btn:u,cols:u,para:u,tag:u,small:u,done:u,heading:u,esc:String,
    light:()=>({weather:'sun'}),scouts});
  const press=id=>{assert.equal(api.select(s,id),'atlas');return api.views.atlas(s)};
  return {s,press};
}
test('Atlas shows the other bank before commitment, including a shared district bonus and the open return',()=>{
  const {s,press}=outfitting();
  s.borough.square='green';
  s.board.tool='lamp';
  const points=kind=>plan(s,kind,'patrol',false,s.at,true).points;
  const before=points('survey'),repair=points('repair');
  const goal=id=>upgrades(s).find(a=>a.id==='atlas-'+id).effect;
  assert.match(press('atlas'),/New help for crews · Repair/);
  assert.match(press('at-site-ring'),/Survey · Already supported by Willow surveyors/);
  assert.match(goal('ring'),/Survey · \+0 extra/);
  press('at-look-0');
  const opened=press('at-trace-ring');
  assert.ok(opened.includes('Compare both endings for free'));
  assert.ok(opened.indexOf('at-look-1')<opened.indexOf('at-set-0'));
  assert.match(opened,/Repair · New help for crews/);
  assert.doesNotMatch(opened,/Favor the job|Return in Age II to learn/);
  assert.doesNotMatch(opened,/at-set-1/);
  const both=press('at-look-1');
  assert.match(both,/at-set-1/);
  assert.match(both,/You can’t change this ending/);
  assert.equal(s.atlas.log.ring.choice,undefined);
  const review=press('at-set-0');
  assert.match(review,/\+5 Survey search points total, shared with Willow surveyors/);
  assert.match(review,/Return in Age II to learn Repair/);
  assert.match(goal('ring'),/Survey · \+5 total shared with Willow surveyors/);
  assert.equal(points('survey'),before);
  s.car='freight';
  press('at-site-glass');
  press('at-look-0');
  const back=press('at-look-1');
  assert.match(back,/Both endings teach Repair/);
  assert.match(press('at-read-ring'),/Return for Repair/);
  press('at-site-glass');
  press('at-set-0');
  assert.equal(points('repair'),repair+5);
  assert.equal(s.atlas.log.ring.choice,0);
});

test('Atlas reviews show a shared total even after reload and a later source taking display priority',()=>{
  const {s,press}=outfitting();
  s.hauled=true;
  s.tunnel=true;
  for(const [id,index] of [['seam',1],['span',0]]){
    press('at-site-'+id);
    press('at-look-0');
    press('at-look-1');
    press('at-set-'+index);
  }
  assert.match(press('atlas'),/Story & evidence · Jobs already supported/);
  press('at-site-ring');
  press('at-look-0');
  const choice=press('at-look-1');
  assert.doesNotMatch(choice,/Favor the job|Both jobs have/);
  assert.match(choice,/Already supported by Iron cut/);
  assert.match(choice,/Already supported by Old viaduct/);
  press('at-set-0');
  reload(s);
  assert.match(press('at-site-seam'),/shared with High mooring/);
  assert.match(press('at-site-ring'),/shared with Iron cut/);
  assert.equal(atlasBonus(s,'survey'),'High mooring');
  assert.equal(atlasBonus(s,'survey','ring'),'Iron cut');
});

test('Quick equip a useful atlas tool without taking a clue, resolving the investigation or changing a saved trip',()=>{
  const {s,press}=outfitting();
  s.board.tool='line';
  s.board.run={hero:'tess',kit:{tool:'line'}};
  const before=structuredClone(s);
  const blocked=visit(s,'ring').ways.findIndex(w=>!w.via);
  const view=press('at-site-ring');
  assert.match(view,/at-tool-lamp/);
  assert.ok(view.includes(visit(s,'ring').ways[blocked].label));
  assert.match(view,/both clues for free/);
  press('at-tool-shield');
  assert.deepEqual(s,before);
  assert.match(press('at-tool-lamp'),/at-tool-stow/);
  before.board.tool='lamp';
  assert.deepEqual(s,before);
  assert.match(press('at-look-'+blocked),/at-trace-ring/);
  assert.doesNotMatch(press('at-tool-stow'),/at-trace-ring/);
  assert.equal(s.board.tool,null);
  assert.match(press('at-tool-lamp'),/at-trace-ring/);
  assert.doesNotMatch(press('at-trace-ring'),/at-tool-/);
  press('at-tool-stow');
  assert.equal(s.board.tool,'lamp');
});

test('Free atlas routes, missing tools and patrol patterns never require equipping',()=>{
  for(const source of ['shortcut','pattern','open','missing']){
    const {s,press}=outfitting();
    if(source==='shortcut')exploreCredit(s,'survey');
    if(source==='pattern')s.board.patterns=['lamp'];
    if(source==='missing')s.board.tools=[];
    const view=press('at-site-ring');
    if(source==='open'){
      const bank=visit(s,'ring').ways.findIndex(w=>w.via);
      assert.doesNotMatch(press('at-look-'+bank),/at-tool-|taskTools/);
    }else assert.doesNotMatch(view,/at-tool-|taskTools/);
    press('at-tool-lamp');
    assert.equal(s.board.tool,null);
    if(source==='pattern'||source==='missing')assert.doesNotMatch(press('at-crew'),/at-tool-|taskTools/);
  }
});

test('Industry return separates the original terrain tool from the new scout job and forecasts each search before sending',()=>{
  const {s,press}=outfitting();
  s.car='people';s.ending='keeper';
  s.atlas.log.chain={way:0,both:true,open:true,choice:0};
  // Keep the known route and open bank on the same side.
  assert.equal(valley(s.seed).paths.chain,0);
  const before=structuredClone(s);
  assert.match(press('at-site-ferry'),/at-tool-shield/);
  const group=press('at-crew');
  assert.match(group,/at-tool-line/);
  assert.doesNotMatch(group,/at-tool-shield/);
  assert.deepEqual(s,before);
  const changed=press('at-tool-line');
  assert.equal(s.board.tool,'line');
  for(const h of scouts(s,'timber')){
    assert.ok(group.includes('With Hauling line · '+h.odds+'%'));
    assert.ok(changed.includes('Send '+h.name+' · '+h.odds+'%'));
  }
  assert.equal(s.atlas.log.ferry,undefined);
  press('at-send-mara');
  assert.equal(s.atlas.log.ferry.odds,scouts(s,'timber').find(h=>h.id==='mara').odds);
});

test('Stow a blocking tool to claim a charter loan for scouting, without lending it for the manual approach',()=>{
  const {s,press}=outfitting();
  s.landing='quay';s.borough.accords.orchard='gear';
  s.board.tool='line';s.board.tools=['line'];
  assert.doesNotMatch(press('at-site-ring'),/at-tool-/);
  const delegates=press('at-crew');
  assert.match(delegates,/at-tool-stow/);
  assert.match(delegates,/Borrow Prism lamp/);
  assert.match(press('at-tool-stow'),/Borrowed Prism lamp/);
  assert.equal(s.board.tool,null);
  assert.equal(visit(s,'ring').ways.filter(w=>w.via).length,1);
  assert.equal(s.atlas.log.ring,undefined);
});
