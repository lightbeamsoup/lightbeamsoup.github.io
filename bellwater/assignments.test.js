import test from 'node:test';
import assert from 'node:assert/strict';
import {jobs,threats,paintCrossing} from './assignments.js';
import {fresh,move} from './campaign.js';
import {available,openEpisode,play} from './chapters.js';
import {roster,fieldKit,signBonus} from './guild.js';

const unlocking={jobMara:'loaves',jobOrin:'loaves',jobTess:'saw',jobPip:'cast'};
function unlock(id){
  const town=fresh(0,42);
  for(const order of ['patch','loaves','keeper','saw','work','quay','teach','cast']){
    assert.equal(available(town,id),false);
    assert.equal(openEpisode(town,id),null);
    assert.ok(move(town,order,0));
    if(order===unlocking[id])break;
  }
  assert.ok(available(town,id));
  return town;
}
function order(town,trip,id){
  const {module,state,ctx}=trip;
  const v=module.view(state,ctx);
  assert.ok([...v.actions,...v.spots].some(a=>a.id===id&&!a.disabled),trip.id+' · '+state.stage+' · '+id);
  assert.ok(play(town,trip,id));
}

test('The gallery previews all eight distinct banks in both watches and leaves a paused assignment alone',t=>{
  const old=globalThis.document;
  t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old});
  function surface(){
    const records=[];
    const gradient=(...args)=>({args,addColorStop(...mark){args.push(mark)}});
    const c=new Proxy({
      createLinearGradient:gradient,createRadialGradient:gradient,
      drawImage:plate=>records.push(plate.records),
      fillRect(...args){
        assert.ok(args.every(Number.isFinite));
        records.push([c.fillStyle,...args]);
      }
    },{get:(o,k)=>o[k]??(()=>{})});
    return {records,width:384,height:180,getContext:()=>c};
  }
  globalThis.document={createElement:surface};
  const town=unlock('jobMara'),trip=openEpisode(town,'jobMara');
  for(const cmd of ['night','patrol','guard'])order(town,trip,cmd);
  const saved=structuredClone(town),catalog=structuredClone(jobs);
  const pictures=new Set(),canvas=surface();
  for(const [id,job] of Object.entries(jobs))for(const i of job.maps.keys()){
    for(const night of [false,true]){
      canvas.records.length=0;
      paintCrossing(canvas,id,i,night);
      assert.ok(canvas.records.length>150);
      pictures.add(JSON.stringify(canvas.records));
    }
  }
  assert.equal(pictures.size,16);
  assert.deepEqual(jobs,catalog);
  assert.deepEqual(town,saved);
  assert.deepEqual(openEpisode(town,'jobMara').state,trip.state);
  // The live board telegraphs the same unblocked lanes used by the hint.
  order(town,trip,'guard');
  assert.match(trip.module.view(trip.state).body,/Slam now/);
  canvas.records.length=0;
  trip.module.paint(canvas,trip.state,trip.ctx);
  assert.ok(canvas.records.some(([color])=>color==='#e14a224f'));
});
// Reconstruct an order file started before rams were introduced. It must
// still reach the same camp and prize even after many saved turns.
function pausedV2(town,id){
  const {ctx}=openEpisode(town,id);
  ctx.wardenRules=2;
  return openEpisode(town,id);
}
// Legal no-damage routes to clear the patrol. From that point the route
// hint should take us to the remaining stars and the flag on each bank.
const patrols={
  jobMara:{
    start:['guard',7,14,21,22,'cast',23,24,25,26,19,20,13,6,13,20,'cast'],
    armor:['cast','guard','guard',14,7,0,1,2,'cast',9,16,17,24,25,18,'cast'],
    ambush:['cast',14,7,14,15,'cast']
  },
  jobOrin:{
    start:['guard',14,'cast',7,0,1,2,'cast'],
    armor:['guard','cast',14,7,0,1,2,'cast',9,10,11,18,19,20,13,'cast'],
    ambush:[14,'cast',7,0,1,2,'cast']
  },
  jobTess:{
    start:['cast',7,14,21,14,7,8,9,'cast',16,17,18,11,4,'cast'],
    armor:['cast','guard',14,7,0,7,14,'cast'],ambush:['cast']
  },
  jobPip:{
    start:[7,'cast',14,21,14,15,'cast'],
    armor:['cast',14,7,8,9,'cast'],ambush:['cast']
  }
};
const cmd=step=>typeof step==='number'?'go'+step:step;
function cross(town,trip){
  const s=trip.state;
  const health=s.health;
  const path=patrols[trip.id][s.camp||'start'];
  for(let n=0;n<100&&s.stage==='travel';n++){
    const turn=s.turn;
    let action=cmd(path[n]);
    if(s.enemies.length){
      if(s.cd)assert.equal(play(town,trip,'cast'),false);
    }else{
      order(town,trip,'hint');
      assert.equal(s.turn,turn);
      assert.ok(Number.isInteger(s.suggest));
      action='go'+s.suggest;
    }
    const count=s.enemies.length,collected=s.collected;
    order(town,trip,action);
    if(action==='cast')assert.equal(s.enemies.length,count-1);
    if(s.collected!==collected){
      assert.equal(s.collected,collected+1);
      assert.equal(s.text,jobs[trip.id].lines[collected]);
    }
    assert.equal(s.health,health,'A planned route must preserve all starting hearts');
  }
  assert.equal(s.stage,s.round?'return':'camp');
  assert.equal(s.grid[s.at],'E');
  assert.deepEqual(s.goals,[]);
  assert.deepEqual(s.enemies,[]);
}
function embark(town,id,camp){
  const trip=pausedV2(town,id);
  assert.equal(play(town,trip,'finish'),false);
  order(town,trip,'accept');
  assert.equal(play(town,trip,'hint'),false);
  cross(town,trip);
  assert.equal(play(town,trip,'finish'),false);
  order(town,trip,camp);
  const s=trip.state;
  assert.equal(s.round,1);
  assert.equal(s.health,camp==='armor'?8:5);
  assert.equal(s.enemies.length,s.grid.split('W').length-1-(camp==='ambush'?1:0));
  return trip;
}

