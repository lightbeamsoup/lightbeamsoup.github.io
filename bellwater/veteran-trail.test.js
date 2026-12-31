import test from 'node:test';
import assert from 'node:assert/strict';
import {veteranMoves,trailBrief,trailGear} from './trail-orders.js';
import {createRun,act,actions,validRun,trailInsights,summary} from './wisp.js';
import {trailPreview} from './captain-ui.js';
import {companyPages} from './company-ui.js';
import {fresh} from './campaign.js';
import {readBoard,plan} from './board.js';
import {hire,onField} from './company.js';
import {appoint,signSchool,trailTeacher} from './mastery.js';
import {commissions} from './industry.js';

const copy=s=>JSON.parse(JSON.stringify(s));
const apply=(s,id)=>assert.ok(act(s,id),s.phase+' · '+id);
function land(s,at){
  const bank=actions(s).find(a=>s.nodes[a.node]?.type===at);
  assert.ok(bank,at);
  apply(s,bank.id);
  return bank;
}
function campToCache(s){
  land(s,'camp');apply(s,'rest');
  land(s,'duty');
  if(s.kit.duty===3)apply(s,'duty-iron');
  else{
    apply(s,'duty-low');
    apply(s,actions(s).find(a=>!a.disabled).id);
  }
}
function trail(id,kind,duty,extra={},seed=10){
  const sources=Object.fromEntries(trailGear(kind).map(key=>[key,'hero']));
  return createRun(seed,kind,{age:2,combat:duty,duty,trailOrder:{v:1,sources},veteran:id,...extra});
}
const lessons=s=>actions(s).filter(a=>a.id.startsWith('trail-'));

test('The departure preview names the lesson and its shared cost even when the matching founder is the only option',()=>{
  const ui={esc:String,small:text=>'<p>'+text+'</p>',btn:()=>''};
  const kit={age:2,combat:3,duty:3,veteran:'orin'};
  const alone=trailPreview('timber',kit,ui);
  assert.match(alone,/1 field option · Ferry knot · Orin’s lesson<\/summary>/);
  assert.match(alone,/Lessons and gear share one use/);
  assert.match(alone,/Orin’s lesson · Pay 2 stamina/);
  assert.equal(trailPreview('survey',kit,ui),'');
  const both=trailPreview('timber',{...kit,trailOrder:{v:1,sources:{anchor:'hero'}}},ui,{founder:'orin',teacher:'rue'});
  assert.match(both,/2 field options · Ferry knot · Rue covers for Orin<\/summary>/);
  assert.match(both,/Anchor the ironwood/);
});

test('Age III crews link their own Master and name an available reserve graduate when the founder is away',()=>{
  const now=Date.UTC(2026,5,12),s=fresh(now,19);
  Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',second:true,tunnel:true,
    leader:'self',power:true,car:'freight',board:readBoard()});
  Object.assign(s.age.results,{order:{},reedbank:{charter:'school'},forge:{masterwork:true},
    survey:{hamlet:true},jobMara:{hero:'mara'}});
  assert.ok(hire(s,'rue'));
  s.company.teams.crewRiver=['tess','pip'];
  const text=(...args)=>args.join(' ');
  const ui={btn:text,cols:text,heading:text,tag:text,para:text,small:text,done:text,esc:String};
  const hall=companyPages(ui),crew=id=>hall.views[hall.select(s,'co-crew-'+id)](s);
  assert.doesNotMatch(crew('crewRiver'),/school-team-/);
  for(const id of Object.keys(commissions))s.age.results[id]={};
  onField(s,'mara','survey');
  onField(s,'rue','survey');
  assert.ok(signSchool(s,'mara','storm'));
  assert.ok(appoint(s,'crewRiver','mara'));
  s.board.away={hero:'mara',kind:'rescue'};
  const card=crew('crewRiver');
  assert.equal(card.match(/school-team-/g).length,1);
  assert.match(card,/school-team-crewRiver Squad Master · Mara.*Rue can cover absences/);
  assert.match(crew('crewRail'),/school-team-crewRail Choose a squad Master/);
  const {kit}=plan(s,'survey','crewRiver',false,now);
  const teacher=trailTeacher(s,'crewRiver','survey');
  assert.match(trailPreview('survey',kit,ui,teacher),/Storm shelter · Rue covers for Mara/);
});

