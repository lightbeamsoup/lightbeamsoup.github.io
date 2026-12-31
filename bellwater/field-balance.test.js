import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,elapse} from './campaign.js';
import {prepareBoard,work,plan,leave,step} from './board.js';
import {applicants,hire,register,crewPlan} from './company.js';
import {actions} from './wisp.js';
import {relics,blueprint} from './equipment.js';
import {trailGear} from './trail-orders.js';
import {routes} from './atlas.js';
import {searchOdds} from './field-summary.js';

const now=Date.UTC(2026,0,3,12),kinds=Object.keys(work),river='crewRiver';
// End-of-age fixtures deliberately assume all available hires, broad practice,
// every week's dedication, one bonus per route, and a fixed set of choices.
// Optimized setups swap equipment for every job and spend a neighborhood tip.
function model(age,tip=false){
  const s=fresh(now,4);
  s.almanac.zone='UTC';
  if(age){
    Object.assign(s,{wheel:'patch',ending:'keeper',machine:'saw',landing:'mill',orin:true,
      hauled:true,taught:true,second:true,power:true,tunnel:true,leader:'self',third:true});
    s.age.results={order:{},reedbank:{charter:'school'},forge:{masterwork:true},survey:{hamlet:true}};
    s.age.skills={mara:'arc',orin:'hook',pip:'track',tess:'start'};
    s.company.paths={mara:'trace',tess:'gauge',orin:'pontoon',pip:'post'};
    s.company.pairing={steel:'repair',wake:'rescue',lunch:'timber'};
    s.company.bonds={steel:63,wake:63,lunch:63};
    if(age===2){
      s.car='people';
      Object.assign(s.age.results,{seam:{},gear:{},apprentice:{},yard:{},pass:{},convoy:{}});
      s.company.pupil={mentor:'mara',stage:'signed'};
      s.company.pairing.relay='repair';s.company.bonds.relay=63;
    }
    for(const h of applicants(s))hire(s,h);
    for(const h of register(s))s.company.fields[h]=63;
    for(const r of routes)s.atlas.log[r.id]={choice:0,open:true,way:0};
  }
  prepareBoard(s,now);
  if(age){
    s.board.tip=tip;
    s.board.built={road:'merchants',garden:'flax',watch:'readers'};
    if(age===2){
      Object.assign(s.board.built,{wire:'loads',launch:'clinic',kite:'hoist'});
      s.board.patterns=['lamp','line','shield'];
    }
  }
  return s;
}
function midgame(){
  const s=model(0);
  Object.assign(s,{wheel:'patch',ending:'keeper',machine:'saw',landing:'mill',orin:true,hauled:true});
  s.age.results={order:{},reedbank:{charter:'school'}};
  s.age.skills={mara:'arc',orin:'guard',tess:'start'};
  s.company.paths={mara:'trace',orin:'pontoon'};
  s.company.fields={mara:17,tess:17,orin:8};
  s.company.bonds.steel=17;s.company.pairing.steel='repair';
  for(const h of applicants(s))hire(s,h);
  s.board.built.road='public';s.board.tool='line';
  s.atlas.log.ring={choice:0,open:true,way:0};
  return s;
}
function groups(names,n=4,head=[]){
  if(n===0)return [head];
  return names.flatMap((h,i)=>groups(names.slice(i+1),n-1,[...head,h]));
}
// Search comparison over every full four-member roster and every captain.
// Keep one support package fixed across teams for each kind of work.
function survey(s,optimize,score=searchOdds){
  const names=register(s);
  const layouts=groups(names).flatMap(g=>g.map(c=>[c,...g.filter(h=>h!==c)]));
  const lines=kinds.map(k=>{
    if(optimize){
      s.age.gear.standard=work[k][2];
      s.board.tool=work[k][3];
    }
    s.company.teams[river]=layouts[0];
    const p=plan(s,k,river,false,now);
    const support=p.factors.slice(1).reduce((v,[,n])=>v+n,0);
    return layouts.map(team=>{
      s.company.teams[river]=team;
      const v=crewPlan(s,river,k);
      return score(v.odds+support);
    });
  });
  const best=lines.map(row=>Math.max(...row));
  const totals=layouts.map((team,i)=>lines.reduce((n,row)=>n+row[i],0));
  const top=totals.indexOf(Math.max(...totals));
  const favorite=lines.map(row=>row[top]);
  const caps=lines.flat().filter(n=>n===95).length;
  return {count:layouts.length,capRate:Math.round(1000*caps/(layouts.length*6))/10,best,top:layouts[top],favorite,margin:best.reduce((sum,n,i)=>sum+n-favorite[i],0)/6};
}
const prior=points=>Math.min(95,points);
test('First outings keep their original odds. Founders, recruits and patrol have different strengths',()=>{
  const s=model(0);
  s.company.teams[river]=['mara','tess'];
  for(const h of ['mara','tess','patrol',river])for(const k of kinds){
    const p=plan(s,k,h,false,now);
    assert.equal(prior(p.points),p.odds);
    assert.ok(p.odds>=29&&p.odds<=70);
  }
  assert.equal(plan(s,'survey','mara',false,now).odds,63);
  assert.equal(plan(s,'survey','patrol',false,now).odds,39);
  hire(s,'rue');hire(s,'noll');
  s.company.teams[river]=['rue','noll'];
  assert.equal(plan(s,'timber',river,false,now).odds,48);
});
test('In a midgame landing town, choosing the right crew can still add ten points',t=>{
  const s=midgame(),early=survey(s,false,prior),current=survey(s,false);
  t.diagnostic('60 lineups · specialist advantage '+early.margin.toFixed(1)+' → '+current.margin.toFixed(1)+' percentage points');
  assert.equal(current.count,60);
  const gains=current.best.map((n,i)=>n-current.favorite[i]);
  assert.ok(gains.some(n=>n>=10));
  assert.ok(gains.filter(n=>n>0).length>=2);
  assert.ok(current.capRate<=early.capRate);
});
test('Over all four-seat lineups and captains, high investment leaves room for specialization',t=>{
  for(const age of [1,2])for(const opt of [false,true]){
    const s=model(age,opt);
    const earlier=survey(s,opt,prior),current=survey(s,opt);
    t.diagnostic('Age '+age+(opt?' optimized':' fixed issue')+' · '+current.count+' lineups · cap '+
      earlier.capRate+'% → '+current.capRate+'% · specialist advantage '+earlier.margin.toFixed(1)+' → '+
      current.margin.toFixed(1)+' pp');
    assert.equal(current.count,age===1?280:4004);
    assert.ok(current.capRate<earlier.capRate);
    assert.ok(current.capRate<10);
    assert.ok(current.margin>=4&&current.margin<=12);
    assert.ok(current.best.every(n=>n>60&&n<=95));
    if(opt){
      assert.ok(earlier.margin<1);
      assert.ok(current.best.some(n=>n===95));
    }
  }
});
test('Twenty members leave room for specialists at the end of Connection',t=>{
  // Hold the Industry support package fixed to isolate the six new members.
  for(const opt of [false,true]){
    const s=model(2,opt);
    Object.assign(s.age.results,{exchange:{},cJunction:{},cRide:{},cDesk:{},cSignature:{},cStation:{}});
    for(const h of applicants(s))hire(s,h);
    for(const h of register(s))s.company.fields[h]=63;
    const current=survey(s,opt);
    t.diagnostic('Age 3 '+(opt?'optimized':'fixed issue')+' · '+current.count+' lineups · '+current.capRate+
      '% reached 95% · specialists gained '+current.margin.toFixed(2)+' pp');
    assert.equal(current.count,19380);
    assert.ok(current.capRate<10);
    assert.ok(current.margin>=4&&current.margin<=12);
    assert.ok(current.best.every(n=>n>60&&n<=95));
  }
});
test('An optimized workshop keeps the last five percentage points for crew and town advantages',t=>{
  for(const age of [2,3]){
    const s=model(2,true);
    if(age===3)s.age.results.exchange={};
    for(const [key,r] of Object.entries(relics))Object.assign(s.age.results,{[r[2]]:{},[blueprint(key)]:{}});
    const names=register(s),layouts=groups(names).flatMap(g=>g.map(c=>[c,...g.filter(h=>h!==c)]));
    let caps=0,count=0;
    for(const k of kinds){
      s.age.gear.standard=work[k][2];
      s.board.tool=work[k][3];
      const methods=trailGear(k);
      s.works={built:['bench','ironfall'],methods,method:methods[0],shared:methods,ally:methods[1]};
      const home={...s,works:{...s.works,method:null,ally:null}};
      for(const team of layouts){
        s.company.teams[river]=team;
        const before=plan(home,k,river,false,now),after=plan(s,k,river,false,now);
        assert.equal(after.odds,Math.max(before.odds,Math.min(90,searchOdds(before.points+4))));
        if(after.odds===95)caps++;
        count++;
      }
    }
    t.diagnostic('Age '+age+' · '+count+' optimized searches with taught gear · '+(100*caps/count).toFixed(1)+'% reached 95%');
    assert.ok(caps/count<.1);
  }
});

test('A hundred Wisp runs cannot replace even one post-landing shift of regular production in either fixture',t=>{
  for(const age of [1,2]){
    const s=model(age);
    const stocks=t=>[t.flour,t.timber,t.ore];
    s.flour=s.timber=s.ore=0;
    const mill=structuredClone(s);
    for(let i=0;i<100;i++){
      assert.ok(leave(s,kinds[i%6],'mara',false,now));
      while(s.board.run){
        const choice=actions(s.board.run).find(o=>!o.disabled);
        assert.ok(step(s,choice.id,now));
      }
    }
    assert.deepEqual(stocks(s),[1,age===1?2:1,1]);
    elapse(mill,now+3600000);
    assert.deepEqual(stocks(mill),[1,3,2]);
    elapse(mill,now+12*3600000);
    t.diagnostic('Age '+age+' flour/timber/ore after 100 trails '+stocks(s).join('/')+' · twelve shifts '+stocks(mill).join('/'));
    assert.ok(stocks(mill).every((n,i)=>n>stocks(s)[i]));
  }
});
