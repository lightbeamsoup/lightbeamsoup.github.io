import test from 'node:test';
import assert from 'node:assert/strict';
import {jobs,threats} from './assignments.js';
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
// Use only exposed controls. Hold ground until a warden comes into range,
// then use each hero's own skill. After the patrol falls, follow the hint.
function cross(town,trip){
  const s=trip.state;
  const health=s.health;
  let casts=0;
  for(let n=0;n<100&&s.stage==='travel';n++){
    const turn=s.turn;
    if(s.enemies.length){
      const attack=threats(s).length&&!s.cd;
      const count=s.enemies.length;
      if(s.cd)assert.equal(play(town,trip,'cast'),false);
      order(town,trip,attack?'cast':'guard');
      if(attack){
        casts++;
        assert.ok(s.enemies.length<count);
      }
    }else{
      order(town,trip,'hint');
      assert.equal(s.turn,turn);
      assert.ok(Number.isInteger(s.suggest));
      const star=s.goals.includes(s.suggest),count=s.collected;
      order(town,trip,'go'+s.suggest);
      if(star){
        assert.equal(s.collected,count+1);
        assert.ok(s.text);
        assert.equal(s.text,jobs[trip.id].lines[count]);
      }
    }
    assert.equal(s.health,health,'Guarded crossings and rest stops must preserve all starting hearts');
  }
  assert.ok(casts>0);
  assert.equal(s.stage,s.round?'return':'camp');
  assert.equal(s.grid[s.at],'E');
  assert.deepEqual(s.goals,[]);
}
function embark(town,id,camp){
  const trip=openEpisode(town,id);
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
