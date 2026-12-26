import test from 'node:test';
import assert from 'node:assert/strict';
import {
  begin, tick, allowed, cast, captain, replay, gearTypes, FULL, RECOVERY
} from './belfry-fight.js';

function advance(s, ticks) {
  const events = [];
  for (let i = 0; i < ticks; i++) tick(s, events);
  return events;
}

test('reading and calling cost no time or cooldown, even with both heroes recovering', () => {
  for (const known of [false, true]) {
    const s = begin('chain', known, 0);
    const orders = [];
    function issue(cmd) {
      assert.ok(cast(s, cmd));
      orders.push([s.time, cmd]);
    }

    issue('arc');
    issue('hook');
    advance(s, 10);
    if (!known) {
      assert.equal(cast(s, 'call'), false);
      issue('read');
    }
    assert.equal(cast(s, 'read'), false);
    issue('call');
    assert.equal(cast(s, 'call'), false);
    assert.equal(s.time, 10);
    assert.equal(s.mara, RECOVERY - 10);
    assert.equal(s.orin, RECOVERY - 10);
    assert.equal(s.turning, true);
    assert.deepEqual(replay('chain', known, 0, 10, orders), s);
  }
});

test('a wisp cannot consume the call, and a guarded claw is redirected only once', () => {
  const s = begin('chain', true, 42);
  const { clamp, wisp } = s.foes;
  const claw = clamp.power;
  clamp.wait = 2;
  wisp.wait = 1;
  const spark = wisp.power;
  cast(s, 'call');
  cast(s, 'guard');
  tick(s);
  assert.equal(s.turning, true);
  assert.equal(s.blocks, spark);
  tick(s);
  assert.equal(s.hp, FULL);
  assert.equal(s.callDamage, claw);
  assert.equal(s.gearDamage, spark);
  assert.equal(clamp.hp, clamp.max - claw - spark);
  assert.equal(s.turning, false);
  assert.equal(cast(s, 'call'), false);

  const next = clamp.power;
  clamp.wait = 1;
  tick(s);
  assert.equal(s.callDamage, claw);
  assert.equal(s.blocks, spark + next);
  assert.equal(s.gearDamage, spark + next);
});

test('only the rune echoes Arc, and only the chain reflects blocked hits into the clamp', () => {
  for (const gear of gearTypes) {
    const s = begin(gear, false, 18);
    const { clamp, wisp } = s.foes;
    const amount = clamp.power + wisp.power;
    clamp.wait = wisp.wait = 30;
    cast(s, 'arc');
    cast(s, 'guard');
    advance(s, 14);
    assert.equal(s.gearDamage, 0);
    const echoes = advance(s, 1).filter(e => e.source === 'echo');
    assert.deepEqual(echoes.map(e => [e.id, e.n]),
      gear === 'rune' ? [['clamp', 3], ['wisp', 3]] : []);
    const events = advance(s, 15);
    assert.equal(s.hp, FULL);
    assert.equal(s.blocks, amount);
    assert.equal(s.guard, 0);
    assert.equal(s.gearDamage, gear === 'chain' ? amount : gear === 'rune' ? 6 : 0);
    assert.equal(events.some(e => e.type === 'repair'), false);
    assert.equal(wisp.hp, wisp.max - (gear === 'rune' ? 7 : 4));
  }
});

test('wisp hits repair the clamp up to its cap, and killing the wisp returns focus', () => {
  const s = begin('chain', false, 27);
  const { wisp, clamp } = s.foes;
  clamp.hp -= 1;
  wisp.wait = 1;
  const power = wisp.power;
  tick(s);
  assert.equal(s.hp, FULL - power);
  assert.equal(clamp.hp, clamp.max);

  assert.ok(cast(s, 'wisp'));
  wisp.hp = 4;
  assert.ok(cast(s, 'arc'));
  assert.equal(s.focus, 'clamp');
  assert.equal(s.kills, 1);
  assert.equal(allowed(s, 'wisp'), false);
  assert.ok(wisp.respawn > 0);
  advance(s, wisp.respawn);
  assert.equal(wisp.hp, wisp.max);
  assert.equal(allowed(s, 'wisp'), true);
});

