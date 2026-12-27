import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard,plan,scouts,leaders,leave,dispatch,report,site,tools,work} from './board.js?v=12';
import {arrange,choosePath,choosePair,hire,jobs,lesson,onField} from './company.js?v=12';
import {census} from './borough.js';
import {equip,outfit} from './equipment.js';
import {craft,canCraft,install,devices,workshopCost,studies,teach,turn} from './research.js?v=12';
import {exploreCredit,inspect,settleAtlas} from './atlas.js?v=12';
import {route} from './industry.js';
import {openEpisode,play} from './chapters.js?v=13';
import {fieldPreview,industryCombat,townPreview,toolGuide,upgrades,skillEffect} from './upgrades.js';

const now=Date.parse('2026-04-09T09:12:00Z');
function town(industry=false){
  const s=fresh(now,19);
  s.almanac.zone='UTC';
  if(industry){
    Object.assign(s,{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',
      taught:true,second:true,hauled:true,tunnel:true,power:true,third:true,car:'people'});
    Object.assign(s.age.results,{forge:{tool:'lens'},survey:{},gear:{drive:'torque'},pass:{}});
    Object.assign(s.age.skills,{mara:'arc',orin:'guard',pip:'track',tess:'start'});
  }
  prepareBoard(s,now);
  return s;
}

test('All six jobs preview the same kit, stamina and search factors as an actual outing',()=>{
  for(const industry of [false,true]){
    const s=town(industry);
    for(const h of ['mara','tess'])assert.ok(arrange(s,'crewRiver',h,'add'));
    onField(s,'crewRiver','ore');
    onField(s,'crewRiver','timber');
    assert.ok(choosePair(s,'steel','ore'));
    if(industry){
      for(const h of ['pip','orin'])assert.ok(arrange(s,'crewRail',h,'add'));
      s.board.tools=['lamp'];s.board.tool='lamp';
      s.board.built.garden='rushes';
      s.board.favor=true;
    }
    const before=structuredClone(s);
    for(const job of jobs)for(const hero of leaders(s)){
      const preview=fieldPreview(s,job,hero,false,now);
      assert.equal(preview.hero,hero);
      const actual=plan(s,job,hero,false,now);
      for(const key of ['odds','points','evidence','factors','kit'])assert.deepEqual(preview[key],actual[key]);
      assert.equal(preview.atlas,scouts(s,job).find(c=>c.id===hero).odds);
      const trip=structuredClone(s);
      assert.ok(leave(trip,job,hero,false,now));
      assert.equal(preview.stamina,trip.board.run.stamina);
      assert.deepEqual(preview.kit,trip.board.run.kit);
      assert.deepEqual(preview.practiced,['ore','timber'].includes(job)?['mara','tess']:[]);
    }
    assert.deepEqual(s,before);
  }
});

test('A marked site uses the dispatch roll, excluding the second clue from atlas odds',()=>{
  const s=town(true);
  Object.assign(s.board,{lead:4,hint:true,tip:true});
  const [job]=site(s.board),before=structuredClone(s);
  const view=fieldPreview(s,job,'tess',true,now);
  assert.deepEqual(s,before);
  assert.ok(dispatch(s,job,'tess',true,now));
  assert.equal(view.odds,s.board.away.odds);
  assert.deepEqual(view.evidence,s.board.away.factors);
  assert.ok(view.odds>view.atlas);
  assert.equal(view.evidence.filter(([label])=>/clue|tip/i.test(label)).length,1);
  assert.ok(s.board.tip);
  const sent=structuredClone(s);
  const other=fieldPreview(s,job,'tess',false,now);
  assert.ok(!other.free.includes('tess'));
  assert.equal(other.hero,leaders(s)[0]);
  assert.deepEqual(s,sent);
});

