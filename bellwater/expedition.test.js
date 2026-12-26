import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freshAtlas, readAtlas, startTrip, moves, embark, restoreTrip, crossing
} from './expedition.js';
import {begin, tick, cast, allowed, captain, replay, WISP_DELAY} from './belfry-fight.js';

function passage(bank, detour) {
  return ['lead', bank, 'find', 'sail', ...(detour ? ['house', 'find', 'sail'] : ['tower'])];
}
function voyage(orders, book = freshAtlas()) {
  const trip = restoreTrip(book, orders);
  return crossing(trip, book);
}
function battle({gear, known, approach}, seed = 13) {
  return begin(gear, known, seed, approach);
}

test('each bank and the tollhouse offer one discovery and an optional detail in either order', () => {
  const stops = [['find', 'sail'], ['look', 'find', 'sail'], ['find', 'look', 'sail']];
  for (const [bank, gear, extra] of [['steps', 'rune', 'heron'], ['ferry', 'chain', 'pennant']]) {
    for (const first of stops) {
      for (const last of [null, ...stops]) {
        const detour = !!last;
        const orders = ['lead', bank, ...first, ...(last ? ['house', ...last] : ['tower'])];
        const book = freshAtlas();
        const trip = startTrip();
        for (const cmd of orders) {
          assert.equal(book.course, null);
          assert.throws(() => crossing(trip, book));
          assert.ok(moves(trip).includes(cmd));
          assert.ok(embark(trip, book, cmd));
          // Reload immediately after any tap, including just inspecting an optional detail.
          const loaded = readAtlas(JSON.parse(JSON.stringify(book)));
          const restored = restoreTrip(loaded, trip.orders);
          assert.deepEqual(restored, trip);
          assert.deepEqual(readAtlas(loaded), readAtlas(book));
        }
        assert.deepEqual(trip.path, ['quay', bank, 'fork', ...(detour ? ['house'] : []), 'tower']);
        assert.deepEqual(moves(trip), []);
        assert.deepEqual(trip.orders, orders);
        assert.deepEqual(book.course, {bank, detour});
        const expected = [gear];
        if (first.includes('look')) expected.push(extra);
        if (detour) expected.push('signal');
        if (last?.includes('look')) expected.push('crab');
        assert.deepEqual([...book.notes].sort(), expected.sort());
        assert.deepEqual(crossing(trip, book), {gear, known:detour, approach:detour ? 'chime' : 'rush'});
      }
    }
  }
});

test('the skiff cannot collect both banks, backtrack from the tower, or combine approaches', () => {
  for (const orders of [
    ['steps'], ['lead', 'delegate'], ['lead', 'tower'], ['lead', 'steps', 'sail'],
    ['lead', 'steps', 'find', 'find'], ['lead', 'ferry', 'look', 'look'],
    ['lead', 'ferry', 'find', 'sail', 'steps'], ['lead', 'steps', 'find', 'sail', 'house', 'tower'],
    [...passage('ferry', false), 'house'], [...passage('steps', true), 'tower'], ['delegate', 'lead']
  ]) {
    const book = freshAtlas();
    const trip = restoreTrip(book, orders.slice(0, -1));
    const before = structuredClone({book, trip});
    assert.equal(embark(trip, book, orders.at(-1)), false);
    assert.deepEqual({book, trip}, before);
    assert.throws(() => restoreTrip(freshAtlas(), orders));
  }
  for (const bad of [null, 'lead', [null], Array(11).fill('lead')]) {
    assert.throws(() => restoreTrip(freshAtlas(), bad));
  }
});

test('only a personal arrival replaces the previous chart, even after saving the signal', () => {
  const book = freshAtlas();
  voyage(passage('steps', false), book);
  const next = passage('ferry', true);
  restoreTrip(book, next.slice(0, -1));
  const loaded = readAtlas(book);
  assert.deepEqual(loaded.course, {bank:'steps', detour:false});
  assert.ok(loaded.name);
  assert.deepEqual(loaded.notes, ['rune', 'chain', 'signal']);
  const before = structuredClone(loaded);
  assert.deepEqual(voyage(['delegate'], loaded), {gear:'rune', known:true, approach:'rush'});
  assert.deepEqual(loaded, before);
  const resumed = restoreTrip(loaded, next.slice(0, -1));
  assert.ok(embark(resumed, loaded, 'sail'));
  assert.deepEqual(loaded.course, {bank:'ferry', detour:true});
  assert.deepEqual(voyage(['delegate'], loaded), {gear:'chain', known:true, approach:'chime'});
  assert.deepEqual(loaded.notes, before.notes);
});

test('the atlas discards unknown notes and a course without its discoveries', () => {
  for (const [notes, course] of [
    [[], {bank:'steps', detour:false}], [['chain'], {bank:'ferry', detour:true}],
    [['rune'], {bank:'steps', detour:'yes'}], [['chain'], {bank:'house', detour:false}]
  ]) assert.equal(readAtlas({notes, course}).course, null);
  const book = readAtlas({notes:['signal', 'crab', 'signal', 'unknown']});
  assert.deepEqual(book, {notes:['signal', 'crab'], name:true, course:null});
  assert.deepEqual(readAtlas(null), freshAtlas());
});

