import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,move,elapse} from './campaign.js';
import {equip,signature,outfit,blueprint,issued,receive,relics,standards,supplies} from './equipment.js';
import {projects,preview,shipmentRate,route,chapterReady,delivery,ageComplete,progress,nextOrder} from './industry.js';
import {dedications} from './bells.js';
import {lessonsById} from './keepsakes.js';
import {episode as exchange} from './exchange.js';
import {stats,fieldKit,roster} from './guild.js';

function ready(car='people',machine='saw'){
  const s=fresh(0,81);
  for(const cmd of ['patch','loaves','keeper',machine,'work','mill','teach','cast','haul','send-orin','power','ring',car]){
    assert.ok(move(s,cmd,0),cmd);
  }
  return s;
}
function add(s,key,result={}){
  s.age.results[key]=result;
  receive(s,key);
}
function give(s,item){add(s,relics[item][2])}
const kinds=Object.keys(supplies);
const commands=(m,s,ctx,...orders)=>{
  for(const cmd of orders){
    const v=m.view(s,ctx);
    assert.ok(v.actions.some(a=>a.id===cmd&&!a.disabled),cmd);
    m.act(s,cmd,ctx);
  }
};
test('No route bypasses the first train, its predecessor or a bell dedication',()=>{
  const town=ready();
  assert.equal(nextOrder(fresh()),null);
  assert.equal(chapterReady(fresh(),'firstBell'),false);
  for(const [i,id] of route.entries()){
    assert.equal(nextOrder(town),id);
    assert.equal(chapterReady(town,id),true);
    if(i+1<route.length)assert.equal(chapterReady(town,route[i+1]),false);
    assert.equal(ageComplete(town),id==='exchange');
    add(town,id);
  }
  assert.deepEqual(progress(town),[3,3,3]);assert.equal(nextOrder(town),undefined);
});
test('The first signature always stays equipped until explicitly swapped, in both acquisition orders',()=>{
  for(const [id,[owner]] of Object.entries(relics)){
    const s=ready();
    const other=Object.keys(relics).find(k=>k!==id&&relics[k][0]===owner);
    assert.equal(equip(s,id),false);
    give(s,id);assert.equal(signature(s,owner),id);
    give(s,other);assert.equal(signature(s,owner),id);
    assert.ok(equip(s,other));
    assert.equal(outfit(s)[id],false);assert.equal(outfit(s)[other],true);
    assert.ok(issued(s,id));assert.ok(equip(s,id));
    assert.equal(equip(s,'issue-'+id),false);
  }
});
test('Standards and signature sidegrades apply to subsequent real-time battles',()=>{
  const s=ready();
  for(const id of Object.keys(relics))give(s,id);
  const prior=fieldKit(s);
  for(const key of ['gauge','reed','hook','ward'])assert.ok(equip(s,key));
  const a=stats(prior),b=stats(fieldKit(s));
  assert.deepEqual([b.arc-a.arc,b.mend-a.mend,b.delay-a.delay,b.hook-a.hook,b.guard-a.guard,b.work-a.work],[1,-1,5,-1,5,20]);
  assert.equal(fieldKit(s).lining,false);
  assert.ok(equip(s,'lining'));assert.equal(stats(fieldKit(s)).work,0);
});
test('Every copied pattern is attainable without a mentor and gives the advertised support with the original stowed',()=>{
  for(const [key,[owner,,,,,,bonus]] of Object.entries(relics)){
    const s=ready(),id=blueprint(key),module=lessonsById[id];
    give(s,key);
    const ctx={crew:roster(s)};
    let completed=false;
    for(let i=0;i<27;i++){
      const t=module.initial(ctx);
      commands(module,t,ctx,'begin');
      for(let j=0;j<3;j++)for(let n=0;n<Math.floor(i/3**j)%3;n++)commands(module,t,ctx,'part'+j);
      if(module.view(t,ctx).actions.some(a=>a.id==='teach')){
        commands(module,t,ctx,'teach');assert.ok(t.done);add(s,id,t.result);completed=true;
      }else{
        commands(module,t,ctx,'hint');assert.match(t.note,/Try/);
      }
    }
    assert.ok(completed);
    const other=Object.keys(relics).find(k=>k!==key&&relics[k][0]===owner);
    give(s,other);equip(s,other);
    assert.equal(outfit(s)[key],false);
    assert.equal(preview(s,'kiln').support[bonus],1);
    assert.ok(equip(s,'stow'));assert.equal(preview(s,'kiln').support[bonus],0);
  }
});
test('Each permanent dedication can be reviewed, changed before ringing, and only buffs its phase',()=>{
  for(const [i,p] of projects.entries())for(const k of kinds){
    const s=ready(),m=dedications[p.bell],ctx={town:s,results:{}},t=m.initial(ctx);
    const first=structuredClone(s);
    commands(m,t,ctx,'listen','parts','back',k,'ring');
    assert.equal(t.result.choice,k);assert.deepEqual(s,first);
    add(s,p.bell,t.result);
    for(const [j,g] of projects.entries())for(const [step,id] of g.ids.entries()){
      assert.equal(preview(s,id).support[k],(j===3?3:step)===i?1:0);
    }
  }
});
test('Production combinations reach their caps, retain guard provisions, and preserve a pending order',()=>{
  for(const wheel of ['oak','patch'])for(const machine of ['saw','winch'])for(const landing of ['mill','quay'])for(const charter of ['school','orchard','freight']){
    const s=ready('people',machine);Object.assign(s,{wheel,landing,flour:3,timber:0,ore:0});
    add(s,'gear',{drive:'speed'});add(s,'reedbank',{charter});
    for(let i=0;i<168;i++){
      elapse(s,s.at+3600000);
      assert.ok(s.flour>=3);assert.ok(s.timber>=Math.min(48,2*(i+1)));
    }
    assert.deepEqual([s.flour,s.timber,s.ore],[24,48,24]);assert.equal(nextOrder(s),'firstBell');
  }
});
test('Delivery costs, discounts and return train goods never create a paid supply loop',()=>{
  for(const car of ['people','freight']){
    const s=ready(car);
    Object.assign(s,{timber:16,flour:10,ore:10});
    const prices={
      kiln:{parts:4,guards:4,scouts:8},
      apprentice:{parts:4,guards:5,scouts:10},
      trial:{parts:5,guards:5,scouts:12},
      exchange:{parts:5,guards:5,scouts:10}
    };
    for(const id of Object.keys(prices)){
      for(const key of kinds){
        const offer=preview(s,id,key);
        assert.equal(offer.cost,prices[id][key]);
        assert.ok(offer.ok);
        const copy=structuredClone(s);
        copy[offer.stock]-=offer.cost;
        delivery(copy,id);
        assert.equal(copy.ore+copy.timber+copy.flour,37-offer.cost);
      }
      add(s,({kiln:'gear',apprentice:'shift',trial:'trial',exchange:'exchange'})[id]);
    }
  }
});
test('Across all nine commissions, specializing strains a full store but mixed shipments fit without a single shift',()=>{
  const s=ready(),total={parts:0,guards:0,scouts:0},mixed={parts:0,guards:0,scouts:0};
  const caps={parts:24,guards:24,scouts:48};
  const {ore,flour,timber}=Object.assign(s,{ore:24,flour:24,timber:48});
  let paid=0;
  for(const {bell,ids} of projects.slice(0,3)){
    add(s,bell,{choice:'parts'});
    for(const [i,id] of ids.entries()){
      const chosen=kinds[paid%kinds.length];
      for(const key of kinds){
        const offer=preview(s,id,key),rate=shipmentRate(s,id,key);
        assert.deepEqual(shipmentRate(s,null,key),rate);
        assert.equal(offer.cost,i===0?0:rate.base-rate.discount);
        assert.ok(offer.ok);
        total[key]+=offer.cost;
        if(key===chosen)mixed[key]+=offer.cost;
      }
      if(i)paid++;
      add(s,id);
      for(const key of kinds)assert.equal(preview(s,id,key).cost,0);
    }
  }
  assert.equal(paid,6);
  assert.deepEqual(total,{parts:26,guards:28,scouts:60});
  for(const key of kinds){
    assert.ok(total[key]>caps[key]);
    assert.ok(mixed[key]>0&&mixed[key]<caps[key]);
  }
  assert.deepEqual([s.ore,s.flour,s.timber],[ore,flour,timber]);
});
test('All 81 combinations of founding promises and every pattern allow a free, bounded deployment',()=>{
  let cases=0;
  for(let i=0;i<81;i++){
    const s=ready();
    s.flour=s.timber=s.ore=0;
    for(const [j,p] of projects.entries())add(s,p.bell,{choice:kinds[Math.floor(i/3**j)%3]});
    for(const key of Object.keys(relics)){
      give(s,key);add(s,blueprint(key));
      for(const standard of Object.keys(standards)){
        assert.ok(equip(s,'issue-'+key));assert.ok(equip(s,standard));
        for(const id of projects.flatMap(p=>p.ids)){
          const plain=preview(s,id);
          assert.ok(plain.ok&&plain.cost===0);
          for(const k of kinds){
            const a=preview(s,id,k);
            const units=Object.values(a.support);
            assert.ok(units.every(n=>n>=0&&n<=2));assert.ok(units.reduce((m,n)=>m+n)<=3);
            assert.equal(a.ok,!a.full&&a.cost===0);
            cases++;
          }
        }
      }
    }
  }
  assert.equal(cases,58320);
});
test('Either partner can lead to a joint dispatch office or a specialist workshop',()=>{
  for(const link of ['ironfall','larkspur'])for(const kind of kinds){
    const s=ready();add(s,'trial',{link});add(s,'lineBell',{choice:kind});
    const ctx={...preview(s,'exchange'),results:s.age.results};
    const offices=new Set();
    for(let mask=0;mask<16;mask++){
      const t=exchange.initial(ctx);
      for(let i=0;i<4;i++){
        const j=mask>>i&1;
        commands(exchange,t,ctx,'pick'+j);
        if(exchange.view(t,ctx).actions[0].disabled)commands(exchange,t,ctx,'back','pick'+(1-j));
        commands(exchange,t,ctx,'send');
        commands(exchange,t,ctx,'next');
      }
      commands(exchange,t,ctx,'sign');offices.add(t.result.office);
      assert.ok(Object.values(t.stock).every(n=>n>=0));
      assert.equal(t.result.notes.length,4);
    }
    assert.ok(offices.has('Shared dispatch office'));assert.ok(offices.has('Ironfall workshop'));assert.ok(offices.has('Larkspur workshop'));
  }
});
test('Local service preserves supplies and the free trip. A seasonal agreement is a deliberate choice',()=>{
  for(const link of ['ironfall','larkspur']){
    const s=ready();add(s,'trial',{link});add(s,'lineBell',{choice:'guards'});
    const ctx={...preview(s,'exchange'),results:s.age.results};
    const t=exchange.initial(ctx),start=structuredClone(t);
    commands(exchange,t,ctx,'town','back');
    assert.deepEqual(t,start);
    for(let day=0;day<4;day++)commands(exchange,t,ctx,'town','local','next');
    assert.equal(t.pass,true);
    assert.deepEqual(t.stock,start.stock);
    commands(exchange,t,ctx,'restart');
    assert.deepEqual(t,start);
    commands(exchange,t,ctx,'town','local','next','pick'+t.partner,'send','next');
    assert.deepEqual(t.stock,start.stock);
    assert.equal(t.pass,false);
    commands(exchange,t,ctx,'town','local','next','town','local','next','sign');
    assert.equal(t.result.office,'Seasonal service');
    assert.deepEqual(t.result.local,[0,2,3]);
    assert.equal(t.result.notes[3].length,3);
  }
});
