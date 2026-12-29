import test from 'node:test';
import assert from 'node:assert/strict';
import {council,readShipping,councilAdvance,councilNews,councilOrders,setCouncilOrder} from './council.js';
import {rescue,hands,cases} from './council-halls.js';

const trip=(i,facts={})=>{
  const ep=council[i],ctx={town:{borough:{berth:'joint'}},facts,cart:'none'};
  const save=structuredClone(ctx),t=ep.initial(ctx);
  const view=()=>ep.view(t,ctx);
  const take=steps=>{
    for(const id of steps.split(' ').filter(Boolean)){
      const prev=structuredClone(t),v=view();
      assert.deepEqual(t,prev);
      assert.ok(v.title&&v.body);
      assert.doesNotMatch(JSON.stringify(v),/undefined|NaN/);
      const keys=v.actions.map(a=>a.id);
      assert.equal(new Set(keys).size,keys.length);
      for(const hot of v.spots||[]){
        assert.ok(hot.x>=0&&hot.x<=384&&hot.y>=0&&hot.y<=180);
        assert.ok(v.actions.some(a=>a.id===hot.id&&!a.disabled));
      }
      assert.ok(v.actions.some(a=>a.id===id&&!a.disabled),ep.id+' wants '+id+' in '+keys);
      ep.act(t,id,ctx);
      assert.deepEqual(JSON.parse(JSON.stringify(t)),t);
      assert.deepEqual(save,ctx);
    }
  };
  const finish=()=>{
    assert.ok(t.done,ep.id);
    const {summary,...r}=ep.result(t,ctx);
    assert.ok(summary.length);
    assert.ok(Object.keys(r).every(k=>k.startsWith('council')));
    assert.ok(Object.values(r).every(k=>['boolean','number','string'].includes(typeof k)));
    Object.assign(facts,r);
    return r;
  };
  return {take,t,view,finish};
};

test('the two timetables and opposite pilot, nursery, shop and treaty histories resolve',()=>{
  for(const freight of [false,true]){
    const f={train:freight?'freight':'people'};
    const two=freight?'load1 load2 load3 change load0 load4 sail':'load1 load2 change load0 load3 load4 sail';
    const paths=[
      'node2 node3 node4 node6 return node4 node3 node1 node0 '+(freight?'grove':'school'),
      (freight?'coast light ':'')+'s1 s0 s2 s1 s0 s1 '+(freight?'skiff':'tug'),
      'cut0 cut2 '+(freight?'':'weight float ')+'ferry cut1 publish '+(freight?'island':'quay'),
      (freight?'raw ':'')+'mold0 mold0 mold1 cast mold0 mold1 mold1 cast mold0 mold1 cast right lower '+(freight?'forge':'inspect'),
      (freight?'reverse ':'')+'line0 line2 line1 line3 again walk0 line3 line2 line1 line0 '+(freight?'cable':'tour'),
      'load0 load2 change load1 load3 load4 sail '+(freight?'':'jack pin ')+two+(freight?' class':' clinic'),
      'give0 give1 give2 give3 '+(freight?'close3 give4 watch':'close0 give4 open'),
      (freight?'Tavi Kip':'Wren Leni')+' delegate delegate delegate delegate '+(freight?'host1':'host0')
    ];
    paths.forEach((p,i)=>{const j=trip(i,f);j.take(p);j.finish()});
    assert.equal(f.councilHost,freight?'Kip':'Wren');
    assert.equal(f.councilSales,Number(freight));
    assert.equal(f.councilAccord,freight?'watch':'open');
    assert.equal(f.councilDelegated,4);
  }
});

