import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {inspect,settleAtlas} from './atlas.js';
import {actions} from './wisp.js';
import {
  atlasOutlook,clueOutlook,dispatch,lastField,leave,packBoard,prepareBoard,
  readBoard,report,reward,site,step,work
} from './board.js';

const now=Date.UTC(2026,4,12,8);
function town(seed=51){
  const s=fresh(now,seed);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  s.board.day.offers=['timber','survey','rescue'];
  return s;
}
function send(s,kind,follow=false,roll=1){
  assert.ok(dispatch(s,kind,'patrol',follow,now));
  s.board.away.roll=roll;
  return report(s,now);
}

// Use legal orders throughout, including the last trip replay. The lamp
// allows either kind of clue to be taken on first contact.
function followTrail(s,seek=''){
  const r=s.board.run;
  while(!r.done){
    const options=actions(r).filter(a=>!a.disabled);
    const choose=options.find(a=>r.nodes[a.node]?.type===seek)||
      options.find(a=>a.id==='core'||a.id==='open')||options[0];
    if(r.phase==='travel'&&r.nodes[choose.node].type==='home')break;
    assert.ok(step(s,choose.id,now));
  }
  return actions(r).find(o=>r.nodes[o.node]?.type==='home').id;
}

test('A clue marks one actual site, a second adds 10 points once and a third adds nothing',()=>{
  const s=town(),b=s.board;
  const first=send(s,'timber');
  assert.equal(first.discovery.action,'site');
  assert.ok(first.discovery.title.includes(site(b)[1]));
  assert.ok(first.discovery.detail.includes(reward(b)));
  assert.equal(b.tools.length,0);
  const mark=b.lead;
  assert.match(clueOutlook(s,'survey').detail,/\+10/);
  const second=send(s,'survey');
  assert.equal(b.lead,mark);
  assert.equal(b.hint,true);
  assert.equal(clueOutlook(s,'rescue').purpose,'No extra bonus');
  assert.match(second.discovery.title,/Second clue/);
  assert.match(second.discovery.detail,/\+10 points/);
  assert.match(clueOutlook(s,'rescue').detail,/Further clues add no points/);
  const third=send(s,'rescue');
  assert.equal(b.lead,mark);
  assert.match(third.discovery.title,/Duplicate/);
  assert.match(third.discovery.detail,/No extra points/);
  assert.equal(third.discovery.action,'site');
  s.board=readBoard(s.board);
  assert.deepEqual(lastField(s).discovery,third.discovery);
  assert.equal(b.tools.length,0);
});

test('A first two-unit load charts a route even at full stores. Later trips can review it without announcing a new route',()=>{
  const s=town();
  s.timber=12;
  for(const first of [true,false]){
    assert.ok(leave(s,'timber','mara',false,now));
    const result=step(s,followTrail(s,'cargo'),now);
    assert.equal(result.stored,0);
    assert.ok(result.load>=2);
    if(first){
      assert.match(result.route.title,/New route/);
      assert.match(result.route.detail,/Carpenters/);
    }else assert.equal(result.route,null);
    assert.equal(lastField(s).route.action,'routes');
    assert.equal(s.board.tip,true);
  }
});

test('Preview reads no rolls, never changes progression, and shows each age’s remaining prize types',()=>{
  const s=town(),b=s.board;
  for(const [age,tools,patterns,label] of [
    [1,[],[],/New tool/],[1,['line','shield','lamp'],[],/Repeat/],
    [2,['line','lamp'],[],/New tool/],[2,['line','lamp','shield'],['lamp','line'],/Permanent pattern/],
    [2,['line','lamp','shield'],['lamp','line','shield'],/Repeat/]
  ]){
    s.car=age===2?'freight':null;
    Object.assign(b,{tools,patterns});
    const before=structuredClone(s);
    for(const kind in work){
      const clue=clueOutlook(s,kind);
      assert.match(clue.title,label);
      if(label.test('Repeat'))assert.match(clue.detail,/perfect trail/);
      assert.ok(atlasOutlook(s,kind));
    }
    assert.deepEqual(s,before);
    const trip=structuredClone(s);
    const clue=send(trip,'timber');
    const copy=structuredClone(trip);
    const preview=clueOutlook(trip,site(trip.board)[0],true);
    const away=clueOutlook(trip,site(trip.board)[0],true,'away');
    assert.deepEqual(trip,copy);
    assert.equal(clue.discovery.action,'site');
    assert.match(away.detail,/miss leaves/);
    assert.match(preview.detail,/guaranteed recovery/);
    const award=send(trip,site(trip.board)[0],true);
    if(label.test('Repeat')){
      assert.match(award.discovery.title,/Packed lunch/);
      assert.match(award.discovery.detail,/No new equipment/);
      assert.equal(trip.board.favor,true);
    }else{
      assert.equal(award.discovery.action,'kit');
      assert.match(award.discovery.detail,/\+10 search points/);
      if(age===2&&patterns.length){
        assert.match(award.discovery.title,/Learned/);
        assert.ok(trip.board.patterns.includes('shield'));
      }else assert.match(award.discovery.title,/Equipped/);
    }
  }
});

