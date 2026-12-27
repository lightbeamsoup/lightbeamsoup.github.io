import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard} from './board.js';
import {blueprint,equip,outfit,receive,relics,standards} from './equipment.js';
import {assignmentEffects,crewExample,gearGuide,signatureDetails,supportUse} from './gear-guide.js';
import {preview,benefits,route} from './industry.js';
import {lessonsById} from './keepsakes.js';
import {openEpisode} from './chapters.js';
import {upgrades} from './upgrades.js';

function town(){
  const s=fresh(Date.UTC(2026,1,10),11);
  Object.assign(s,{wheel:'oak',orin:true,machine:'saw',ending:'keeper',landing:'mill'});
  prepareBoard(s,s.at);
  return s;
}
function give(s,job){
  s.age.results[job]={summary:'An older report.'};
  receive(s,job);
}

test('All eight finds distinguish personal gear, permanent lessons and the one selected bonus',()=>{
  for(const [key,[owner,name,job,chapter,,recipe,bucket]] of Object.entries(relics)){
    const s=town(),lesson=blueprint(key);
    if(!job.startsWith('job'))Object.assign(s,{car:'people',taught:true,tunnel:true});
    assert.ok(gearGuide(s,key).next.includes(chapter));
    give(s,job);
    const earned=gearGuide(s,key);
    assert.ok(earned.equipped&&earned.found&&!earned.known&&!earned.selected);
    assert.ok(earned.patternLine.includes(recipe));
    assert.equal(earned.bonus,{parts:'+1 Part',scouts:'+1 Scout',guards:'+1 Guard'}[bucket]);
    assert.doesNotMatch(earned.personal,/undefined|NaN|replay/);
    if(!s.taught)assert.match(earned.next,/The apprentice/);
    s.taught=true;
    assert.equal(gearGuide(s,key).status,'Teach Fen');
    const module=lessonsById[lesson],state=module.initial(),ctx={crew:{[owner]:{level:1}}};
    const offer=module.view(state,ctx);
    assert.ok(offer.body.includes(name)&&offer.actions[0].detail.includes(earned.bonus));
    assert.deepEqual(offer.actions.map(a=>a.id),['begin']);
    ctx.crew[owner].level=6;
    module.act(state,'mentor',ctx);
    assert.ok(state.done&&state.result.summary.includes(earned.bonus));
    give(s,lesson);
    const before=structuredClone(s),g=gearGuide(s,key);
    assert.ok(g.equipped&&g.known&&g.selected);
    assert.equal(g.status,s.car?'Issued':'Selected for Age II');
    assert.equal(preview(s,'seam').support[bucket],1);
    const rows=upgrades(s);
    for(const type of ['signature','recipe']){
      const id=type+'-'+key,row=rows.find(a=>a.id===id);
      assert.equal(row.action,'gear-'+id);
      assert.ok(row.done&&row.equipped&&row.effect.includes(earned.bonus));
    }
    assert.deepEqual(s,before);
  }
});

test('A lesson can resume from storage without changing either equipped slot',()=>{
  const s=town();
  Object.assign(s,{taught:true,car:'people',tunnel:true});
  for(const id of ['jobMara','apprentice','copyCharm'])give(s,id);
  const trip=openEpisode(s,'copyReed');
  assert.ok(trip);
  const pending=gearGuide(s,'reed');
  assert.equal(pending.status,'Resume lesson');
  assert.match(pending.state,/Stored · Mara wears Reed charm/);
  delete s.age.files.copyReed;
  give(s,'copyReed');
  assert.match(gearGuide(s,'reed').next,/Selected pattern · Woven dressings/);
  assert.equal(outfit(s).pattern,'charm');
  assert.ok(equip(s,'issue-reed'));
  assert.ok(outfit(s).charm);
  assert.equal(preview(s,'convoy').support.parts,1);
  assert.equal(preview(s,'convoy').support.guards,0);
  assert.ok(equip(s,'stow'));
  assert.ok(gearGuide(s,'charm').known&&!gearGuide(s,'charm').selected);
  give(s,'jobOrin');give(s,'copyAnchor');
  assert.equal(outfit(s).pattern,'anchor');
});

test('Examples follow the next unstarted opportunity and respect a finished station search',()=>{
  const s=town();
  for(const id of ['jobMara','jobPip','copyCharm'])give(s,id);
  assert.match(gearGuide(s,'seal').personal,/6 percentage points/);
  assert.match(gearGuide(s,'charm').personal,/Mend heals 1 extra HP/);
  assert.match(gearGuide(s,'charm').use,/\+2 starting oil/);
  assert.match(gearGuide(s,'lantern').use,/breathing kiln/);
  assert.match(gearGuide(s,'reed').personal,/night crew/);
  s.tunnel=true;
  assert.match(gearGuide(s,'seal').personal,/search finished/);
  Object.assign(s,{car:'people',taught:true});
  s.age.results.firstBell={choice:'guards'};
  const trip=openEpisode(s,'seam');
  assert.equal(trip.ctx.support.guards,2);
  assert.ok(equip(s,'stow'));
  assert.equal(trip.ctx.support.guards,2);
  assert.match(gearGuide(s,'charm').personal,/kiln · \+4 hull per patch/);
  assert.match(gearGuide(s,'charm').use,/kiln · \+3 hull/);
  for(const id of route)s.age.results[id]={};
  for(const k of Object.keys(relics)){
    assert.match(gearGuide(s,k).personal,/Age II replay/);
    assert.doesNotMatch(signatureDetails(s,k).join(' '),/undefined|NaN/);
  }
  for(const k of Object.keys(standards)){
    assert.ok(crewExample(s,k).includes(assignmentEffects('seam',{standard:k}).effect));
  }
  for(const [id,uses] of Object.entries(benefits)){
    assert.deepEqual(['parts','scouts','guards'].map(k=>supportUse(k,id)),uses);
  }
  assert.equal(supportUse('guards','convoy'),'+2 hull per car');
});