test('Next-step percentages reflect a single change and respect the final 95% cap',()=>{
  const s=town(true);
  const view=fieldPreview(s,'ore','tess',false,now);
  for(const [action,apply] of [
    ['gear',v=>equip(v,'rigging')],
    ['weekly',v=>{v.board.built.garden='rushes'}],
    ['wisp',v=>{v.board.tip=true}]
  ]){
    const next=structuredClone(s);
    apply(next);
    const change=view.changes.find(c=>c.action===action&&c.title!==tools[work.ore[3]][0]);
    const odds=plan(next,'ore','tess',false,now).odds;
    assert.equal(change.after,odds);
    assert.equal(change.delta,odds-view.odds);
  }
  assert.ok(equip(s,'rigging'));
  s.borough.square='green';
  s.life.family.atlas='survey';
  s.board.built.road='public';
  s.board.tip=true;s.board.tools=['lamp'];s.board.tool='lamp';
  assert.ok(choosePath(s,'pip','print'));
  onField(s,'pip','survey');
  const cap=fieldPreview(s,'survey','pip',false,now);
  const change=cap.changes.find(c=>c.action==='gear');
  assert.ok(cap.points>=120);
  assert.deepEqual([cap.odds,change.after,change.delta],[95,95,0]);
  assert.ok(!cap.changes.some(c=>c.action==='weekly'));
});

test('Loan, equipped tool and patrol pattern provide only one matching bonus',()=>{
  const s=town(true);
  s.borough.accords.orchard='gear';
  s.borough.square='green';
  s.atlas.log.ring={choice:0};
  s.board.tools=['shield'];s.board.tool='shield';
  const compare=()=>fieldPreview(s,'survey','mara',false,now);
  const start=compare(),loan=start.changes.find(c=>c.title===tools.lamp[0]);
  assert.equal(loan.action,'kit');
  assert.equal(start.kit.loan,undefined);
  assert.ok(start.place&&start.district);
  assert.equal(start.evidence.filter(([name])=>[start.place,start.district].includes(name)).length,1);
  s.board.tool=null;
  const borrowed=compare();
  assert.equal(borrowed.kit.loan,true);
  assert.equal(borrowed.kit.tool,'lamp');
  assert.equal(borrowed.odds,loan.after);
  assert.equal(borrowed.points,start.points+10);
  assert.equal(toolGuide(s,'lamp').done,false);
  s.board.tools.push('lamp');
  s.board.patterns=['lamp'];
  for(const tool of ['shield','lamp',null]){
    s.board.tool=tool;
    const next=compare();
    assert.equal(next.points,borrowed.points);
    assert.ok(!next.changes.some(c=>c.title===tools.lamp[0]));
    assert.equal(toolGuide(s,'lamp').equipped,tool==='lamp');
  }
});

test('Tool directions lead to the right site and respect an expedition already in progress',()=>{
  const s=town(true);
  for(const lead of [0,1,2,3,4,5]){
    s.board.lead=lead;
    const [job,name,,reward]=site(s.board);
    const guide=toolGuide(s,reward);
    assert.equal(guide.action,'site');
    assert.ok(guide.source.includes(name));
    assert.equal(work[job][3],reward);
    const copy=structuredClone(s);
    assert.ok(leave(copy,job,'mara',true,now));
    assert.equal(toolGuide(copy,reward).action,'wisp');
  }
});

test('Every workshop tool follows real unlocks and reports the price with neighbor help',()=>{
  for(const [id,d] of Object.entries(devices)){
    const s=town(true);
    const tool=()=>goal(s,'tool-'+id);
    assert.equal(tool().ready,false);
    assert.equal(toolGuide(s,id).action,'research');
    s.research.known.push(d.study);
    assert.equal(toolGuide(s,id).action,'atlas');
    s.atlas.log[d.finds[0]]={choice:1};
    s[d.stock]=1;
    assert.ok(!canCraft(s,id));
    assert.equal(tool().ready,false);
    assert.match(tool().next,new RegExp(d.stock));
    assert.doesNotMatch(toolGuide(s,id).source,/Ready to build/);
    s.board.best['2-'+d.stock]=4;
    const before=structuredClone(s),guide=toolGuide(s,id);
    assert.deepEqual(s,before);
    assert.equal(guide.action,'inventions');
    assert.equal(tool().ready,true);
    assert.match(tool().next,/neighbor/i);
    assert.ok(guide.source.includes(workshopCost(s,id).spend+' '+d.stock));
    assert.ok(craft(s,id));
    const owned=toolGuide(s,id);
    assert.ok(owned.done&&owned.equipped);
    assert.ok(tool().done&&!tool().ready);
    assert.equal(owned.action,'kit');
  }
});