for(const [id,job] of Object.entries(jobs))for(const camp of ['armor','ambush']){
  test(job.job+' · '+camp+' can be resumed, finished and replayed for one reward',()=>{
    const town=unlock(id);
    const xp=()=>roster(town)[job.hero].xp;
    const before=xp();
    for(const replay of [false,true]){
      const trip=embark(town,id,camp);
      assert.equal(xp(),before+(replay?3:0));
      const restored=openEpisode(JSON.parse(JSON.stringify(town)),id);
      assert.deepEqual(restored.state,trip.state);
      const active=openEpisode(town,id);
      cross(town,active);
      assert.equal(xp(),before+(replay?3:0));
      order(town,active,'finish');
      assert.equal(town.age.active,null);
      assert.equal(town.age.files[id],undefined);
      assert.equal(town.age.notice,replay?'replay':id);
      assert.equal(town.age.results[id].hero,job.hero);
      assert.equal(town.age.results[id].job,job.job);
      assert.equal(xp(),before+3);
      if(id==='jobPip')for(const scout of ['mara','orin','pip'])assert.equal(signBonus(town,scout),6);
      else assert.equal(fieldKit(town)[{jobMara:'charm',jobOrin:'anchor',jobTess:'lining'}[id]],true);
    }
  });
}

for(const camp of ['armor','ambush']){
  test('Losing at Blackwater Cut keeps the first crossing and restores '+camp,()=>{
    const town=unlock('jobOrin');
    const trip=embark(town,'jobOrin',camp);
    const s=trip.state,initial=structuredClone(s);
    // Stay in melee range instead of using Broadside.
    for(let i=0;i<24&&s.stage==='travel';i++){
      const targets=trip.module.view(s).spots;
      const danger=t=>threats({...s,at:Number(t.id.slice(2))}).length;
      order(town,trip,targets.sort((a,b)=>danger(b)-danger(a))[0].id);
    }
    assert.equal(s.stage,'lost');
    assert.equal(play(town,trip,'finish'),false);
    assert.equal(town.age.results.jobOrin,undefined);
    order(town,trip,'retry');
    for(const key of ['round','camp','collected','health','enemies','turn','goals','cd','at','heal']){
      assert.deepEqual(s[key],initial[key],key);
    }
    cross(town,trip);
    order(town,trip,'finish');
    assert.ok(fieldKit(town).anchor);
  });
}

