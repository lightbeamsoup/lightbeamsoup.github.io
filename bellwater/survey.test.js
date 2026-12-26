import test from 'node:test';
import assert from 'node:assert/strict';
import {episode} from './survey.js';
import {trail,beam,nextMirror,launch,row,remaining,battle,strike,posts,signal,possibilities} from './survey-field.js';

const {initial,act,view}=episode;
function play(s,id,ctx){
  const v=view(s,ctx);
  assert.ok(v.title.length<=26&&v.place.length<=22&&v.kicker.length<=32);
  assert.ok(v.body.length<=(v.actions.length>2?90:125),v.body);
  assert.ok(v.quote.length<=106,v.quote);
  assert.ok(v.actions.length<=4);
  for(const a of v.actions){
    assert.ok(a.label.length<=28,a.label);
    assert.ok(a.detail.length<=(v.actions.length<=2?48:v.actions.length===3?34:0),a.detail);
  }
  assert.ok([...v.actions,...v.spots].some(a=>a.id===id&&!a.disabled),s.phase+' · '+id);
  const before=JSON.parse(JSON.stringify(s));
  act(s,'invalid',ctx);
  assert.deepEqual(s,before);
  act(s,id,ctx);
}

function routeCommand(s,ctx,{route,pack,explore,both}){
  const v=view(s,ctx);
  const enabled=id=>v.actions.some(a=>a.id===id&&!a.disabled);
  const first=(...ids)=>ids.find(enabled);
  switch(s.phase){
    case 'choose':return route;
    case 'pack':return s.routes.length?'mirror':pack;
    case 'trail':return enabled('map')?'map':s.marker!=null?'m'+s.marker:'safe';
    case 'map':return explore?first('glass','harbor','village','watch','plot'):first('harbor','glass','watch','plot');
    case 'glass':case 'harbor':case 'watch':return (explore&&v.spots[0]?.id)||v.actions[0].id;
    case 'rescue':{
      if(enabled('leave'))return 'leave';
      const {boat,armed,people}=s.pier;
      const choices=people.map((_,i)=>i).filter(i=>people[i]).sort((a,b)=>Math.abs(boat-a)-Math.abs(boat-b));
      if(armed)return 'b'+choices.at(-1);
      return explore&&first('ward','line')||'b'+choices[0];
    }
    case 'relay':return s.lit.length>=(explore?2:1)?'record':s.align!=null?'r'+s.align:'angle';
    case 'battle':return explore?first('listen','arc','guard','bolt'):first('listen','team','bolt');
    case 'village':return enabled('ink')?'ink':'door'+[0,2,1][s.mail];
    case 'plot':return first('finish','sample');
    case 'report':return both&&enabled('other')?'other':'send';
  }
}
function run(ctx,options){
  const context=structuredClone(ctx);
  const s=initial(ctx),history=[];
  while(!s.done){
    const id=routeCommand(s,ctx,options);
    play(s,id,ctx);
    history.push(id);
    assert.ok(history.length<300,'Survey stalled in '+s.phase);
  }
  const replay=initial(ctx);
  for(const id of JSON.parse(JSON.stringify(history)))act(replay,id,ctx);
  assert.deepEqual(s,replay);
  act(s,'send',ctx);
  assert.deepEqual(s,replay);
  assert.deepEqual(ctx,context);
  return s;
}