test('breaking the clamp always leaves a permanent choice, even before reading or calling', () => {
  for (const how of ['shot', 'hook', 'arc', 'call', 'echo', 'reflect']) {
    const s = begin(how === 'echo' ? 'rune' : 'chain', how === 'call', 0);
    const { clamp, wisp } = s.foes;
    s.hp = 1;
    clamp.hp = 1;
    wisp.wait = 1; // a simultaneous lethal spark must not take the choice away
    if (how === 'shot') s.shot = 1;
    else if (how === 'echo') s.echo = 1;
    else if (how === 'reflect' || how === 'call') {
      clamp.wait = 1;
      cast(s, how === 'call' ? 'call' : 'guard');
    } else cast(s, how);
    tick(s);
    assert.equal(s.end, 'choice', how);
    assert.ok(s.known);
    assert.equal(s.turning, false);
    assert.ok(s.hp > 0);
    const atChoice = structuredClone(s);
    captain(s, () => assert.fail('captain tried to choose the ending'));
    assert.equal(cast(s, 'call'), false);
    advance(s, 500);
    assert.deepEqual(s, atChoice);
  }
});

test('a retreat freezes combat and cannot be extended by loading a later time', () => {
  const s = begin('rune', false, 11);
  while (!s.end && s.time < 3600) tick(s);
  assert.equal(s.end, 'retreat');
  assert.equal(s.hp, 0);
  assert.equal(cast(s, 'mend'), false);
  assert.deepEqual(replay('rune', false, 11, s.time, []), s);
  assert.throws(() => replay('rune', false, 11, s.time + 1, []));
  assert.throws(() => replay('rune', false, 11, s.time, [[s.time, 'read']]));
});

test('saves reject bad approaches, malformed orders, time travel and cooldown bypasses', () => {
  for (const args of [['sign', true, 0], ['chain', 1, 0], ['rune', false, -1],
    ['rune', false, 2 ** 32], ['chain', true, 2.5]]) assert.throws(() => begin(...args));
  for (const time of [-1, 10.5, 3601]) assert.throws(() => replay('chain', true, 1, time, []));
  for (const log of [
    null, [null], [[0]], [[0, 'arc', 1]], [[0, ['arc']]], [[0, 'call']], [[0, 'pipkin']],
    [[1, 'read'], [1, 'call'], [2, 'call']], [[0, 'guard'], [1, 'hook']],
    [[11, 'guard']], [[9, 'arc'], [2, 'read']]
  ]) assert.throws(() => replay('chain', false, 1, 10, log));
});

// Rebuild the whole state from ordinary crew orders, with no replay-time AI.
// Seed, damage, reinforcements, cooldowns and pending effects must all match.
for (const gear of gearTypes) {
  for (const mode of ['manual', 'captain', 'handoff']) {
    test(gear + ' · ' + mode + ' play replays at a checkpoint and at the outcome', () => {
      let victories = 0;
      for (let seed = 0; seed < 32; seed++) {
        const known = seed % 2 === 0;
        const s = begin(gear, known, seed);
        const orders = [];
        function order(cmd) {
          assert.ok(allowed(s, cmd), 'illegal order ' + cmd);
          assert.ok(cast(s, cmd));
          orders.push([s.time, cmd]);
        }
        while (!s.end && s.time < 3600) {
          if (mode === 'captain' || (mode === 'handoff' && s.time >= 17)) {
            captain(s, order);
          } else {
            if (s.time === 10) {
              if (!known) order('read');
              order('call');
            }
            if (allowed(s, 'arc')) order('arc');
            if (allowed(s, 'guard') && s.foes.clamp.wait < 20) order('guard');
          }
          if (s.time === 17) assert.deepEqual(replay(gear, known, seed, s.time, orders), s);
          tick(s);
        }
        assert.deepEqual(replay(gear, known, seed, s.time, orders), s);
        assert.ok(['choice', 'retreat'].includes(s.end));
        if (s.end === 'choice') {
          assert.ok(s.known && s.hp > 0 && s.foes.clamp.hp === 0);
          victories++;
        }
      }
      assert.ok(victories > 0, 'this approach must be winnable');
    });
  }
}