test('Each founder has a real choice against equipment at the same stop in both ages. Either commits the one order',()=>{
  for(const [id,move] of Object.entries(veteranMoves))for(const kind of move.jobs)for(const age of [2,3]){
    const s=trail(id,kind,age);
    const brief=trailBrief(kind,s.kit).find(a=>a.id===id);
    assert.equal(brief.label,move.label);
    if(id==='pip')campToCache(s);
    const sign=land(s,move.at);
    const options=lessons(s);
    assert.equal(options.length,2,id+' '+kind+' '+age);
    assert.ok(summary(s).body.includes('✦'));
    for(const order of options){
      assert.ok(sign.detail.includes(order.label));
      const branch=copy(s);
      apply(branch,order.id);
      assert.ok(validRun(copy(branch)));
      while(!branch.done){
        assert.equal(lessons(branch).length,0);
        for(const a of options)assert.equal(act(branch,a.id),false);
        apply(branch,actions(branch).find(a=>!a.disabled).id);
        assert.ok(branch.orders.length<=21&&branch.load<=3&&branch.stamina>=0&&branch.stamina<=4);
      }
      assert.ok(validRun(copy(branch)));
      const receipt=trailInsights(branch)[0];
      assert.ok(receipt.includes(order.label)&&receipt.includes(order.source));
      assert.ok(branch.yield<=3);
    }
  }
});
test('Storm shelter, Ferry knot and Spring winch account for full stamina, shield and key without stacking them',()=>{
  for(const [id,kind,kit,load,stamina,shield,clue] of [
    ['mara','survey',{},0,3,true,false],
    ['mara','rescue',{bonus:true,lunch:true},1,4,true,false],
    ['mara','rescue',{tool:'shield'},1,2,false,true],
    ['mara','rescue',{lunch:true,bonus:true,tool:'cell'},1,4,false,true],
    ['mara','rescue',{lunch:true,bonus:true,tool:'cell',specialty:'dispatch'},1,4,true,true],
    ['orin','timber',{},2,0,true,false],
    ['orin','rescue',{tool:'shield'},2,3,false,false],
    ['orin','timber',{tool:'cell',specialty:'dispatch'},2,3,false,true],
    ['tess','ore',{},1,1,false,true],
    ['tess','repair',{tool:'lamp'},1,3,false,false],
    ['tess','ore',{specialty:'dispatch',bonus:true,lunch:true},1,4,false,true]
  ]){
    const s=trail(id,kind,3,{...kit,trailOrder:undefined});
    land(s,veteranMoves[id].at);
    apply(s,'trail-'+id);
    assert.deepEqual([s.load,s.stamina,s.shield,s.clue,s.find],[load,stamina,shield,clue,false]);
    assert.ok(validRun(s));
  }
});
test('Dry rubbing uses the original roll and grants a single piece of cargo only on a miss',()=>{
  const outcomes=new Set();
  for(let seed=0;seed<40;seed++){
    const s=trail('pip','survey',3,{optics:true},seed);
    campToCache(s);
    land(s,'relic');
    const ordinary=copy(s);
    apply(ordinary,'try');
    const button=lessons(s).find(a=>a.id==='trail-pip');
    assert.ok(button.detail.includes(ordinary.find?'Certain':'Will miss'));
    apply(s,button.id);
    assert.equal(s.find,ordinary.find);
    assert.equal(s.load,ordinary.load+Number(!s.find));
    assert.equal(s.stamina,ordinary.stamina);
    assert.ok(validRun(s));
    const receipt=trailInsights(s)[0];
    assert.ok(receipt.includes(s.find?'Copied':'Missed'));
    assert.equal(receipt.includes('+1 mark'),!s.find);
    outcomes.add(s.find);
  }
  assert.equal(outcomes.size,2);
});
test('Earlier departures, forged IDs and mismatched jobs grant no lesson, and a used lesson needs its original snapshot',()=>{
  for(const veteran of [null,undefined,[],true,'mara','__proto__','toString','unknown']){
    const run=trail(veteran,'ore',2,{trailOrder:undefined});
    assert.equal(run.kit.veteran,undefined);
    assert.deepEqual(trailBrief('ore',run.kit),[]);
    land(run,'camp');
    assert.equal(lessons(run).length,0);
    assert.equal(act(run,'trail-mara'),false);
  }
  assert.equal(createRun(42,'survey',{age:1,veteran:'mara'}).kit.veteran,undefined);
  const s=trail('mara','survey',3);
  land(s,'camp');apply(s,'trail-mara');
  assert.ok(validRun(s));
  delete s.kit.veteran;
  assert.equal(validRun(s),false);
});

test('Across matched trips, preferring a lesson to standard gear keeps supplies and discoveries near baseline',()=>{
  const tools=[null,'lamp','line','shield','grip','sail','probe','cell'];
  const skills=['arc','guard','insulate','mend','start','dispatch','track','hook'];
  const sets=[0,1].map(()=>({cargo:0,clues:0,perfect:0,used:new Set()}));
  let pairs=0;
  for(const [id,move] of Object.entries(veteranMoves))for(const kind of move.jobs)for(const age of [2,3])for(let seed=0;seed<64;seed++){
    pairs++;
    const kit={standard:['field','rigging','ward'][seed%3],tool:tools[seed%8],specialty:skills[seed>>3],
      weather:['mist','sun','snow','rain'][seed%4],bonus:seed%3===2,lunch:seed%5===1,passage:seed%3===0,trailAid:'relays'};
    for(const [enabled,total] of sets.entries()){
      const s=trail(enabled?id:undefined,kind,age,kit,seed);
      let pick=seed;
      while(!s.done){
        pick=(Math.imul(pick,1664525)+1013904223)>>>0;
        const moves=actions(s).filter(a=>!a.disabled);
        // Alternate taking the first gear offer and sometimes holding it
        // for later, so the sample also exercises Pip's third-bend cache.
        const gear=seed%2===0&&moves.find(a=>a.id.startsWith('trail-'));
        const step=moves.find(a=>a.id==='trail-'+id)||gear||moves[(pick>>>8)%moves.length];
        apply(s,step.id);
        assert.ok(s.load>=0&&s.load<=3&&s.stamina>=0&&s.stamina<=4&&s.orders.length<=21);
      }
      assert.ok(s.orders.filter(a=>a.startsWith('trail-')).length<=1);
      if(s.orders.includes('trail-'+id))total.used.add(id+kind+age);
      total.cargo+=s.yield;
      total.clues+=Number(s.find);
      total.perfect+=Number(s.find&&s.load===3);
    }
  }
  const [baseline,veteran]=sets;
  assert.equal(baseline.used.size,0);
  assert.equal(veteran.used.size,16);
  for(const metric of ['cargo','clues','perfect'])assert.ok(Math.abs(veteran[metric]-baseline[metric])/pairs<0.05,metric);
});