for(const route of ['road','ridge']){
  test(route+' can be filed with either tool, in either order, with or without the hamlet',()=>{
    for(const pack of ['line','mirror'])for(const explore of [true,false])for(const tool of [null,'lens','brace']){
      const ctx=tool?{results:{forge:{tool}},crew:{pip:{level:3},mara:{skill:'arc'},orin:{skill:'hook'}}}:{};
      const {result,flags,lit}=run(ctx,{route,pack,explore});
      assert.deepEqual(flags,posts({route}));
      assert.equal(lit.length,explore?2:1);
      assert.equal(result.route,route);
      assert.equal(result.relic,pack);
      assert.equal(result.both,false);
      assert.equal(result.ring,explore);
      assert.equal(result.hamlet,explore);
      assert.ok(result.summary.length<110);
    }
  });
  test(route+' second journey keeps both charts, tools and the mail route',()=>{
    const {result}=run({},{route,pack:'line',explore:true,both:true});
    assert.equal(result.both,true);
    assert.equal(result.route,route);
    assert.deepEqual(result.routes.map(r=>r.relic),['line','mirror']);
    assert.deepEqual(result.routes.map(r=>r.route).sort(),['ridge','road']);
    assert.equal(result.hamlet,true);
  });
  test(route+' undo restores weather and cord. A wet line still reaches the crossing',()=>{
    const s=initial();
    play(s,route);play(s,'line');
    const prices=()=>view(s).spots.map(a=>a.label);
    const first=prices();
    play(s,view(s).spots[0].id);
    play(s,'undo');
    assert.deepEqual(prices(),first);
    const start=trail(s).at;
    for(let i=0;i<13;i++){
      play(s,view(s).spots[0].id);
      play(s,'m'+start);
    }
    assert.ok(trail(s).left<0);
    for(let n=0;n<60&&s.phase==='trail';n++)play(s,routeCommand(s,{},{}));
    assert.equal(s.phase,'map');
    assert.equal(s.fulfilled.includes('trail'),false);
  });
  test(route+' useful turns recover both plates from scattered mirror orientations',()=>{
    const mirrors=beam({route,flip:[]}).mirrors;
    for(let n=0;n<128;n++){
      const s={route,flip:mirrors.filter((_,i)=>((n*6719)>>>i)&1),lit:[]};
      for(let count=0;count<32;count++){
        const b=beam(s),plate=b.path.at(-1);
        if(b.plates.includes(plate)&&!s.lit.includes(plate))s.lit.push(plate);
        if(s.lit.length===2)break;
        const i=nextMirror(s);
        assert.ok(mirrors.includes(i));
        s.flip=s.flip.includes(i)?s.flip.filter(x=>x!==i):[...s.flip,i];
      }
      assert.equal(s.lit.length,2);
    }
  });
  test(route+' every nonzero reading narrows the field and preserves the correct post',()=>{
    const s={route,flags:[],echoes:[]};
    while(s.flags.length<3){
      const choices=possibilities(s);
      const target=posts(s)[s.flags.length];
      assert.ok(choices.includes(target));
      signal(s,choices[0]);
      if(choices[0]!==target)assert.ok(possibilities(s).length<choices.length);
    }
  });
}

test('The nets always save passengers, even after a broken railing',()=>{
  const s={route:'road',fulfilled:[]};
  launch(s);
  row(s,'line');row(s,'b3');
  assert.equal(s.pier.people[3],2);
  assert.equal(s.pier.boat,0);
  for(let n=0;n<30&&remaining(s);n++)row(s,'b'+s.pier.people.findIndex(x=>x>0));
  assert.equal(remaining(s),0);
  assert.ok(s.pier.broken.length);
});
test('Equipment, specialties and the second plate change the defense',()=>{
  const s={route:'ridge',pack:'mirror',tool:'lens',fulfilled:['rail'],lit:[0,27],mara:'mend',orin:'guard'};
  battle(s);
  assert.equal(s.fight.pulse,4);
  assert.equal(s.fight.repair,2);
  strike(s,'v2');strike(s,'flare');
  assert.equal(s.fight.turn,0);
  strike(s,'bolt');strike(s,'guard');
  assert.equal(s.fight.hp,26);
  assert.equal(s.fight.guard,1);
  assert.equal(s.fight.vanes[2].hp,20);
  strike(s,'bolt');strike(s,'mend');
  assert.equal(s.fight.repair,1);
  assert.ok(s.fight.hp>0&&s.fight.hp<=26);
});
