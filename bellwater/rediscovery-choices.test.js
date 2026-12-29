import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,odds,scouts} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {decisionPreview} from './industry-choices.js';
import {fieldKit,stats} from './guild.js';
import {delivery} from './industry.js';

function landing(dock='mill'){
  const s=fresh(0,25);
  for(const cmd of ['oak','loaves','keeper','saw','work',dock])assert.ok(move(s,cmd,s.at));
  return s;
}

test('New trips inherit the landing bonus. Resuming preserves the original inputs.',()=>{
  for(const [dock,hull,cargo,wood,metal] of [['mill',4,1,3,1],['quay',3,2,2,2]]){
    const s=landing(dock);
    const {river}=openEpisode(s,'reedbank').state;
    assert.deepEqual([river.max,river.capacity],[hull,cargo]);
    s.age.results.reedbank={charter:'school'};
    const forge=openEpisode(s,'forge').state;
    assert.deepEqual([forge.wood,forge.metal],[wood,metal]);
    delete s.age.files.reedbank.ctx.town.landing;
    delete s.age.files.forge.ctx.town.landing;
    const resumed=openEpisode(s,'reedbank').state.river;
    assert.deepEqual([resumed.max,resumed.capacity],[3,1]);
    const old=openEpisode(s,'forge').state;
    assert.deepEqual([old.wood,old.metal],[2,1]);
  }
});

test('The two casting previews reflect equipment, masterwork and the actual search cap without spending the choice',()=>{
  const s=landing();
  s.age.results={reedbank:{charter:'school'},jobPip:{},yard:{}};
  s.age.gear.slots={pip:'seal',tess:'gauge'};
  s.age.skills.tess='start';
  const file=openEpisode(s,'forge');
  for(const trade of ['caster','smith']){
    file.state.phase='mentor';
    assert.equal(decisionPreview(s,file,trade).choice,trade);
  }
  file.state.phase='choose';
  for(const masterwork of [true,false]){
    file.state.commissions=masterwork?['boat','compass']:[];
    const snapshot=structuredClone(s);
    const lens=decisionPreview(s,file,'lens'),brace=decisionPreview(s,file,'brace');
    assert.deepEqual(lens.rows,brace.rows);
    assert.deepEqual(s,snapshot);
    const t=structuredClone(s);
    t.age.results.forge={tool:'lens',masterwork};
    for(const p of scouts)assert.ok(lens.rows[0][2].includes(p.name+' '+odds(p,s)+'% → '+odds(p,t)+'%'));
    assert.match(lens.rows[0][2],/Pip 94% → 100%/);
    t.age.results.forge.tool='brace';
    assert.ok(brace.rows[1][2].includes(stats(fieldKit(s)).work/10+'s → '+stats(fieldKit(t)).work/10+'s'));
    assert.equal(decisionPreview(t,file,'lens'),null);
  }
});

test('First train previews predict the return load and stop appearing on replay',()=>{
  for(const [car,stock] of [['people','flour'],['freight','ore']]){
    const s=landing();
    s.third=true;
    const file=openEpisode(s,'departure');
    const snapshot=structuredClone(s);
    const view=decisionPreview(s,file,car);
    assert.deepEqual(snapshot,s);
    assert.ok(view.rows.find(([key])=>key===car)[2].includes('+1 '+stock));
    assert.ok(play(s,file,view.command));
    assert.equal(file.state.car,car);
    assert.equal(decisionPreview(s,file,car),null);
    s.car=car;
    s.age.results.departure={car};
    assert.equal(decisionPreview(s,openEpisode(s,'departure'),car),null);
    assert.ok(delivery(s,'seam').includes('+1 '+stock));
  }
});
