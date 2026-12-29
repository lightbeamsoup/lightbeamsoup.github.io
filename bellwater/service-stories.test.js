import test from 'node:test';
import assert from 'node:assert/strict';
import {readCompany,jobs} from './company.js';
import {relations} from './neighbors.js';
import {stories,readStories,potentialStories,earnStory,storyHTML,storyAction,latestStory,featuredStory,
  unreadStories,readAllStories,storyPreference,servicePriorities,paintStories} from './service-stories.js';

function town(age=1){
  const results=age===3?{exchange:{},cJunction:{},cCount:{}}:{};
  if(age>1)results.apprentice={};
  return {
    age:{results},company:readCompany({enlisted:['rue','noll','jo','ida','sol','fen','ivo','vela']}),
    board:{service:{stories:readStories()},week:{done:['survey']},xp:{},tip:true},ending:'keeper',
    life:{family:{}},borough:{accords:{}},ore:3,timber:12,flour:7,landing:true,orin:true,car:age>1?'people':null
  };
}
const all=(s,type)=>potentialStories(s,type).map(t=>t.id);
const skill=k=>1<<jobs.indexOf(k);
const save=s=>readStories(JSON.parse(JSON.stringify(s.board.service.stories)));
const rest=s=>{
  const copy=structuredClone(s);delete copy.board.service.stories;return copy;
};
test('Each age has two household and two exchange stories. Newest era and familiar partners lead, past work stays open',()=>{
  assert.equal(stories.length,12);
  for(let era=1;era<=3;era++)for(const type of ['local','neighbor']){
    const s=town(era);
    const open=potentialStories(s,type);
    assert.equal(open.length,era*2);
    assert.ok(open.slice(0,2).every(t=>t.age===era));
    assert.ok(open.slice(2).every(t=>t.age<era));
    assert.ok(open.every(t=>t.work.length===t.kinds.length&&t.turns.length===2));
    assert.equal(latestStory(s,type),null);
    assert.ok(!storyHTML(s,type).includes('undefined'));
  }
  const s=town();s.landing=false;s.ending=null;
  assert.deepEqual(all(s,'neighbor'),[]);
  assert.deepEqual(all(s,'local'),['basket']);
  assert.equal(earnStory(s,'wick','mara','survey'),false);
  assert.equal(earnStory(s,'knocks','mara','survey'),false);
  s.landing=true;
  assert.deepEqual(all(s,'neighbor'),['wick','pear']);
  s.life.river='orchard';
  assert.deepEqual(all(s,'neighbor'),['pear','wick']);
  s.car='people';s.life.rail='larkspur';
  assert.deepEqual(all(s,'local'),['sleepers','basket']);
  assert.deepEqual(all(s,'neighbor'),['slate','shoe','pear','wick']);
  s.age.results.exchange={};
  assert.deepEqual(all(s,'local'),['shelf','sleepers','basket']);
  assert.equal(earnStory(s,'wheel','tess','repair'),false);
});
test('An idle crew seat qualifies. A busy member, missing practice, unopened or unknown member cannot sign',()=>{
  const s=town(3);
  s.company.teams.crewRiver=['rue','noll'];
  s.board.away={hero:'crewRiver'};
  assert.equal(earnStory(s,'basket','rue','timber'),false);
  assert.equal(earnStory(s,'basket','noll','flour'),false);
  assert.equal(earnStory(s,'basket','sol','timber'),false);
  assert.equal(earnStory(s,'basket','mara','survey'),false);
  assert.equal(earnStory(s,'basket','mara','flour'),false);
  assert.equal(earnStory(s,'basket','<script>','timber'),false);
  assert.equal(earnStory(s,'toString','tess','repair'),false);
  s.board.away=null;
  assert.ok(earnStory(s,'basket','rue','timber'));
  assert.equal(earnStory(s,'basket','noll','flour'),false);
  s.company.fields.rue=skill('ore');s.company.atHome={rue:skill('ore')};
  assert.ok(earnStory(s,'shoe','rue','ore'));
  assert.equal(latestStory(s,'neighbor').kind,'ore');
  assert.equal(s.company.atHome.rue,skill('ore'));
});
test('Featuring a scene changes only the live notice and priorities. Return to automatic restores the newest story',()=>{
  const s=town(3),before=rest(s);
  assert.deepEqual(servicePriorities(s),{});
  assert.deepEqual(storyPreference(s),[]);
  assert.equal(storyAction(s,'tale-pear-1'),false);
  assert.ok(earnStory(s,'basket','noll','flour'));
  assert.ok(earnStory(s,'wick','orin','rescue'));
  assert.deepEqual(servicePriorities(s),{local:'ward',neighbor:'discovery'});
  assert.deepEqual(storyPreference(s),['flour','survey']);
  const initial=featuredStory(s,'local').line;
  assert.ok(storyAction(s,'tale-basket-1'));
  assert.notEqual(initial,featuredStory(s,'local').line);
  assert.ok(storyAction(s,'tale-wick-1'));
  assert.ok(earnStory(s,'sleepers','ida','survey'));
  assert.ok(earnStory(s,'pear','noll','flour'));
  assert.equal(latestStory(s,'local').id,'sleepers');
  assert.equal(latestStory(s,'neighbor','tide').id,'wick');
  assert.equal(latestStory(s,'neighbor','larkspur'),null);
  assert.equal(latestStory(s,'neighbor').id,'pear');
  assert.equal(featuredStory(s,'neighbor').id,'wick');
  assert.deepEqual(servicePriorities(s),{local:'weekly',neighbor:'school'});
  assert.deepEqual(storyPreference(s),['timber','rescue']);
  assert.equal(storyAction(s,'tale-auto-whatever'),false);
  assert.equal(storyAction(s,'tale-basket-2'),false);
  assert.equal(storyAction(s,'tale-basket-1'),false);
  assert.equal(unreadStories(s,'local'),2);
  assert.equal(unreadStories(s,'neighbor'),2);
  assert.ok(readAllStories(s,'local'));
  assert.equal(readAllStories(s,'local'),false);
  assert.equal(unreadStories(s,'neighbor'),2);
  s.board.service.stories=save(s);
  assert.equal(unreadStories(s,'local'),0);
  assert.equal(featuredStory(s,'local').id,'basket');
  assert.ok(storyAction(s,'tale-auto-local'));
  assert.equal(featuredStory(s,'local').id,'sleepers');
  assert.ok(storyAction(s,'tale-sleepers-1'));
  assert.ok(storyAction(s,'tale-auto-neighbor'));
  assert.deepEqual(servicePriorities(s),{local:'workshop',neighbor:'school'});
  assert.deepEqual(storyPreference(s),['ore','flour']);
  assert.deepEqual(rest(s),before);
});
test('Pair, family, agreement and earlier story choices shape later scenes. Every neighbor keeps its own terms',()=>{
  const s=town(3),contract=relations(s,'ironfall');
  assert.ok(earnStory(s,'shelf','mara','survey'));
  assert.ok(earnStory(s,'basket','rue','timber'));
  assert.match(storyHTML(s,'local'),/loaf stamped with a moon/);
  s.life.family.bank='eddies';
  assert.match(storyHTML(s,'local'),/willow pool/);
  s.company.pairing.lunch='timber';
  assert.ok(storyAction(s,'tale-basket-1'));
  const local=storyHTML(s,'local');
  assert.match(local,/floating bakery at the log boom/);
  assert.match(local,/bread boat with a very tall mast/);
  assert.ok(earnStory(s,'shoe','tess','repair'));
  assert.deepEqual(relations(s,'ironfall'),contract);
  s.borough.accords.ironfall='freight';
  assert.match(storyHTML(s,'neighbor'),/freight charter/);
});
test('Every signed story is unique across saved towns, bounded on reload and independent of stocks and field rewards',()=>{
  const s=town(3);
  s.company.fields.rue=63;
  const before=rest(s);
  for(const t of stories)assert.ok(earnStory(s,t.id,'rue',t.kinds[0]));
  for(const t of stories){
    for(let i=0;i<2;i++){
      assert.ok(storyAction(s,'tale-'+t.id+'-'+i));
      s.board.service.stories=save(s);
      assert.equal(featuredStory(s,t.type).index,i);
      assert.equal(earnStory(s,t.id,'rue',t.kinds[0]),false);
    }
  }
  assert.deepEqual(rest(s),before);
  for(const type of ['local','neighbor']){
    assert.deepEqual(potentialStories(s,type),[]);
    const html=storyHTML(s,type);
    assert.equal((html.match(/data-postcard/g)||[]).length,6);
    assert.doesNotMatch(html,/undefined|NaN|<script/);
  }
  assert.ok(JSON.stringify(save(s)).length<650);
  assert.deepEqual(readStories({book:{bogus:['rue','timber',1],basket:['<b>','timber'],wick:['mara','timber']}}),readStories());
  const recovered=readStories({book:{basket:['rue','timber',7,-1,'bogus']},local:'wick',neighbor:'basket'});
  assert.deepEqual(recovered,{book:{basket:['rue','timber',0,0]}});
});
test('Each service postcard is distinct and reflects the currently chosen use',()=>{
  const s=town(3),seen=new Set();
  s.company.fields.rue=63;
  for(const t of stories){
    assert.ok(earnStory(s,t.id,'rue',t.kinds[0]));
    for(const i of [0,1]){
      assert.ok(storyAction(s,'tale-'+t.id+'-'+i));
      let hash=0;
      const mark=(...coords)=>{
        for(const n of coords){
          assert.ok(Number.isFinite(n));
          hash=Math.imul(31,hash)+Math.round(n*1000)|0;
        }
      };
      function paint(value){
        if(typeof value==='string')for(let i=0;i<value.length;i++)mark(value.charCodeAt(i));
      }
      const gradient=(...coords)=>{mark(...coords);return {addColorStop:(_,color)=>paint(color)}};
      const context={set fillStyle(k){paint(k)},fillRect:mark,createLinearGradient:gradient,createRadialGradient:gradient};
      paintStories(s,{querySelectorAll:()=>[{dataset:{postcard:t.id},getContext:()=>context}]});
      assert.ok(hash!==0&&!seen.has(hash));
      seen.add(hash);
    }
  }
});