test('Town growth and net stock match one real shift, including priorities and full stores',()=>{
  for(const s of [town(),town(true)])for(const priority of ['mill','flour','timber','ore']){
    s.life.priority=priority;
    for(const counts of [[5,4,2],[24,48,24]]){
      [s.flour,s.timber,s.ore]=counts;
      const copy=structuredClone(s),{stock,...residents}=townPreview(s);
      assert.deepEqual(s,copy);
      assert.deepEqual(residents,census(s));
      assert.equal(elapse(copy,now+3600000),1);
      assert.deepEqual(stock.map(v=>v.max),[24,48,24]);
      for(const row of stock){
        assert.equal(row.count,s[row.id]);
        assert.equal(row.delta,copy[row.id]-row.count);
      }
    }
  }
});

test('Unlocks distinguish earned and equipped, hide future age items and retain permanent choices',()=>{
  const first=upgrades(town());
  assert.ok(!first.some(r=>r.group==='Patrol patterns'||r.name===tools.cell[0]));
  const s=town(true);
  Object.assign(s.age.results,{jobMara:{},apprentice:{},copyCharm:{},copyReed:{}});
  assert.ok(equip(s,'reed')&&equip(s,'issue-charm'));
  assert.ok(hire(s,'fen'));
  s.board.tools=['lamp','shield'];s.board.tool='shield';s.board.patterns=['lamp'];
  s.research.known=['masonry','optics'];
  assert.ok(install(s,'optics'));
  s.atlas.log.ring={choice:0};
  s.atlas.log.glass={choice:1};
  s.board.built.road='public';
  const before=structuredClone(s),rows=upgrades(s);
  assert.deepEqual(s,before);
  for(const row of rows){
    assert.equal(typeof row.done,'boolean');
    for(const key of ['group','name','effect','source','action'])assert.ok(row[key],row.name+' · '+key);
    assert.doesNotMatch(row.effect+row.source,/undefined|NaN/);
  }
  const named=name=>rows.find(r=>r.name===name);
  for(const name of ['Reed charm','Spark pins','Dry foundations','Prism lamp']){
    assert.ok(named(name).done&&!named(name).equipped,name);
  }
  for(const name of ['Dawn Reed','Woven dressings','Split light','Buckler']){
    assert.ok(named(name).done&&named(name).equipped,name);
  }
  assert.equal(outfit(s).pattern,'charm');
  assert.equal(named('Prism lamp pattern').done,true);
  assert.equal(named('Fen').done,true);
  assert.match(named('High mooring').effect,/Survey/);
  assert.match(named('High mooring · Return').effect,/Repair/);
  assert.equal(named('High mooring').action,'at-read-ring');
  assert.equal(named('High mooring · Return').action,'at-read-glass');
  assert.match(named('Lantern Road').effect,/Public footpath/);
  assert.doesNotMatch(named('Lantern Road').effect,/Merchant road|Guild patrol/);
});

test('Fen’s recruit entry follows the specialty actually carried after each apprenticeship',()=>{
  for(const mentor of ['mara','tess']){
    const s=town(true);
    assert.ok(hire(s,'fen'));
    for(const id of ['fen',mentor])assert.ok(arrange(s,'crewRiver',id,'add'));
    const check=expected=>{
      const {kit}=fieldPreview(s,'ore','crewRiver',false,now);
      assert.equal(kit.specialty,expected);
      assert.ok(upgrades(s).find(r=>r.name==='Fen').effect.includes(skillEffect[kit.specialty]));
    };
    check('insulate');
    assert.ok(lesson(s,mentor)&&lesson(s,'bearing'));
    onField(s,'crewRiver','repair');
    assert.ok(lesson(s,'belt')&&lesson(s,'sign'));
    check(mentor==='mara'?'track':'start');
  }
});

