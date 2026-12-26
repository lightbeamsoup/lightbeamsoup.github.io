import test from 'node:test';
import assert from 'node:assert/strict';
import {episode} from './forge.js';
import {pipes,mixtures,molds,blanks,stroke,pressOptions,setup,play,solved,advise} from './forge-crafts.js';

const context=(machine='saw',landing='mill',ending='keeper')=>({
  town:{machine,landing,ending,wheel:'patch'},results:{reedbank:{charter:'school'}}
});

for(const [kind,plans] of Object.entries({pipe:pipes,mix:mixtures,wax:molds,hit:blanks})){
  test('All '+kind+' jobs have an exit from a fresh start and after mistakes',()=>{
    for(const id of Object.keys(plans)){
      for(let attempt=0;attempt<=6;attempt++){
        const p=setup(id,kind);
        assert.equal(solved(id,kind,p),false);
        assert.equal(play(id,kind,p,'cell101'),false);
        for(let j=0;j<attempt*2&&!solved(id,kind,p);j++){
          const n=attempt+j;
          const actions={pipe:'cell'+(n*7%12),hit:n%3?'cell'+n%5:'cool',mix:'add'+n%4};
          if(kind==='wax'){
            const studs=Object.keys(pressOptions(id,p));
            // Include legal presses that block a subsequent piece.
            actions.wax=studs.length&&n%3?'cell'+studs[n%studs.length]:'rotate';
          }
          play(id,kind,p,actions[kind]);
        }
        let moves=0;
        while(!solved(id,kind,p)){
          assert.ok(++moves<=60,id+' stalled');
          assert.equal(play(id,kind,p,advise(id,kind,p)),true,id);
        }
        assert.equal(advise(id,kind,p),null);
        assert.equal(play(id,kind,p,'cell0'),false);
      }
    }
  });
}
test('Heat changes the area and force of each blow, and undo restores both',()=>{
  assert.deepEqual(stroke(7,2),[0,1,2,1,0]);
  assert.deepEqual(stroke(4,2),[0,0,2,0,0]);
  assert.deepEqual(stroke(3,2),[0,0,1,0,0]);
  const p=setup('hearth','hit');
  assert.equal(play('hearth','hit',p,'cell4'),false);
  assert.ok(play('hearth','hit',p,'cell1'));
  assert.equal(p.heat,7);
  assert.ok(play('hearth','hit',p,'undo'));
  assert.deepEqual(p,setup('hearth','hit'));
});

function move(s,ctx,id){
  const v=episode.view(s,ctx);
  assert.ok(v.actions.length<=4);
  assert.ok(v.body.length<=(v.actions.length>=3?92:125),v.body);
  assert.ok(v.quote.length<=106,v.quote);
  assert.ok([...v.actions,...v.spots].some(item=>item.id===id),id+' in '+s.phase);
  episode.act(s,id,ctx);
}
test('Offcuts reflect both previous choices. Canceling an offer preserves the job',()=>{
  for(const [machine,landing,wood,metal] of [
    ['saw','mill',3,1],['saw','quay',2,2],['winch','mill',2,2],['winch','quay',1,3]
  ]){
    const ctx=context(machine,landing),s=episode.initial(ctx);
    assert.deepEqual([s.wood,s.metal],[wood,metal]);
    move(s,ctx,'inspect');move(s,ctx,'back');
    move(s,ctx,'start');move(s,ctx,'cell0');
    const save=structuredClone(s);
    episode.act(s,'spend',ctx);
    episode.act(s,'deliver',ctx);
    assert.deepEqual(s,save);
    if(wood>=2){
      move(s,ctx,'offer');move(s,ctx,'resume');
      assert.deepEqual(s,save);
      move(s,ctx,'offer');move(s,ctx,'spend');
      assert.equal(s.wood,wood-2);
      assert.equal(s.phase,'supply');
    }else{
      episode.act(s,'offer',ctx);
      assert.deepEqual(s,save);
    }
  }
});
test('An efficient job gives one metal on collection. Retrying never doubles the prize',()=>{
  const ctx=context('winch','mill'),s=episode.initial(ctx);
  for(const cmd of ['start','offer','spend','metal','offer','spend'])move(s,ctx,cmd);
  const before=s.metal;
  const finish=()=>{
    while(!episode.view(s,ctx).actions.some(a=>a.id==='next'))move(s,ctx,'hint');
  };
  for(const cmd of ['cool','fire','cool','fire'])move(s,ctx,cmd);
  finish();
  move(s,ctx,'reset');
  finish();
  assert.equal(s.metal,before);
  move(s,ctx,'next');
  episode.act(s,'next',ctx);
  assert.equal(s.metal,before+1);
});

function run({ctx,trade,tool,orders,manual,spares,late}){
  const snapshot=structuredClone(ctx);
  let s=episode.initial(ctx);
  const path=[];
  for(let i=0;i<700&&!s.done;i++){
    const nextOrder=orders.find(id=>!s.commissions.includes(id));
    const v=episode.view(s,ctx);
    const button=id=>v.actions.some(item=>item.id===id);
    const takeOrder=nextOrder&&(!late||s.emblem);
    const command={
      entry:'start',supply:'wood',flood:'metal',mentor:trade,choose:tool,
      graduate:'continue',receipt:'continue',field:'continue',
      hub:takeOrder?'orders':'main',orders:nextOrder,order:'begin',
      assisted:manual?'manual':'hand',offer:'spend',
      mark:manual?'wheel':'handprint',finish:nextOrder?'back':'deliver',
      work:button('next')?'next':spares&&button('offer')?'offer':'hint'
    }[s.phase];
    if(s.job.endsWith('-trial'))assert.equal(button('offer'),false);
    if(s.tip)assert.ok([...v.spots,...v.actions].some(a=>a.id===s.tip));
    move(s,ctx,command);
    path.push(command);
    s=JSON.parse(JSON.stringify(s));
    assert.ok(s.wood>=0&&s.metal>=0);
  }
  assert.ok(s.done);
  assert.equal(s.result.trade,trade);
  assert.equal(s.result.tool,tool);
  assert.deepEqual(s.result.commissions,orders);
  assert.equal(s.result.masterwork,orders.length>=2);
  assert.equal(s.result.emblem,manual?'wheel':'handprint');
  assert.equal(Boolean(s.spares),spares);
  assert.equal(Boolean(s.automatic.length),!manual);
  assert.ok(s.learned.includes('clapper-hit'));
  assert.deepEqual(ctx,snapshot);
  const replay=episode.initial(ctx);
  for(const cmd of path)episode.act(replay,cmd,ctx);
  episode.act(replay,'back',ctx);
  assert.deepEqual(replay,s);
}
test('A full chapter replays exactly with either trade and tool, with or without commissions',()=>{
  for(const trade of ['caster','smith'])for(const tool of ['lens','brace']){
    run({ctx:context(),trade,tool,orders:[],manual:false,spares:false});
    run({ctx:context('winch','quay','lamp'),trade,tool,orders:['aqueduct','boat'],manual:true,spares:true,late:true});
    run({ctx:context(),trade,tool,orders:['boat','compass','aqueduct'],manual:false,spares:false});
  }
});