test('unsafe instructions receive a reason, can be changed and never brick a day',()=>{
  const a=trip(0);
  a.take('node2');
  assert.ok(a.view().actions.find(v=>v.id==='node0').disabled);
  const b=trip(1);
  b.take('bell coast light s0 s2');
  assert.equal(b.t.round,0);assert.match(b.view().quote,/blind/);
  b.take('s1 recall s1 s0');assert.equal(b.t.round,1);
  const c=trip(2);
  c.take('cut1 ferry');
  assert.match(c.view().actions.find(v=>v.id==='cut0').detail,/source/);
  c.take('replant');assert.equal(c.t.pulled,0);
  const d=trip(3);
  d.take('raw');
  assert.match(d.view().quote,/withdraws/);
  const e=trip(4);
  e.take('echo reverse walk2 walk3');
  assert.match(e.view().quote,/closed/);
  e.take('reset line0');
  assert.equal(e.t.bell,2);
  const g=trip(5);
  g.take('load0');
  assert.match(g.view().actions.find(v=>v.id==='load1').detail,/passengers/);
  g.take('change');
  assert.match(g.view().actions.find(v=>v.id==='load2').detail,/lifting/);
});

test('every combination of earlier votes can displace either council office and still settle',()=>{
  for(let mask=0;mask<16;mask++)for(const closed of [0,3]){
    const j=trip(6,{councilSite:mask&1?'island':'quay',councilShop:mask&2?'forge':'inspect',
      councilSchool:mask&4?'tour':'cable',councilBerth:mask&8?'clinic':'class'});
    j.take('give0 give1 give2 give3 close'+closed+' clear');
    // Use the teacher's or nurse's witness as the free seat and move
    // any displaced promises along the ring of offices.
    const plan=closed===0?'give1 give3 give2 give4':'give0 give1 give2 give4';
    j.take(mask&8?(closed===0?'give4 give1 give2 give3':'give4 give1 give0 give2'):plan);
    j.take('watch');assert.equal(j.finish().councilAccord,'watch');
  }
});

test('direct rescue orders require both missing skills. Delegation resolves the same four calls',()=>{
  const j=trip(7);
  j.take('Wren Leni west0 light brake');
  assert.equal(j.t.turn,0);
  j.take('pilot');assert.equal(j.t.turn,1);
  j.take('west1 go delegate delegate host1');
  assert.equal(j.finish().councilDelegated,2);
  for(const captain of hands.slice(0,2))for(const mate of hands.slice(2)){
    for(let n=0;n<4;n++){
      const receipt=rescue({councilHost:captain.name,councilOther:mate.name},n);
      for(const k of [captain.name,mate.name,cases(n)[0],cases(n)[2]])assert.ok(receipt.includes(k));
    }
  }
});

function town(){
  return {age:{results:{cJunction:{},cCouncilCargo:{}}},borough:{accords:{tide:'freight',ironfall:'gear'}},
    landing:'mill',car:'people',third:true,flour:15,timber:2,ore:0};
}
test('a dispatch must be ordered, obeys caps and reserves, stops at three, and never reruns on a replay',()=>{
  const s=town(),r=s.age.results;
  assert.equal(councilAdvance(s,'cJunction'),'');
  assert.equal(s.flour,15);
  assert.equal(setCouncilOrder(s,'ironfall'),false);
  assert.equal(setCouncilOrder(s,'tide'),true);
  assert.match(councilOrders(s).policies.find(p=>p.id==='tide').detail,/3 flour for 2 timber/);
  r.cCount={};
  assert.match(councilAdvance(s,'cCount'),/sent 3/);
  assert.equal(councilAdvance(s,'cCount'),'');
  assert.equal(s.flour,12);
  assert.equal(s.timber,4);
  s.timber=47;
  r.cRidgeTwo={};
  assert.match(councilAdvance(s,'cRidgeTwo'),/Held/);
  assert.equal(s.age.shipping.left,2);
  assert.equal(s.flour,12);
  s.flour=5;s.timber=4;
  assert.equal(setCouncilOrder(s,'run'),false);
  s.flour=9;
  assert.ok(setCouncilOrder(s,'run'));
  r.cRidgeMore={};
  assert.match(councilAdvance(s,'cRidgeMore'),/sent 3/);
  assert.equal(s.age.shipping.policy,'pause');
  assert.equal(s.flour,3);
  assert.equal(setCouncilOrder(s,'run'),false);
  assert.equal(s.timber,8);
});
test('shipping sanitizes malformed policies, can be replaced and respects trained rescue chapters',()=>{
  const s=town(),r=s.age.results;
  assert.deepEqual(readShipping({policy:'run',left:3,turn:13}),{policy:'pause',left:0,turn:1,last:''});
  assert.equal(readShipping({policy:'post',left:500}).policy,'pause');
  delete r.cCouncilCargo;
  assert.equal(setCouncilOrder(s,'post'),false);
  r.cCouncilCargo={};
  assert.equal(setCouncilOrder(s,'relief'),false);
  assert.ok(setCouncilOrder(s,'tide'));
  assert.ok(setCouncilOrder(s,'post'));
  const first=councilNews(s);
  assert.ok(setCouncilOrder(s,'run'));
  assert.notDeepEqual(councilNews(s),first);
  r.cCouncilWatch={councilHost:'Tavi',councilOther:'Kip'};
  assert.ok(setCouncilOrder(s,'relief'));
  assert.ok(setCouncilOrder(s,'run'));
  assert.match(s.age.shipping.last,/Tavi/);
  assert.ok(setCouncilOrder(s,'pause'));
  assert.equal(setCouncilOrder(s,'run'),false);
  assert.equal(s.flour,15);
  assert.equal(s.timber,2);
});

