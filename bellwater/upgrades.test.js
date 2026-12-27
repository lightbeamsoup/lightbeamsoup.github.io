import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard,plan,scouts,leaders,leave,dispatch,site,tools,work} from './board.js?v=12';
import {arrange,choosePath,choosePair,hire,jobs,lesson,onField} from './company.js?v=12';
import {census} from './borough.js';
import {equip,outfit} from './equipment.js';
import {craft,canCraft,install,devices,workshopCost} from './research.js?v=12';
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
    assert.equal(toolGuide(s,id).action,'research');
    s.research.known.push(d.study);
    assert.equal(toolGuide(s,id).action,'atlas');
    s.atlas.log[d.finds[0]]={choice:1};
    s[d.stock]=1;
    assert.ok(!canCraft(s,id));
    assert.doesNotMatch(toolGuide(s,id).source,/Ready to build/);
    s.board.best['2-'+d.stock]=4;
    const before=structuredClone(s),guide=toolGuide(s,id);
    assert.deepEqual(s,before);
    assert.equal(guide.action,'inventions');
    assert.ok(guide.source.includes(workshopCost(s,id).spend+' '+d.stock));
    assert.ok(craft(s,id));
    const owned=toolGuide(s,id);
    assert.ok(owned.done&&owned.equipped);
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
