import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {refresh,observe} from './almanac.js';
import {prepareBoard} from './board.js';
import {townGuide,townOffices,taskGroups} from './town-guide.js';

const light=()=>({phase:'morning',weather:'sun',season:'spring',minutes:490});
function town(){
  const now=Date.UTC(2026,4,11,7),s=fresh(now,13);
  prepareBoard(s,now);
  return s;
}
test('Map and task list place each service once as production and trade move out of the river districts',()=>{
  const s=town();
  function offices(){
    const {rooms,ids}=townOffices(s,light());
    const commands=Object.values(rooms).flat().map(a=>a[0]);
    const index=taskGroups(rooms).flatMap(([,actions])=>actions.map(a=>a[0]));
    assert.deepEqual(index.sort(),commands.sort());
    assert.equal(new Set(commands).size,commands.length);
    assert.ok(index.includes('activities'));
    return {ids,where:cmd=>Object.keys(rooms).find(k=>rooms[k].some(a=>a[0]===cmd))};
  }
  let entry=offices();
  assert.deepEqual(entry.ids,['mill','hall','quay']);
  assert.equal(entry.where('research'),'mill');
  assert.equal(entry.where('bo-valley'),'quay');
  s.machine='saw';
  assert.equal(offices().where('research'),'foundry');
  assert.equal(offices().where('fabrication'),undefined);
  s.car='freight';
  assert.equal(offices().where('fabrication'),'foundry');
  assert.equal(offices().where('routes'),'station');
  assert.equal(offices().where('exchanges'),undefined);
  s.age.results.exchange={};
  assert.equal(offices().where('bo-valley'),'exchange');
  assert.equal(offices().where('bo-valleyVote'),undefined);
  s.age.results.cPostbag={};
  assert.equal(offices().where('bo-valleyVote'),'exchange');
});
test('Exploring the directory and returning to a room preserves visit credit and story history',()=>{
  const s=town(),before=structuredClone(s);
  const map=townGuide({light,tag:String,heading:(_,title)=>title,esc:String});
  const render=()=>map.views.directory(s);
  assert.equal(map.select(s,'office-exchange'),undefined);
  assert.doesNotMatch(render(),/office-exchange/);
  assert.equal(map.select(s,'office-mill'),'directory');
  assert.match(render(),/data-do="family"/);
  const restore=map.snapshot();
  map.select(s,'office-list');
  assert.match(render(),/data-do="activities"/);
  assert.equal(map.key(),'directory');
  restore();
  assert.equal(map.key(),'directory-mill');
  assert.match(render(),/data-office="mill"/);
  assert.deepEqual(s,before);
});
test('The quay keeps service details and Visit off the picture in every age. Only opening a story reads it',()=>{
  for(const age of [1,2,3,4]){
    const s=town();
    if(age>=2)Object.assign(s,{car:'people',landing:'mill',ending:'lamp',orin:true});
    if(age>=3)s.age.results.exchange={office:'Larkspur workshop'};
    if(age===4)s.ascent={done:[],records:{}};
    const {places}=townOffices(s,light());
    refresh(s.almanac,places);
    const before=structuredClone(s);
    const map=townGuide({light,tag:String,heading:(_,title)=>title,esc:String});
    map.select(s,'office-quay');
    const render=()=>map.views.directory(s);
    const html=render();
    assert.match(html,/data-office="quay"[^>]*><\/canvas><\/div><div class="quayServices"/);
    assert.doesNotMatch(html,/townDoors|townKey/);
    const actions=[...html.matchAll(/data-do="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(actions,['office-town','office-list','daily','weekly','neighbors','festivals',
      ...(age<3?['bo-valley']:[]),'district-quay']);
    assert.match(html,/0\/3 steps/);
    assert.match(html,age===1?/Reopen the landing/:/1 open offer/);
    assert.match(html,/\d+ new stories/);
    const back=map.snapshot();
    map.select(s,'office-list');
    assert.doesNotMatch(render(),/district-quay/);
    back();
    assert.equal(render(),html);
    assert.deepEqual(s,before);
    if(age===1){
      observe(s.almanac,places,'towers');
      assert.match(render(),/1 new story/);
      observe(s.almanac,places,'arch');
      assert.match(render(),/Walk by the river/);
    }
    s.board.day.done.push(s.board.day.offers[0]);
    assert.match(render(),/Lunch earned/);
    s.board.week.done=['ore','survey','repair'];
    assert.match(render(),/3\/3 · Finish/);
    s.board.week.closed=true;
    assert.match(render(),/>Complete</);
  }
});
