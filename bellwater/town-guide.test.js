import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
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