test('The opening skill preview matches each hero, including empty range',()=>{
  for(const [id,n] of [['jobMara',0],['jobOrin',0],['jobTess',1],['jobPip',2]]){
    const town=unlock(id),trip=openEpisode(town,id);
    order(town,trip,'accept');
    const first=trip.module.view(trip.state).actions[0],before=trip.state.enemies.length;
    assert.equal(first.disabled,n===0);
    if(!n){
      assert.match(first.label,/Out of range/);
      assert.equal(play(town,trip,'cast'),false);
      assert.equal(trip.state.turn,0);
    }else{
      assert.match(first.label,n===1?/Clear 1$/:/Clear 1 · Stun 1/);
      order(town,trip,'cast');
      assert.equal(trip.state.enemies.length,before-1);
      assert.equal(trip.state.pinned.length,n-1);
    }
  }
});

test('Arc knocks down one attacker and holds the other through the next turn',()=>{
  const town=unlock('jobMara'),trip=openEpisode(town,'jobMara'),s=trip.state;
  for(const step of ['accept',1,2])order(town,trip,cmd(step));
  assert.match(trip.module.view(s).spots.find(a=>a.id==='go9').label,/Incoming damage 1/);
  order(town,trip,'go9');
  assert.equal(s.health,4);
  assert.deepEqual(threats(s),[10]); // The ram is cooling.
  order(town,trip,'cast');
  assert.deepEqual(s.enemies,[16]);
  assert.deepEqual(threats(s),[]);
  assert.equal(s.health,4);
  order(town,trip,'guard');
  assert.deepEqual(threats(s),[16]);
  assert.equal(s.health,4);
});

test('Pip can cross under a pinned patrol, but waiting at the dock cannot recharge Decoy',()=>{
  const town=unlock('jobPip'),trip=openEpisode(town,'jobPip');
  order(town,trip,'accept');
  order(town,trip,'cast');
  assert.deepEqual(trip.state.pinned,[22]);
  const active=openEpisode(JSON.parse(JSON.stringify(town)),'jobPip');
  assert.deepEqual(active.state,trip.state);
  const s=trip.state;
  assert.deepEqual(s.enemies,[22]);
  for(let n=0;n<12;n++)order(town,trip,'guard');
  assert.deepEqual(s.pinned,[]);
  assert.equal(s.cd,4);
  assert.equal(s.health,1); // Two slams passed through cover.
  assert.deepEqual(s.enemies,[7]);
  order(town,trip,'go1');
  assert.equal(s.cd,3);
});

test('A boxed-in boat can recharge in cover and break out',()=>{
  const town=unlock('jobTess'),trip=openEpisode(town,'jobTess');
  for(const step of ['accept','guard',7,8,9,'cast','guard','guard'])order(town,trip,cmd(step));
  assert.equal(trip.module.view(trip.state).spots.length,0);
  assert.equal(trip.state.cd,5);
  assert.match(trip.module.view(trip.state).actions[1].detail,/Boxed in/);
  order(town,trip,'guard');
  assert.equal(trip.state.cd,0);
  order(town,trip,'cast');
  assert.ok(trip.module.view(trip.state).spots.length);
});

test('A legacy order log keeps the old Decoy and path hint until the assignment ends',()=>{
  const town=unlock('jobPip');
  const {ctx}=openEpisode(town,'jobPip');
  delete ctx.wardenRules;
  town.age.files.jobPip.orders=['accept','cast','hint'];
  const trip=openEpisode(town,'jobPip');
  assert.deepEqual(trip.state.enemies,[]);
  assert.ok(Number.isInteger(trip.state.suggest));
  order(town,trip,'go'+trip.state.suggest);
  assert.deepEqual(openEpisode(town,'jobPip').state,trip.state);
});