test('without a chart Mara can sail directly but does not unlock any discoveries', () => {
  for (const name of [false, true]) {
    const book = readAtlas({name});
    const trip = restoreTrip(book, ['delegate']);
    assert.ok(trip.delegated);
    assert.deepEqual(crossing(trip, book), {gear:'crew', known:name, approach:'rush'});
    assert.deepEqual(book, {notes:[], name, course:null});
  }
  for (const bank of ['steps', 'ferry']) {
    for (const detour of [false, true]) {
      const book = freshAtlas();
      const manual = voyage(passage(bank, detour), book);
      const before = structuredClone(book);
      const repeat = restoreTrip(book, ['delegate']);
      assert.deepEqual(crossing(repeat, book), manual);
      assert.deepEqual(repeat.path, ['quay', bank, 'fork', ...(detour ? ['house'] : []), 'tower']);
      assert.deepEqual(book, before);
    }
  }
});

test('fast water delays the wisp exactly once and leaves only one redirected claw', () => {
  const s = battle(voyage(passage('steps', false)));
  const wisp = s.foes.wisp;
  assert.equal(wisp.respawn, WISP_DELAY);
  assert.ok(!s.known && !cast(s, 'call'));
  assert.ok(cast(s, 'read') && cast(s, 'call'));
  assert.equal(s.turnsLeft, 1);
  const firstClaw = s.foes.clamp.power;
  const events = [];
  for (let i = 0; i < WISP_DELAY - 1; i++) tick(s, events);
  assert.equal(wisp.respawn, 1);
  assert.ok(!wisp.hp && !allowed(s, 'wisp'));
  assert.equal(s.callDamage, firstClaw);
  assert.ok(!s.turning && !s.turnsLeft);
  assert.equal(events.some(e => e.type === 'arrive'), false);
  tick(s, events);
  assert.equal(wisp.hp, wisp.max);
  assert.equal(wisp.respawn, 0);
  assert.ok(allowed(s, 'wisp'));
  assert.equal(events.filter(e => e.type === 'arrive' && e.id === 'wisp').length, 1);
  assert.deepEqual(replay(s.gear, false, s.seed, s.time, [[0,'read'],[0,'call']], 'rush'), s);
});

test('the tollhouse signal turns exactly two claws even as the wisp attacks', () => {
  const s = battle(voyage(passage('ferry', true)));
  assert.ok(allowed(s, 'wisp') && cast(s, 'call'));
  assert.equal(s.turnsLeft, 2);
  const events = [];
  let damage = 0;
  for (const remaining of [1, 0]) {
    const {wait, power} = s.foes.clamp;
    for (let i = 0; i < wait; i++) tick(s, events);
    damage += power;
    assert.equal(s.callDamage, damage);
    assert.equal(s.turnsLeft, remaining);
    assert.equal(s.turning, remaining > 0);
    assert.equal(cast(s, 'call'), false);
    assert.deepEqual(replay(s.gear, true, s.seed, s.time, [[0,'call']], 'chime'), s);
  }
  assert.ok(events.some(e => e.type === 'hurt' && e.id === 'wisp'));
  const third = s.foes.clamp.wait;
  for (let i = 0; i < third; i++) tick(s, events);
  assert.equal(s.callDamage, damage);
  assert.ok(events.some(e => e.type === 'hurt' && e.id === 'clamp'));
});

test('Mara uses legal orders on each crossing and leaves every victory at the rescue choice', () => {
  const approaches = [voyage(['delegate'])];
  for (const bank of ['steps', 'ferry']) {
    for (const detour of [false, true]) approaches.push(voyage(passage(bank, detour)));
  }
  for (const setup of approaches) {
    let wins = 0;
    for (let seed = 0; seed < 24; seed++) {
      const s = battle(setup, seed);
      const orders = [];
      const check = () => assert.deepEqual(replay(setup.gear, setup.known, seed, s.time, orders, setup.approach), s);
      while (!s.end && s.time < 3600) {
        captain(s, cmd => {
          assert.ok(cast(s, cmd));
          orders.push([s.time, cmd]);
        });
        tick(s);
        if (s.time === 75) check();
      }
      assert.ok(s.called && s.known);
      assert.ok(['choice','retreat'].includes(s.end));
      check();
      if (s.end !== 'choice') continue;
      wins++;
      const won = structuredClone(s);
      captain(s, () => assert.fail('automated the final choice'));
      tick(s);
      assert.deepEqual(s, won);
    }
    assert.ok(wins > 0, JSON.stringify(setup));
  }
  assert.throws(() => replay('rune', true, 0, 0, [], 'rush+chime'));
});
