import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {openEpisode,play} from './chapters.js';
import {route} from './industry.js';
import {episodes} from './iron.js';
import {decks} from './iron-kiln.js';

test('Dispatch freezes convoy rules and can still resume an old consecutive Crank log',()=>{
  const s=fresh(0,3);
  s.car='people';
  for(const id of route)s.age.results[id]={};
  const trip=openEpisode(s,'convoy');
  assert.equal(trip.ctx.convoyRules,2);
  assert.equal(trip.ctx.watchReview,true);
  for(const id of ['begin','hero-2','crank','hero-3','blind','hero-2'])assert.ok(play(s,trip,id));
  assert.equal(play(s,trip,'crank'),false);
  assert.deepEqual(openEpisode(s,'convoy').state,trip.state);
  const file=s.age.files.convoy;
  delete file.ctx.convoyRules;delete file.ctx.watchReview;
  file.orders.push('crank');
  const resumed=openEpisode(s,'convoy');
  assert.equal(resumed.state.watchReview,false);
  assert.equal(resumed.state.steam,8);
  assert.deepEqual(resumed.state.foes,trip.state.foes);
  assert.equal(resumed.state.phase,'orders');
});

test('The kiln combines exploration with gear, and one shared pull bonus from Pipkin or the winch',()=>{
  const kiln=episodes.kiln;
  for(const ending of ['keeper','beacon'])for(const machine of ['saw','winch']){
    const s=kiln.initial({town:{ending,machine},support:{guards:1,parts:1},results:{seam:{oil:2,vein:'spring'}},
      kit:{standard:'ward',anchor:true,lining:true,reed:true,lantern:true}});
    for(const id of ['cargo','net','flare','launch'])kiln.act(s,id);
    assert.equal(s.f.limit,25+6+3+3+4+2*Number(machine==='saw'));
    assert.equal(s.f.kits,3);
    assert.equal(s.f.pull,1+Number(ending==='keeper'||machine==='winch'));
    assert.deepEqual(s.f.wait,decks[0].wait.map(t=>t+2));
    kiln.act(s,'arc');
    assert.deepEqual(s.f.hp,decks[0].hp.map(n=>n-5));
    assert.ok(kiln.view(s).actions.find(a=>a.id==='arc').disabled);
    s.phase='tower';
    kiln.act(s,'shell');kiln.act(s,'boss');
    assert.match(kiln.view(s).hint,/open heart for 7/);
    kiln.act(s,'hit1');
    assert.equal(s.f.turn,0);
    for(const id of ['hit0','hit0','hit1'])kiln.act(s,id);
    assert.equal(s.f.hp[1],decks[2].hp[1]-7);
  }
});
