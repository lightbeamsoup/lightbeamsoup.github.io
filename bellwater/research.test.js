import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard,plan,dispatch,readBoard,leave,packBoard,report,leaders,setRoutine,atlasSearch,atlasField} from './board.js';
import {arrange,hire,crewPlan} from './company.js';
import {routes,inspect,settleAtlas} from './atlas.js';
import {questions,evidence,readResearch,prototype,turn,teach,install,devices,canCraft,craft} from './research.js';
import {createRun,validRun,act,actions} from './wisp.js';
import {lunchCost} from './settlement.js';
import {quote} from './borough.js';

const now=Date.parse('2026-05-03T12:00:00Z'),team='crewRiver';
function town(seed=32){
  const s=fresh(now,seed);
  s.almanac.zone='UTC';
  prepareBoard(s,now);
  return s;
}
function assemble(s){
  for(const id of ['mara','tess'])assert.ok(arrange(s,team,id,'add'));
}
function prove(s,k){
  for(let n=0;n<31;n++){
    const rig=prototype(s,k);
    if(rig.ready)break;
    assert.equal(teach(s,k),false);
    assert.ok(turn(s,k,rig.first));
    s.research=readResearch(JSON.parse(JSON.stringify(s.research)));
  }
  assert.ok(teach(s,k));
  assert.equal(s.research.active,k);
  assert.equal(teach(s,k),false);
  assert.equal(turn(s,k,0),false);
  assert.equal(s.research.drafts[k],undefined);
}
function reach(s,id){
  for(const way of [0,1])assert.ok(inspect(s,id,way));
  assert.ok(settleAtlas(s,id,0));
}
test('All six research models can be proved from atlas evidence alone, even across reloads',()=>{
  for(const seed of [0,1,2,0xffffffff]){
    const s=town(seed);
    assert.equal(questions(s).length,3);
    assert.equal(turn(s,'sluice',0),false);
    assert.equal(install(s,'relay'),false);
    s.atlas.notes=routes.map(r=>r.kind);
    for(const r of routes)reach(s,r.id);
    for(const id of questions(s))prove(s,id);
    assert.equal(evidence(s,'power'),false);
    s.car='freight';
    for(const r of routes)reach(s,r.again);
    for(const id of questions(s).slice(3))prove(s,id);
    assert.equal(s.research.known.length,6);
    assert.ok(install(s,'sluice'));
    assert.ok(install(s,'idle'));
    assert.equal(s.research.active,null);
    assert.deepEqual(readResearch({known:['bad'],active:'bad',drafts:{heat:[7]}}),readResearch());
  }
});
test('Methods share one socket and change actual prices, production and provisioning',()=>{
  const s=town();
  s.wheel='patch';
  prove(s,'sluice');
  elapse(s,now+3600000);
  assert.equal(s.flour,4);
  s.flour=6;
  elapse(s,now+7200000);
  assert.equal(s.flour,7);
  s.landing='quay';
  prove(s,'masonry');
  assert.equal(quote(s,'cottages').n,2);
  s.car='people';
  s.age.results={gear:{},kiln:{},shift:{operator:'fen'}};
  prove(s,'power');
  assert.equal(quote(s,'cottages').n,4);
  assert.equal(quote(s,'lift').n,4);
  s.flour=4;s.life.provision=true;
  assert.equal(lunchCost(s),0);
  prove(s,'heat');
  assert.equal(lunchCost(s),1);
  assert.ok(leave(s,'survey','tess',false,now));
  assert.equal(s.flour,3);
  assert.equal(s.board.run.stamina,3);
});
test('Rare tools consume stock once, allow neighbors to cover shortages and protect the third bell',()=>{
  const s=town();
  s.car='people';s.landing='mill';s.age.results={kiln:{},gear:{},survey:{}};
  s.atlas.notes=routes.map(r=>r.kind);
  for(const id of ['optics','masonry','power','heat'])prove(s,id);
  assert.equal(canCraft(s,'sail'),false);
  for(const r of routes){reach(s,r.id);reach(s,r.again)}
  s.timber=7;s.ore=4;
  assert.equal(canCraft(s,'cell'),false);
  s.board.best['2-ore']=4;
  for(const id of Object.keys(devices)){
    assert.ok(craft(s,id));
    assert.equal(craft(s,id),false);
    assert.equal(readBoard(s.board).tool,id);
  }
  assert.equal(s.timber,0);
  assert.equal(s.ore,2);
  assert.deepEqual(readBoard(s.board).tools,Object.keys(devices));
});
test('Each tool changes Wisp tactics, optics predicts real draws and all runs replay from commands',()=>{
  const hit=new Set();
  for(const tool of Object.keys(devices))for(let seed=0;seed<60;seed++){
    const r=createRun(seed,'survey',{tool,optics:true,age:2});
    for(let n=0;n<21&&!r.done;n++){
      const legal=actions(r).filter(a=>!a.disabled);
      let id;
      if(r.phase==='travel'){
        const next=r.nodes[r.pos].next;
        if(tool==='sail'&&r.nodes[r.pos].row===0&&next.length===3)hit.add('sail');
        const preferred={cell:'threat',grip:'threat',probe:'relic',sail:'cargo'}[tool];
        id='go'+(next.find(i=>r.nodes[i].type===preferred)??next[0]);
      }else if(r.phase==='threat'&&tool==='cell'&&r.shield){
        const old=r.stamina;
        assert.ok(act(r,'hit'));
        assert.equal(r.stamina,Math.min(4,old+1));
        assert.ok(!r.shield);hit.add(tool);continue;
      }else if(r.phase==='threat'&&tool==='grip'&&r.load<=1){
        const old=r.load;
        assert.ok(act(r,'block'));
        while(r.phase==='threat')assert.ok(act(r,'hit'));
        assert.equal(r.load,old+2);hit.add(tool);continue;
      }else if(tool==='probe'&&r.load<3&&legal.some(a=>a.id==='open')){
        const old=r.load;
        assert.ok(act(r,'open'));
        assert.equal(r.load,old+1);
        assert.ok(r.find);hit.add(tool);continue;
      }else if(legal.some(a=>a.id==='risk')){
        const old=r.load,win=legal.find(a=>a.id==='risk').detail.includes('certain');
        assert.ok(act(r,'risk'));
        assert.equal(r.load,old+(win?2:0));hit.add(win?'win':'lose');continue;
      }else id=legal.find(a=>['rest','pass','help'].includes(a.id))?.id||legal[0].id;
      assert.ok(act(r,id));
    }
    assert.ok(r.done&&validRun(r));
  }
  assert.equal(hit.size,6);
});
test('Crew assignments reserve every seat across reloads. A standing order grants no direct field practice or sites',()=>{
  const s=town();
  assemble(s);
  const b=s.board,k=b.day.offers[0];
  s.landing='mill';
  assert.equal(setRoutine(s,team,k,now),false);
  assert.ok(leave(s,'timber',team,false,now));
  s.board=readBoard(packBoard(b));
  assert.ok(!leaders(s).includes('mara'));
  assert.equal(dispatch(s,k,'tess',false,now),false);
  assert.equal(arrange(s,team,'mara','drop'),false);
  s.board.run=null;
  assert.ok(dispatch(s,k,'mara',false,now));
  assert.equal(crewPlan(s,team,'timber'),null);
  s.board.away=null;
  s.board.best['1-'+k]=4;
  assert.ok(setRoutine(s,team,k,now));
  assert.deepEqual(s.board.day.done,[k]);
  assert.deepEqual(s.company.fields,{});
  assert.equal(s.board.lead,null);
  s.board=readBoard(s.board);
  assert.equal(prepareBoard(s,now),false);
  prepareBoard(s,now+365*86400000);
  assert.ok(s.board.log.length<=2);
  assert.ok(setRoutine(s,null,null,now));
});
test('Successful atlas scouting gives the original team credit even if reassigned before the choice',()=>{
  const s=town();
  assemble(s);
  atlasSearch(s,team,'survey');
  assert.ok(arrange(s,team,'mara','drop'));
  assert.ok(hire(s,'rue'));
  assert.ok(arrange(s,team,'rue','add'));
  atlasField(s,team,'survey',true,now);
  assert.deepEqual(s.board.xp.mara,['survey']);
  assert.deepEqual(s.board.xp.tess,['survey']);
  assert.equal(s.company.fields.rue,undefined);
});
test('A relay retry is frozen at dispatch. Atlas, town and loan bonuses stay bounded',()=>{
  let rescued=false;
  for(let seed=0;seed<80&&!rescued;seed++){
    const s=town(seed);
    Object.assign(s,{landing:'mill',car:'people',third:true});
    s.borough.square='green';
    s.borough.accords.orchard='gear';
    reach(s,'ring');
    const p=plan(s,'survey','mara');
    assert.equal(p.kit.tool,'lamp');
    assert.equal(p.factors.filter(f=>f[1]===5).length,1);
    s.board.lead=0;
    s.age.results.pass={};
    prove(s,'relay');
    assert.ok(dispatch(s,'survey','patrol',true,now));
    const a=s.board.away;
    s.board=readBoard(s.board);
    assert.deepEqual(a,s.board.away);
    install(s,'idle');
    const receipt=report(s,now);
    if(a.roll>a.odds&&a.retry<=a.odds){
      assert.match(receipt.body,/echo wire/);
      assert.ok(s.board.tools.includes('lamp'));
      rescued=true;
    }
  }
  assert.ok(rescued);
});