test('Salvage distinguishes crew practice, a founder’s role, and unused permanent choices',()=>{
  const s=town();
  assert.equal(fieldPreview(s,'ore','mara').odds,33);
  assert.equal(fieldPreview(s,'ore','tess').odds,53);
  assert.equal(fieldPreview(s,'ore','tess').changes.find(c=>c.title==='Hauling line').after,63);
  s.machine='saw';
  for(const h of ['mara','tess'])assert.ok(arrange(s,'crewRiver',h,'add'));
  onField(s,'crewRiver','ore');
  onField(s,'crewRiver','timber');
  const before=structuredClone(s);
  const {changes}=fieldPreview(s,'ore','crewRiver');
  const craft=changes.find(c=>c.action==='co-person-tess');
  const pair=changes.find(c=>c.action==='co-bond-steel');
  const rows=upgrades(s);
  for(const group of ['Personal crafts','Pair techniques','Weekly projects','Fieldwork']){
    assert.ok(rows.some(r=>r.group===group&&r.permanent&&!r.done));
  }
  for(const group of ['Crew kits','Research','Combat training','Field tools']){
    assert.ok(rows.some(r=>r.group===group&&!r.permanent));
  }
  assert.deepEqual(s,before);
  assert.ok(choosePath(s,'tess','cast'));
  assert.equal(craft.after,plan(s,'ore','crewRiver').odds);
  assert.ok(choosePair(before,'steel','ore'));
  assert.equal(pair.after,plan(before,'ore','crewRiver').odds);
  assert.ok(!fieldPreview(before,'ore','crewRiver').changes.some(c=>c.action==='co-bond-steel'));
});

test('Industry combat forecasts match fresh dispatches without opening a saved chapter',()=>{
  const s=town(true);
  assert.equal(industryCombat(s,'kiln'),null);
  assert.equal(industryCombat(s,'convoy'),null);
  for(const id of route)s.age.results[id]??={};
  s.age.results.seam={vein:'spring',oil:3};
  s.age.results.pass={road:'shelf',discoveries:[0],bearings:8};
  for(const kit of ['field','ward','rigging']){
    assert.ok(equip(s,kit));
    const before=structuredClone(s);
    for(const id of ['kiln','convoy']){
      const info=industryCombat(s,id),actual=structuredClone(s);
      const trip=openEpisode(actual,id);
      play(actual,trip,id==='kiln'?'launch':'begin');
      const values=Object.fromEntries(info.lines);
      if(id==='kiln'){
        assert.equal(values['Skiff hull'],trip.state.f.hull);
        assert.equal(values.Flashes,trip.state.f.slow);
      }else{
        assert.equal(values['Hull per car'],trip.state.hull[0]);
        assert.equal(values['Starting steam'],trip.state.steam+' / 8');
        assert.equal(values['Spare parts'],trip.state.parts);
        assert.equal(info.orders.length,4);
        assert.match(info.orders[0],/Arc/);
      }
    }
    assert.deepEqual(s,before);
  }
});

function goal(s,id){
  const row=upgrades(s).find(r=>r.id===id);
  assert.ok(row,'Missing upgrade '+id);
  return row;
}

test('Upgrade keys are unique across the whole catalogue and survive age, level and equipment changes',()=>{
  const s=town(),initial=upgrades(s);
  const later=town(true);
  assert.ok(equip(later,'ward'));
  for(const state of [s,later]){
    const before=structuredClone(state),rows=upgrades(state);
    assert.deepEqual(state,before);
    assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
    for(const r of rows){
      assert.match(r.id,/^[a-z][A-Za-z0-9-]{1,63}$/);
      assert.equal(typeof r.ready,'boolean',r.id);
      assert.equal(typeof r.next,'string',r.id);
      if(r.done)assert.ok(!r.ready&&!r.next,r.id);
      else assert.ok(r.next.trim(),r.id);
      assert.doesNotMatch(r.next,/undefined|NaN/,r.id);
    }
  }
  const keys=new Set(upgrades(later).map(r=>r.id));
  for(const row of initial)assert.ok(keys.has(row.id),row.id);
  assert.notEqual(goal(s,'training-mara').name,goal(later,'training-mara').name);
  assert.ok(goal(later,'kit-ward').equipped);
  assert.ok(goal(later,'kit-field').done&&!goal(later,'kit-field').equipped);
});