test('all three lock flights balance, both crane variants sort, invoices spend only borrowed stock',()=>{
  for(const keeper of ['dock','mill']){
    const f={councilHost:'Kip'};
    const locks=trip(8,f);
    locks.take('gate01 back gate01 gate12 gate20 gate12 gate01 gate12 gate20 next gate01 gate12 gate20 gate12 gate20 gate12 gate01 gate12 gate20 next gate03 gate31 gate03 gate32 gate03 '+keeper);
    assert.equal(locks.finish().councilGates,21);
    const harbor=trip(9,f);
    assert.equal(harbor.t.stacks.length,keeper==='dock'?5:4);
    harbor.take('bay0 bay0 bay0 bay3 bay2 bay0 bay1 bay2 bay3 bay1 next bay0 bay3 bay1 bay0 bay1 bay3 bay1 bay3 bay0 bay1 bay0 bay1 bay2 bay0 bay2 bay0 bay2 bay1 bay0 bay2 bay3 bay2 bay3 bay0 bay3 bay2 books');
    assert.equal(harbor.finish().councilCrane,'books');
    const ledger=trip(10,f);
    ledger.take('note5 note5 note5');
    assert.match(ledger.view().hint,/Reopen/);
    ledger.take('reset note0 note2 note2 note5 next note1 note2 '+(keeper==='mill'?'':'note2 note3 ')+'note3 next note0 note0 note0 note2 note2 note2 factors');
    assert.equal(ledger.finish().councilTrades,keeper==='mill'?13:15);
  }
});

test('each combination of crane and exchange delegates can staff the final roster',()=>{
  for(const lease of ['books','copper'])for(const seal of ['learners','factors']){
    const f={councilCrane:lease,councilSeal:seal};
    const j=trip(11,f);
    j.take('post1 back post0 post3 post2 post1 post3 post0 next post0 post1 post3 post2 post2 post1 next');
    const solution=lease==='books'?(seal==='learners'?'032012':'021312'):(seal==='learners'?'032310':'031312');
    j.take([...solution].map(i=>'post'+i).join(' ')+' ward');
    assert.equal(j.finish().councilService,'ward');
  }
});

test('the selected civic charter is opt-in, capped at three, and does not produce stock',()=>{
  for(const service of ['library','ward']){
    const s=town();
    assert.equal(setCouncilOrder(s,'civic'),false);
    s.age.results.cCouncilExchange={councilService:service};
    assert.equal(setCouncilOrder(s,'run'),false);
    assert.ok(setCouncilOrder(s,'civic'));
    for(let i=0;i<3;i++){
      assert.ok(setCouncilOrder(s,'run'));
      assert.match(s.age.shipping.last,service==='library'?/copybook/:/nurse/);
    }
    assert.equal(setCouncilOrder(s,'run'),false);
    assert.equal(s.flour,15);
    assert.equal(s.timber,2);
  }
});