test('Missed sites pay nothing, remain actionable, and leading a repeat never implies a second prize',()=>{
  const s=town();
  Object.assign(s.board,{lead:0,tools:['lamp'],tool:'lamp'});
  const missed=send(s,'survey',true,100);
  assert.equal(missed.atlas,null);
  assert.equal(missed.stored,0);
  assert.equal(missed.discovery.action,'site');
  assert.match(missed.discovery.title,/Retry/);
  assert.match(missed.discovery.detail,/No reward/);
  assert.match(lastField(s).discovery.detail,/Lead to guarantee/);
  assert.ok(leave(s,'survey','mara',true,now));
  const r=s.board.run;
  const back=followTrail(s,'threat');
  assert.ok(r.find);
  const outlook=clueOutlook(s,'survey',true,'run');
  assert.match(outlook.title,/Repeat/);
  assert.equal(outlook.purpose,'Record only');
  assert.match(outlook.detail,/perfect trail/);
  s.board.best['1-survey']=7;
  assert.equal(clueOutlook(s,'survey',true,'run').purpose,'Record complete');
  assert.match(clueOutlook(s,'survey',true,'run').detail,/already recorded/);
  s.board=readBoard(packBoard(s.board));
  const won=step(s,back,now);
  assert.equal(s.board.lead,null);
  assert.deepEqual(s.board.tools,['lamp']);
  assert.match(won.discovery.detail,/Only one fits/);
  assert.ok(r.orders.includes('core'));
  assert.match(won.insights.join(' '),/for the trail record/);
  s.board=readBoard(s.board);
  assert.deepEqual(lastField(s).insights,won.insights);
  assert.deepEqual(lastField(s).discovery,won.discovery);
  delete s.board.review.outcome;
  assert.match(lastField(s).discovery.title,/Recovered/);
  assert.doesNotMatch(lastField(s).discovery.title,/Equipped|New tool|Learned/);
});

test('Field receipts separate equipped trail effects, stored tools and permanent patrol bonuses',()=>{
  for(const [lead,tool,benefit,jobs] of [
    [0,'lamp',/caches for free.*sentry core/,/Survey and Repair/],
    [1,'line',/without spending stamina/,/Woodcutting and Salvage/],
    [2,'shield',/first damaging sentry hit/,/Grain and Rescue/]
  ]){
    const s=town();
    s.board.lead=lead;
    const toolCard=send(s,site(s.board)[0],true).discovery;
    assert.match(toolCard.title,/Equipped/);
    assert.match(toolCard.detail,benefit);
    assert.match(toolCard.detail,jobs);
    assert.match(toolCard.detail,/Later .*Age II site.*patrol pattern/);
    s.board.tool=null;
    assert.match(lastField(s).discovery.title,/Stored in Tools/);
    s.car='freight';
    s.board.lead=lead+3;
    const pattern=send(s,site(s.board)[0],true).discovery;
    assert.match(pattern.title,/Learned .*patrol pattern/);
    assert.match(pattern.detail,/Permanent .*\+10 search points.*with any tool/);
    assert.match(pattern.detail,jobs);
    assert.doesNotMatch(pattern.detail,/Recover it again/);
    assert.deepEqual(s.board.patterns,[tool]);
    assert.equal(s.board.tool,null);
    assert.deepEqual(lastField(s).discovery,pattern);
  }
});

test('Reading a crew report with an open Wisp clue changes the live lead, not the frozen roll',()=>{
  const s=town();
  Object.assign(s.board,{tool:'lamp',tools:['lamp']});
  assert.ok(leave(s,'timber','mara',false,now));
  const back=followTrail(s,'threat');
  assert.ok(s.board.run.find);
  const outlook=()=>clueOutlook(s,'timber',false,'run');
  assert.match(outlook().detail,/Current lead/);
  assert.ok(dispatch(s,'survey','patrol',false,now));
  const pending=structuredClone(s.board.away);
  assert.match(outlook().detail,/can change/);
  assert.deepEqual(s.board.away,pending);
  s.board.away.roll=1;
  const other=report(s,now);
  assert.equal(other.discovery.action,'site');
  assert.match(outlook().detail,/No new site/);
  const current=s.board.lead;
  assert.ok(dispatch(s,site(s.board)[0],'tess',true,now));
  assert.match(outlook().detail,/roll is fixed/);
  s.board.away.roll=100;
  const arrival=step(s,back,now);
  assert.equal(arrival.discovery.action,undefined);
  assert.match(arrival.discovery.detail,/retry/);
  assert.equal(s.board.lead,current);
  const miss=report(s,now);
  assert.equal(miss.found,false);
  assert.match(miss.discovery.detail,/\+10 points/);
});

test('Atlas shortcuts come from the job even after a missed ordinary search, with live return links',()=>{
  const s=town();
  assert.equal(atlasOutlook(s,'timber').action,null);
  const result=send(s,'timber',false,100);
  assert.equal(result.found,false);
  assert.match(result.discovery.title,/No field clue/);
  assert.match(result.atlas.title,/New shortcut/);
  assert.match(result.atlas.detail,/\+5 search points/);
  assert.equal(result.atlas.action,'at-site-yard');
  assert.equal(s.board.lead,null);
  assert.match(atlasOutlook(s,'timber').title,/Known shortcut/);
  assert.ok(inspect(s,'yard',0));
  assert.ok(inspect(s,'yard',1));
  assert.match(lastField(s).atlas.title,/Decision ready/);
  assert.ok(settleAtlas(s,'yard',0));
  const old=lastField(s).atlas;
  assert.match(old.detail,/Already explored/);
  assert.equal(old.action,'at-read-yard');
  s.car='freight';
  const next=lastField(s).atlas;
  assert.equal(next.action,'at-site-pulley');
  assert.match(next.detail,/Grain/);
  s.borough.square='market';
  assert.match(lastField(s).atlas.detail,/already covered/);
});