test('Escaping past the wardens is a viable alternative to clearing them',()=>{
  const town=unlock('jobOrin'),trip=embark(town,'jobOrin','ambush');
  for(const i of [14,7,0,1,2,9,10,11,18,19,20,13,6])order(town,trip,'go'+i);
  assert.equal(trip.state.stage,'return');
  assert.equal(trip.state.enemies.length,2);
  assert.equal(trip.state.health,4);
});

// Fixed, legal pilot routes prove the bell never requires sacrificing hearts,
// even if we skip the extra hull or choose to go around the last warden.
const watches={
  jobMara:{
    start:'7 cast 14 21 22 15 cast 16 9 10 11 4 5 6 13 20 27',
    ambush:'cast guard guard 14 7 0 1 2 cast 9 16 17 24 25 18 cast 11 4 5 6 5 4 11 10 9 2 1 0',
    armor:'cast guard 14 7 0 guard 7 14 15 cast 16 17 24 25 18 11 4 5 6 5 cast 4 11 10 9 2 1 0'
  },
  jobOrin:{
    start:'guard cast guard 14 7 0 1 cast 2 9 10 17 18 19 26 27 20 13',
    ambush:'14 7 0 1 2 cast 9 16 23 24 25 26 27 20 13 6',
    armor:'cast guard guard guard guard guard 14 guard 7 0 1 2 9 10 11 18 19 20 13 6'
  },
  jobTess:{
    start:'cast guard 7 guard 0 7 14 21 22 cast 23 24 25 18 11 4 5 6 13 20',
    ambush:'14 7 0 1 2 9 16 17 18 25 26 27 20 13 6',
    armor:'14 7 cast 0 7 14 15 16 17 18 25 26 27 20 13 6'
  },
  jobPip:{
    start:'7 cast 14 21 22 15 cast 16 17 18 25 26 27 20 13 6 13 20',
    ambush:'cast 14 7 8 9 16 17 18 25 26 27 26 19 12 13 6 5 4 3 2 9 8 7 0',
    armor:'14 cast 7 8 9 16 17 18 25 26 27 26 19 12 5 6 5 4 3 2 9 8 7 0'
  }
};
for(const [id,paths] of Object.entries(watches))for(const camp of ['armor','ambush']){
  test('Saved night watch · '+id+' · '+camp+' can complete without damage or extra rewards',()=>{
    const town=unlock(id),trip=pausedV2(town,id),s=trip.state;
    const xp=()=>roster(town)[jobs[id].hero].xp;
    const before=xp();
    for(const cmd of ['night','back','night','patrol'])order(town,trip,cmd);
    for(const [i,path] of [paths.start,paths[camp]].entries()){
      if(i)order(town,trip,camp);
      assert.equal(s.enemies.length,new Set(s.enemies).size);
      assert.ok(s.enemies.every(i=>'.W'.includes(s.grid[i])));
      const hp=s.health;
      for(const token of path.split(' ')){
        order(town,trip,Number.isInteger(+token)?'go'+token:token);
        assert.equal(s.health,hp);
      }
      assert.equal(s.stage,i?'return':'camp');
      assert.deepEqual(openEpisode(structuredClone(town),id).state,s);
    }
    order(town,trip,'finish');
    assert.equal(town.age.results[id].night,true);
    assert.equal(town.age.results[id].watchStar,undefined);
    assert.equal(xp(),before+3);
  });
}
test('The bell telegraphs double damage, cover blocks it and a rescue can return to daylight',()=>{
  const town=unlock('jobTess'),{state:s,module:e}=openEpisode(town,'jobTess');
  for(const cmd of ['night','patrol'])e.act(s,cmd);
  const initial=s.enemies.length;
  s.turn=2;s.health=2;
  assert.match(e.view(s).spots.find(t=>t.id==='go1').label,/Incoming damage 2/);
  const safe=structuredClone(s);
  e.act(safe,'guard');assert.equal(safe.health,2);
  e.act(s,'go1');assert.equal(s.stage,'lost');
  e.act(s,'daybreak');
  assert.equal(s.night,false);assert.equal(s.health,5);
  assert.equal(s.enemies.length,initial-1);
});

