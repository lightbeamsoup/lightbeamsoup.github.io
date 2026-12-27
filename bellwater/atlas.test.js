import test from 'node:test';
import assert from 'node:assert/strict';
import {
  valley,routes,locations,visit,atlasFinds,atlasBonus,readAtlas,
  exploreCredit,inspect,trace,sendAtlas,settleAtlas
} from './atlas.js';
import {atlasPages} from './atlas-ui.js';

const fresh=(seed=123)=>({seed,atlas:readAtlas(),board:{},age:{results:{}}});
const reload=s=>{s.atlas=readAtlas(JSON.parse(JSON.stringify(s.atlas)))};
const player={id:'orin',name:'Orin',odds:100};
test('1,000 town seeds keep a stable map, river landmarks and separate touch targets',()=>{
  const seen=new Set();
  for(let seed=0;seed<1000;seed++){
    const l=valley(seed);
    assert.deepEqual(l,valley(seed));
    seen.add(l.variant);
    assert.equal(l.sites.chain[0],l.bends[4]);
    assert.equal(l.sites.span[0],l.bends[2]);
    const points=Object.values(l.sites);
    for(const [x,y] of points){
      assert.ok(x>=24&&x<=360&&y>=22&&y<=158);
      for(const [u,v] of points)if(u!==x||v!==y)assert.ok(Math.abs(x-u)>49||Math.abs(y-v)>42);
    }
  }
  assert.equal(seen.size,3);
});
test('Wisp marks a shortcut once. Story progress can find each lead independently',()=>{
  const s=fresh();
  assert.deepEqual(locations(s).filter(r=>r.known).map(r=>r.page),['ring']);
  assert.equal(inspect(s,'seam',0),false);
  for(const r of routes){
    assert.ok(exploreCredit(s,r.kind));
    assert.equal(exploreCredit(s,r.kind),null);
    reload(s);
    assert.ok(visit(s,r.id).ways.every(w=>w.via));
    assert.equal(visit(s,r.again),null);
  }
  assert.equal(atlasFinds(s).length,0);
  assert.equal(exploreCredit(s,'bogus'),null);
  const late={...fresh(),ending:'lamp',landing:'quay',machine:'saw',hauled:true,tunnel:true};
  assert.ok(locations(late).every(r=>r.known));
});
test('Conditions reverse the open path. Equipment, finding both clues or returning later opens the alternative',()=>{
  const s=fresh(),id='ring';
  const way=visit(s,id,'sun').ways.findIndex(w=>w.via);
  assert.equal(visit(s,id,'rain').ways[way].via,null);
  assert.ok(inspect(s,id,way));
  assert.equal(sendAtlas(s,id,player),false);
  assert.equal(trace(s,id,'rain'),false);
  s.board.tool='lamp';
  assert.ok(trace(s,id,'rain'));
  reload(s);
  assert.equal(settleAtlas(s,id,1-way),false);
  assert.ok(inspect(s,id,1-way));
  assert.ok(settleAtlas(s,id,1-way));
  assert.equal(atlasFinds(s)[0],id);
});
test('Both approaches and all twelve investigations survive save/load and only award one field credit per find',()=>{
  for(const choice of [0,1]){
    const s=fresh();
    let calls=0;
    const field=(town,id,kind,found)=>{calls++;assert.equal(id,null);assert.ok(found)};
    for(const r of routes){
      exploreCredit(s,r.kind);
      assert.ok(inspect(s,r.id,choice));
      assert.ok(trace(s,r.id));
      reload(s);
      assert.ok(settleAtlas(s,r.id,choice,field));
      assert.ok(atlasBonus(s,choice?r.next:r.kind));
      reload(s);
      assert.equal(settleAtlas(s,r.id,1-choice,field),false);
      assert.equal(visit(s,r.again),null);
    }
    assert.equal(calls,6);
    s.car='people';
    for(const r of routes){
      const id=r.again;
      assert.equal(visit(s,id).prior,choice);
      assert.ok(inspect(s,id,0));
      assert.ok(inspect(s,id,1));
      reload(s);
      assert.ok(settleAtlas(s,id,1-choice,field));
      assert.ok(atlasBonus(s,choice?r.kind:r.next));
      assert.equal(settleAtlas(s,id,choice,field),false);
    }
    assert.equal(calls,12);
    reload(s);
    assert.equal(atlasFinds(s).length,12);
    assert.ok(locations(s).every(r=>r.done));
    assert.ok(JSON.stringify(s.atlas).length<2000);
  }
});
test('A search is stable across reloads. A missed search gives the player the lead. The player still makes permanent decisions',()=>{
  for(const odds of [0,100]){
    const s=fresh();
    assert.ok(sendAtlas(s,'ring',{...player,odds}));
    reload(s);
    assert.equal(sendAtlas(s,'ring',player),false);
    assert.equal(!!visit(s,'ring').record.open,!!odds);
    if(!odds){inspect(s,'ring',0);inspect(s,'ring',1)}
    assert.deepEqual(atlasFinds(s),[]);
    assert.ok(settleAtlas(s,'ring',1,(town,id,kind)=>{assert.equal(id,odds?'orin':null);assert.equal(kind,'survey')}));
    assert.equal(atlasBonus(s,'survey'),null);
    assert.ok(atlasBonus(s,'repair'));
  }
});
test('Unknown keys and return visits without a first result are discarded',()=>{
  const log={ghost:{choice:1},glass:{way:1,open:true,choice:1},chain:{choice:2}};
  assert.deepEqual(readAtlas({log,notes:['ghost']}),readAtlas());
  assert.deepEqual(readAtlas(null),readAtlas());
});
test('Board controls render and route a manual trip, a return trip and a crew visit',()=>{
  const s=fresh(),u=(...args)=>args.join(' ');
  const api=atlasPages({btn:u,cols:u,para:u,tag:u,small:u,done:u,heading:u,esc:String,
    light:()=>({weather:'sun'}),scouts:()=>[player]});
  const press=id=>{assert.equal(api.select(s,id),'atlas');return api.views.atlas(s)};
  assert.equal(api.select(s,'gear'),null);
  assert.match(press('atlas'),/at-site-ring/);
  const ring=press('at-site-ring');
  assert.match(ring,/at-look-0/);
  assert.match(ring,/Survey · \+5 search points/);
  assert.match(ring,/Repair · \+5 search points/);
  press('at-look-0');press('at-look-1');
  const first=press('at-set-1');
  assert.match(first,/Folding catwalk/);
  assert.match(first,/rs-study-optics/);
  assert.match(first,/\+5 Repair search points/);
  s.car='freight';
  assert.match(press('atlas'),/at-site-glass/);
  press('at-site-glass');press('at-crew');
  assert.match(press('at-send-orin'),/at-set-0/);
  assert.match(press('at-set-0'),/Thunder jar/);
  assert.deepEqual(atlasFinds(s),['ring','glass']);
});
