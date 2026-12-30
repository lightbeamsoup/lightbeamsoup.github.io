import test from 'node:test';
import assert from 'node:assert/strict';
import {episodes} from './highrail.js';
import {issue,weight,predict,ticketPlan,manifest} from './highrail-trial.js';
import {episode as exchange} from './exchange.js';

const {pass,convoy,trial}=episodes;
function play(episode,ctx){
  const s=episode.initial(ctx);
  function take(...moves){
    for(const id of moves){
      const v=episode.view(s,ctx);
      assert.ok([...v.actions,...v.spots||[]].some(a=>a.id===id&&!a.disabled),v.title+' → '+id);
      episode.act(s,id,ctx);
    }
  }
  return {s,take};
}

// One continuous survey. Even the smallest starting warmth and no spare
// parts can reach the third flag and the hidden path on every slope.
test('A complete atlas supports both rescues in Crosswind on either high route',()=>{
  for(const road of ['gallery','shelf'])for(const car of ['people','freight']){
    const results={gear:{drive:'speed'},yard:{civic:'glass'},shift:{operator:'ivo'}};
    const ctx={town:{car},results,convoyRules:2,watchReview:true,braced:true};
    const hike=play(pass,ctx);
    const walk=dirs=>hike.take(...Array.from(dirs.replaceAll(' ',''),d=>'walk-'+'NESW'.indexOf(d)));
    hike.take('plan','scope');
    walk('NNEESESSW EENNN');
    hike.take('brake','slip','back');
    walk('EESS');
    hike.take('advance');
    walk('NNE');
    hike.take('inner','inner','outer','outer','back');
    walk('SESEEW NSEEENN WNWWWEEEE');
    hike.take('advance');
    walk('NNN');
    hike.take('stamp-0','stamp-1','stamp-2','back');
    walk('EESEES ESNENN');
    hike.take('back');
    walk('WE');
    hike.take('advance',road,'file');
    assert.equal(hike.s.retries,0);
    results.pass=hike.s.result;
    assert.deepEqual(results.pass.discoveries,[0,1,2]);
    assert.equal(results.pass.bearings,9);

    const {s,take}=play(convoy,ctx);
    assert.equal(s.parts,4);
    take('weather','crosswind','hero-2','crank','hero-0','storm','hero-0','arc','on-0');
    take('armor','begin','hero-2','crank','hero-0','storm','hero-0','storm');
    take('rescue','begin');
    for(let i=0;i<2;i++)take('hero-2','crank','hero-3','blind','hero-3','blind','hero-1','sweep');
    take('hero-2','crank','read','begin','hero-2','crank','hero-0','storm','hero-0','storm');
    take('hero-1','pull','on-0','hero-2','crank','hero-3','call','report');
    assert.ok(s.result.crosswind&&s.result.treaty&&s.result.freed);
    assert.equal(s.result.incidents,0);
  }
});

test('Only attainable axle bonuses appear at the dock for each service',()=>{
  for(const run of [0,1,2]){
    const s={...trial.initial({town:{car:'people'}}),phase:'manifest',run};
    const valid=[],prefixes=[[]];
    for(const load of prefixes){
      if(load.length<4){
        for(let i=0;i<6;i++)if(!load.includes(i))prefixes.push([...load,i]);
      }else if(!issue({...s,load}))valid.push(load);
    }
    const totals=plans=>[...new Set(plans.map(load=>weight({...s,load}).front))].sort();
    assert.deepEqual(totals(valid),[[3,4,5],[3,4],[4]][run]);
    for(const load of prefixes){
      const plans=valid.filter(order=>load.every((id,i)=>order[i]===id));
      if(!plans.length||load.length===4)continue;
      const t={...s,load},v=trial.view(t,{}),weights=totals(plans);
      assert.deepEqual(ticketPlan(t).weights,weights);
      assert.equal(v.quote.includes('3 per axle +1 steam'),weights.includes(3));
      assert.equal(v.quote.includes('5 per axle +1 stop'),weights.includes(5));
      for(const i of [4,5]){
        assert.equal(v.quote.includes(manifest(t)[i][0]+' +1'),plans.some(p=>p.includes(i)));
      }
    }
  }
});