// Fresh routes, with no standard-kit action. Every watch, pilot and camp
// still has a safe solution even without changing equipment.
const ramRoutes={
  jobMaraDay:{
    start:'7 14 guard 21 22 15 cast 16 17 10 11 4 5 6 13 20 27',
    ambush:'cast 22 15 16 9 16 17 24 cast 25 26 27 20 cast 13 6 5 4 11 10 9 2 1 0',
    armor:'guard 14 7 0 1 cast 2 9 16 9 cast 10 11 18 25 26 19 20 13 6 cast 5 4 11 10 9 2 1 0'
  },
  jobMaraNight:{
    start:'7 cast 14 21 22 15 cast 16 17 10 11 4 5 6 13 20 27',
    ambush:'guard 14 7 0 1 cast 2 9 16 9 cast 10 11 18 25 26 19 20 13 6 cast 5 4 11 10 9 2 1 0',
    armor:'cast 22 21 14 7 cast 0 7 guard 14 15 cast 16 17 18 25 26 19 cast 20 13 6 5 4 11 10 9 2 1 0'
  },
  jobOrinDay:{
    start:'14 cast 7 0 7 14 15 22 23 24 17 18 19 20 27 20 13',
    ambush:'14 7 0 1 2 cast 9 10 11 18 19 20 13 6',
    armor:'guard cast 14 7 0 1 2 cast 9 10 11 18 19 20 13 6'
  },
  jobOrinNight:{
    start:'14 cast 7 0 7 14 15 cast 22 23 24 17 18 19 20 27 20 13',
    ambush:'14 cast 15 16 guard 9 2 cast 9 16 23 24 25 26 27 20 13 6',
    armor:'cast 14 7 0 guard 7 cast guard guard 0 1 2 9 10 guard cast 11 18 19 20 13 6'
  },
  jobTessDay:{
    start:'cast 7 14 21 14 7 8 9 cast 16 17 18 11 12 13 6 13 20',
    ambush:'14 7 0 1 2 3 4 11 18 25 26 27 20 13 6',
    armor:'14 7 0 cast 1 2 3 4 11 18 25 26 27 20 13 6'
  },
  jobTessNight:{
    start:'guard 7 cast 14 7 14 guard 21 22 cast 23 24 25 26 27 20 13 6 13 20',
    ambush:'14 7 0 1 2 9 16 17 18 25 26 27 20 13 6',
    armor:'14 7 guard cast 0 7 14 15 16 17 18 25 26 27 20 13 6'
  },
  jobPipDay:{
    start:'7 guard guard cast 14 21 22 23 16 17 18 25 26 27 20 13 6 13 20',
    ambush:'14 21 22 23 16 17 18 19 26 27 26 19 12 13 6 5 4 3 2 9 8 7 0',
    armor:'14 21 22 cast 23 16 17 18 19 26 27 26 19 12 13 6 5 4 3 2 9 8 7 0'
  },
  jobPipNight:{
    start:'7 guard guard cast 0 7 14 21 22 cast 23 16 17 18 25 26 27 20 13 6 13 20',
    ambush:'14 21 22 23 16 17 cast 18 19 26 27 26 19 12 13 6 5 4 3 2 9 8 7 0',
    armor:'cast 14 guard 21 22 23 cast 16 17 18 19 26 27 26 19 12 13 6 5 4 3 2 9 8 7 0'
  }
};
for(const [id,job] of Object.entries(jobs))for(const camp of ['armor','ambush']){
  test('Ram · '+job.job+' · '+camp+' · both watches preserve health and the first reward',()=>{
    const town=unlock(id);
    const xp=()=>roster(town)[job.hero].xp;
    const before=xp();
    for(const watch of ['Day','Night']){
      const trip=openEpisode(town,id),s=trip.state;
      assert.equal(trip.ctx.wardenRules,3);
      for(const cmd of watch==='Night'?['night','patrol']:['accept'])order(town,trip,cmd);
      const route=ramRoutes[id+watch];
      for(const bank of ['start',camp]){
        if(bank===camp)order(town,trip,camp);
        const hp=s.health;
        assert.ok(s.enemies.includes(s.ram));
        for(const token of route[bank].split(' ')){
          order(town,trip,Number.isInteger(+token)?'go'+token:token);
          assert.equal(s.health,hp);
        }
        assert.equal(s.stage,bank===camp?'return':'camp');
        assert.deepEqual(openEpisode(structuredClone(town),id).state,s);
      }
      order(town,trip,'finish');
      assert.equal(xp(),before+3);
      assert.equal(town.age.results[id].watchStar,watch==='Night'?true:undefined);
      assert.equal(town.age.results[id].night,undefined,'Practice keeps first result');
    }
  });
}
function slamTurn(standard){
  const town=unlock('jobMara');
  town.age.gear.standard=standard;
  const trip=openEpisode(town,'jobMara');
  for(const step of ['accept',7,14,'guard'])order(town,trip,cmd(step));
  assert.equal(play(town,trip,'kit'),false);
  for(const step of [21,22,'guard'])order(town,trip,cmd(step));
  return {town,trip,s:trip.state,e:trip.module};
}
test('A slam can be dodged, interrupted or suffered through cover. Cooling opens the shell',()=>{
  const {town,trip,s,e}=slamTurn('field');
  assert.match(e.view(s).body,/Slam now/);
  assert.match(e.view(s).actions[1].detail,/−2/);
  const dodge=structuredClone(s);
  e.act(dodge,'go15');
  assert.equal(dodge.health,5);
  const hit=structuredClone(s);
  e.act(hit,'guard');
  assert.equal(hit.health,3);
  assert.match(e.view(hit).body,/cooling/);
  e.act(hit,'cast');
  assert.equal(hit.ram,null);
  assert.match(e.view(s).actions[0].label,/Break armor/);
  order(town,trip,'cast');
  assert.equal(s.health,5);
  assert.equal(s.shell,false);
  assert.ok(s.pinned.includes(s.ram));
  assert.deepEqual(openEpisode(structuredClone(town),'jobMara').state,s);
});
test('The bell doubles slams. A boxed-in boat can always block and recharge',()=>{
  const {s,e}=slamTurn('field');
  s.night=true;s.turn=2;s.health=4;
  assert.match(e.view(s).actions[1].detail,/−4 ♥ · Rescue/);
  const trapped=structuredClone(s);
  trapped.cd=3;trapped.enemies=[21,23,15];
  assert.equal(e.view(trapped).spots.length,0);
  e.act(trapped,'guard');
  assert.equal(trapped.cd,0);
  assert.equal(trapped.health,4);
  e.act(s,'guard');
  assert.equal(s.stage,'lost');
  e.act(s,'daybreak');
  assert.equal(s.night,false);
  assert.equal(s.health,5);
  assert.equal(s.shell,true);
  assert.equal(s.kitReady,false);
});
for(const standard of ['field','rigging','ward']){
  test('A single '+standard+' tactic per bank uses the departure kit with an exact damage preview',()=>{
    const {town,trip,s,e}=slamTurn(standard);
    town.age.gear.standard=standard==='ward'?'field':'ward';
    const action=e.view(s).actions.find(a=>a.id==='kit');
    assert.match(action.label,standard==='rigging'?/−2/:/Safe/);
    order(town,trip,'kit');
    assert.equal(s.health,standard==='rigging'?3:5);
    assert.equal(s.shell,standard!=='rigging');
    assert.equal(s.pinned.includes(s.ram),standard==='field');
    assert.equal(play(town,trip,'kit'),false);
    assert.deepEqual(openEpisode(structuredClone(town),'jobMara').state,s);
  });
}
test('Brace restores lost hearts and Rewire readies the next skill without extending a prior stun',()=>{
  const coat=slamTurn('ward');
  order(coat.town,coat.trip,'guard');
  assert.equal(coat.s.health,3);
  order(coat.town,coat.trip,'kit');
  assert.equal(coat.s.health,5);
  const tools=slamTurn('rigging');
  order(tools.town,tools.trip,'cast');
  assert.ok(tools.s.pinned.length);
  assert.equal(tools.s.cd,4);
  order(tools.town,tools.trip,'kit');
  assert.equal(tools.s.cd,0);
  assert.deepEqual(tools.s.pinned,[]);
});