test('Recruitment, training, signatures and recipes unlock independently and stop once earned',()=>{
  const s=town();
  for(const id of ['training-mara','signature-charm','recipe-charm','kit-ward','recruit-fen'])
    assert.equal(goal(s,id).ready,false,id);
  assert.match(goal(s,'training-mara').next,/XP/);
  assert.match(goal(s,'recruit-fen').next,/forge/);
  s.wheel='oak';
  assert.ok(goal(s,'training-mara').ready);
  s.age.skills.mara='arc';
  assert.ok(goal(s,'training-mara').done&&!goal(s,'training-mara').ready);
  s.orin=true;
  assert.ok(goal(s,'kit-ward').done&&!goal(s,'kit-ward').ready);
  assert.ok(goal(s,'signature-charm').ready);
  s.age.results.jobMara={};
  assert.ok(goal(s,'signature-charm').done&&!goal(s,'signature-charm').ready);
  assert.equal(goal(s,'recipe-charm').ready,false);
  assert.match(goal(s,'recipe-charm').next,/Fen/);
  s.taught=true;
  assert.ok(goal(s,'recruit-fen').ready);
  assert.ok(hire(s,'fen'));
  assert.ok(goal(s,'recruit-fen').done&&!goal(s,'recruit-fen').ready);
  assert.ok(goal(s,'recipe-charm').ready);
  s.age.results.copyCharm={};
  assert.ok(goal(s,'recipe-charm').done&&!goal(s,'recipe-charm').ready);
});

test('Atlas notes open first visits, only settled finds unlock research and Industry returns',()=>{
  const s=town(),investigate=id=>{
    assert.ok(inspect(s,id,0)&&inspect(s,id,1));
    assert.ok(settleAtlas(s,id,0));
  };
  assert.equal(goal(s,'atlas-yard').ready,false);
  assert.ok(exploreCredit(s,'timber'));
  assert.ok(goal(s,'atlas-yard').ready);
  assert.equal(goal(s,'study-masonry').ready,false);
  assert.equal(turn(s,'masonry',0),false);
  investigate('yard');
  assert.ok(goal(s,'atlas-yard').done&&!goal(s,'atlas-yard').ready);
  const study=goal(s,'study-masonry');
  assert.ok(study.ready);
  assert.equal(study.action,'rs-study-masonry');
  assert.ok(turn(s,'masonry',0));
  s.research.drafts.masonry=studies.masonry.path.map(()=>0);
  assert.ok(teach(s,'masonry')&&install(s,'idle'));
  assert.ok(goal(s,'study-masonry').done&&!goal(s,'study-masonry').ready);
  assert.ok(!upgrades(s).some(r=>r.id==='atlas-glass'));
  s.car='people';
  assert.ok(goal(s,'atlas-pulley').ready);
  assert.equal(goal(s,'atlas-glass').ready,false);
  assert.match(goal(s,'atlas-glass').next,/first visit/i);
  investigate('ring');
  assert.ok(goal(s,'atlas-glass').ready);
  assert.equal(goal(s,'atlas-glass').action,'at-site-glass');
  investigate('glass');
  assert.ok(goal(s,'atlas-glass').done&&!goal(s,'atlas-glass').ready);
});

test('A marked tool, a duplicate and an Industry pattern have distinct readiness',()=>{
  const s=town(true),b=s.board,tool=()=>goal(s,'tool-lamp'),pattern=()=>goal(s,'patrol-lamp');
  assert.equal(tool().ready,false);
  b.lead=0;
  assert.ok(tool().ready&&!pattern().ready);
  assert.equal(tool().action,'site');
  assert.ok(dispatch(s,'survey','mara',true,now));
  assert.equal(tool().ready,false);
  assert.equal(tool().action,'wisp');
  b.away.roll=1;
  assert.ok(report(s,now));
  assert.ok(tool().done&&!tool().ready);
  b.lead=0;
  assert.equal(pattern().ready,false);
  b.lead=3;
  assert.ok(pattern().ready);
  assert.equal(pattern().action,'site');
  assert.ok(dispatch(s,'repair','tess',true,now));
  assert.equal(pattern().ready,false);
  b.away.roll=1;
  assert.ok(report(s,now));
  b.lead=3;
  assert.ok(pattern().done&&!pattern().ready);
});