test('A capped freight preview lists only the extra steam the engine can hold',()=>{
  const ctx={town:{car:'freight'},kit:{standard:'rigging',gauge:true},results:{gear:{drive:'torque'},shift:{operator:'fen'}}};
  const {s,take}=play(trial,ctx);
  take('board','pick-1','pick-2');
  const dock=trial.view(s,ctx);
  assert.match(dock.quote,/Steam caps at 8/);
  assert.match(dock.hint,/3 per axle · Bread → \+1 steam/);
  assert.doesNotMatch(dock.hint,/Stone|\+2 steam/);
  take('pick-3','pick-4','run');
  assert.equal(s.steam,8);
});

test('All three sidings and every bonus ticket fit together without a safety stop',()=>{
  for(const road of ['gallery','shelf'])for(const car of ['people','freight'])for(const civic of ['glass','baths']){
    const ctx={town:{car},results:{pass:{road},yard:{civic},convoy:{freed:true}}};
    const {s,take}=play(trial,ctx);
    for(const run of s.runs){
      take('board');
      const tickets=run===1?[0,1,4,5]:[2,3,4,5];
      take(...tickets.map(n=>'pick-'+n),'run');
      while(s.phase==='drive'||s.phase==='fork'){
        if(s.phase==='fork'){
          if(run===0)assert.doesNotMatch(trial.view(s,ctx).body,/Ina/);
          take('spur');
        }
        else{
          const safe=trial.view(s,ctx).actions.find(a=>!a.disabled&&predict(s,a.id).safe);
          assert.ok(safe,'Safe choice on section '+s.section);
          take(safe.id);
        }
      }
      assert.equal(s.saves,0);
      take('record');
    }
    take('trigger','trigger','batch','adopt','ironfall','sign');
    assert.equal(s.result.siding,3);
    assert.ok(s.result.tickets.every(load=>load.includes(4)&&load.includes(5)));
  }
});

test('All four agreements remain reachable without a shipment for either first berth, hall or kit',()=>{
  for(const link of ['ironfall','larkspur'])for(const civic of ['glass','baths'])for(const standard of ['field','rigging','ward']){
    const ctx={kit:{standard},results:{yard:{civic},trial:{link}},support:{parts:0,guards:0,scouts:0}};
    const offices=new Set();
    for(let code=0;code<81;code++){
      const {s,take}=play(exchange,ctx);
      for(const bid of code.toString(3).padStart(4,'0')){
        take(bid==='2'?'town':'pick'+bid);
        if(exchange.view(s).actions[0].disabled)break;
        take(bid==='2'?'local':'send','next');
      }
      if(s.phase!=='agreement')continue;
      take('sign');
      offices.add(s.result.office);
    }
    assert.deepEqual(offices,new Set(['Ironfall workshop','Larkspur workshop','Shared dispatch office','Seasonal service']));
  }
});

test('The hot vent at Mirror Tarn can go quiet without paying warmth or returning to camp',()=>{
  const ctx={town:{car:'people'},results:{yard:{civic:'glass'}}};
  const {s,take}=play(pass,ctx);
  const walk=dirs=>take(...Array.from(dirs,d=>'walk-'+'NESW'.indexOf(d)));
  take('plan','scope');
  walk('NNEESESSWEENNN');
  take('brake','slip','back');
  walk('EESS');
  take('advance');
  walk('NNE');
  take('inner','inner','outer','outer','back');
  walk('SEE');
  const before=s.hp;
  assert.match(pass.view(s,ctx).quote,/Steam ahead/);
  take('wait');
  assert.match(pass.view(s,ctx).actions.find(a=>a.id==='walk-0').label,/Quiet vent/);
  walk('N');
  assert.equal(s.hp,before);
  assert.equal(s.retries,0);
});