test('Practice updates patrol, craft and pair goals while occupied seats block personal choices',()=>{
  const s=town(true);
  assert.ok(goal(s,'patrol').ready);
  s.board.xp.patrol=['ore','flour'];
  const available=goal(s,'patrol').action.split('-')[1];
  assert.ok(jobs.includes(available)&&!s.board.xp.patrol.includes(available));
  for(const id of ['mara','tess'])assert.ok(arrange(s,'crewRiver',id,'add'));
  assert.ok(goal(s,'pair-steel').ready);
  assert.ok(goal(s,'craft-mara').ready);
  assert.ok(dispatch(s,'survey','crewRiver',false,now));
  assert.equal(goal(s,'pair-steel').ready,false);
  assert.equal(goal(s,'craft-mara').ready,false);
  assert.equal(choosePath(s,'mara','trace'),false);
  assert.ok(report(s,now));
  assert.ok(choosePath(s,'mara','trace'));
  assert.ok(goal(s,'craft-mara').done&&!goal(s,'craft-mara').ready);
  onField(s,'crewRiver','survey');
  assert.match(goal(s,'pair-steel').next,/1\/2/);
  onField(s,'crewRiver','ore');
  assert.ok(goal(s,'pair-steel').ready);
  assert.ok(choosePair(s,'steel','ore'));
  assert.ok(goal(s,'pair-steel').done&&!goal(s,'pair-steel').ready);
  assert.ok(leave(s,'ore','patrol',false,now));
  assert.equal(goal(s,'patrol').ready,false);
  const free=town();
  free.board.xp.patrol=['ore','flour','repair'];
  assert.ok(goal(free,'patrol').done&&!goal(free,'patrol').ready);
});

test('The relay lesson follows Fen, the chosen mentor and the shared field trial',()=>{
  const s=town(true),row=()=>goal(s,'fen-lesson');
  assert.equal(row().ready,false);
  assert.ok(hire(s,'fen'));
  assert.ok(row().ready);
  assert.ok(lesson(s,'tess')&&lesson(s,'bearing'));
  for(const id of ['fen','tess'])assert.ok(arrange(s,'crewRiver',id,'add'));
  assert.ok(row().ready);
  assert.match(row().next,/repair/i);
  assert.ok(dispatch(s,'survey','tess',false,now));
  assert.equal(row().ready,false);
  assert.ok(report(s,now));
  onField(s,'crewRiver','repair');
  assert.ok(row().ready);
  assert.ok(lesson(s,'belt'));
  assert.match(row().next,/sign/i);
  assert.ok(lesson(s,'sign'));
  assert.ok(row().done&&!row().ready);
});

test('A marked site only needs one free travel slot but cannot be started twice',()=>{
  const s=town(true);
  s.board.lead=4;
  assert.ok(leave(s,'timber','mara',false,now));
  const tool=()=>goal(s,'tool-line');
  assert.ok(tool().ready);
  assert.ok(dispatch(structuredClone(s),'ore','orin',true,now));
  assert.ok(dispatch(s,'survey','tess',false,now));
  assert.equal(tool().ready,false);
  assert.equal(dispatch(s,'ore','orin',true,now),false);
  assert.ok(report(s,now));
  assert.ok(tool().ready);
  assert.ok(dispatch(s,'ore','orin',true,now));
  assert.equal(tool().ready,false);
  assert.equal(tool().action,'wisp');
});

test('A selected craft can advance through practice now and an Industry milestone later',()=>{
  const s=town(),craft=()=>goal(s,'craft-mara');
  s.wheel='oak';
  assert.ok(choosePath(s,'mara','trace'));
  assert.ok(craft().ready);
  assert.equal(craft().action,'ask-survey-mara');
  onField(s,'mara','survey');
  assert.equal(craft().ready,false);
  assert.match(craft().next,/drive/);
  s.car='people';
  assert.equal(craft().ready,false);
  for(const id of route.slice(0,route.indexOf('gear')))s.age.results[id]={};
  assert.ok(craft().ready);
  assert.equal(craft().action,'chapters');
  s.age.results.gear={drive:'torque'};
  assert.ok(craft().done&&!craft().ready);
});
