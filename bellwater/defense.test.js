import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FULL, REPAIR, RECOVERY, items, begin, allowed, cast, tick, captain, replay
} from './defense.js';

function advance(state, ticks) {
  const events = [];
  for (let i = 0; i < ticks; i++) tick(state, events);
  return events;
}

test('a focus change costs no cooldown, and crew cooldowns are independent', () => {
  const s = begin('shield', 12);
  assert.equal(cast(s, 'wisp'), true);
  assert.equal(cast(s, 'wisp'), false);
  const { wait, span, hp } = s.foes.wisp;
  assert.equal(cast(s, 'hook'), true);
  assert.equal(s.foes.wisp.hp, hp - 5);
  assert.equal(s.foes.wisp.wait, wait + 20);
  assert.equal(s.foes.wisp.span, span + 20);
  assert.equal(cast(s, 'guard'), false);
  assert.equal(cast(s, 'arc'), true);
  assert.equal(s.orin, RECOVERY);
  assert.equal(s.mara, RECOVERY);
  advance(s, RECOVERY - 1);
  assert.equal(allowed(s, 'guard'), false);
  assert.equal(allowed(s, 'arc'), false);
  tick(s);
  assert.equal(allowed(s, 'guard'), true);
  assert.equal(allowed(s, 'arc'), true);
});

test('Mend refuses full health, caps at full, and shares the Arc cooldown', () => {
  const s = begin('fork', 0);
  assert.equal(cast(s, 'mend'), false);
  assert.equal(s.mara, 0);
  s.hp -= 3;
  assert.equal(cast(s, 'mend'), true);
  assert.equal(s.hp, FULL);
  assert.equal(s.heals, 3);
  assert.equal(cast(s, 'arc'), false);
  s.hp -= 10;
  assert.equal(cast(s, 'mend'), false);
  assert.equal(s.hp, FULL - 10);
});

test('a wisp hit stalls only the repair for the next 15 ticks', () => {
  const s = begin('wrench', 101);
  s.foes.wisp.wait = 1;
  tick(s);
  assert.equal(s.stall, 15);
  const work = s.work;
  advance(s, 15);
  assert.equal(s.work, work);
  assert.equal(s.stall, 0);
  assert.equal(s.time, 16);
  assert.equal(s.foes.hound.hp, s.foes.hound.max - 2);
  tick(s);
  assert.equal(s.work, work + 1);
});

test('Guard covers both enemies through tick 30, and only the shield reflects', () => {
  for (const gear of Object.keys(items)) {
    const s = begin(gear, 13);
    const { hound, wisp } = s.foes;
    const amount = hound.power + wisp.power;
    hound.wait = wisp.wait = 30;
    cast(s, 'guard');
    const events = advance(s, 30);
    assert.equal(s.hp, FULL);
    assert.equal(s.stall, 0);
    assert.equal(s.blocks, amount);
    assert.equal(s.guard, 0);
    const reflections = events.filter(e => e.source === 'reflect');
    assert.equal(reflections.length, gear === 'shield' ? 2 : 0);
    if (gear === 'shield') assert.equal(reflections[0].n + reflections[1].n, amount);
    wisp.wait = 1;
    tick(s);
    assert.ok(s.hp < FULL);
    assert.equal(s.stall, 15);
  }
});

test('Echo fork repeats Arc on both foes once, even with Mara on cooldown', () => {
  const s = begin('fork', 77);
  const { hound, wisp } = s.foes;
  cast(s, 'arc');
  assert.equal(hound.hp, hound.max - 4);
  assert.equal(wisp.hp, wisp.max - 4);
  assert.equal(advance(s, 14).some(e => e.source === 'echo'), false);
  const echo = advance(s, 1).filter(e => e.source === 'echo');
  assert.deepEqual(echo.map(e => [e.id, e.n]), [['hound', 3], ['wisp', 3]]);
  assert.equal(s.gearHits, 1);
  assert.equal(s.echo, 0);
  assert.ok(s.mara > 0);
});

test('wrench credits each kill immediately, retargets and caps repair at completion', () => {
  const s = begin('wrench', 31);
  const { hound, wisp } = s.foes;
  hound.hp = wisp.hp = 4;
  s.work = REPAIR - 21;
  assert.equal(cast(s, 'hook'), true);
  assert.equal(s.work, REPAIR - 1);
  assert.equal(s.focus, 'wisp');
  assert.equal(cast(s, 'hound'), false);
  assert.equal(cast(s, 'arc'), true);
  assert.equal(s.gearHits, 2);
  assert.equal(s.kills, 2);
  assert.equal(s.work, REPAIR);
  assert.equal(s.end, 'power');
  const final = structuredClone(s);
  tick(s);
  assert.equal(cast(s, 'guard'), false);
  assert.deepEqual(s, final);
});

test('replay rejects impossible actions, out-of-order logs and time after defeat', () => {
  assert.throws(() => begin('unknown', 1));
  assert.throws(() => begin('fork', -1));
  assert.throws(() => replay('fork', 0, -1, []));
  for (const bad of [
    [[0, 'mend']], [[0, 'fake']], [[0, 'guard'], [1, 'hook']],
    [[10, 'arc'], [5, 'wisp']], [[11, 'guard']]
  ]) assert.throws(() => replay('shield', 1, 10, bad));
  const s = begin('fork', 0);
  while (!s.end && s.time < 900) tick(s);
  assert.equal(s.end, 'retreat');
  assert.throws(() => replay('fork', 0, s.time + 1, []));
});

// Replay from a plain order log, without invoking captain. Matching the entire
// state catches hidden heals, cooldown resets, extra resources and seed changes.
for (const gear of Object.keys(items)) {
  test(gear + ' · the captain uses only legal orders and every run can resume', () => {
    let wins = 0;
    for (let seed = 0; seed < 64; seed++) {
      const s = begin(gear, seed);
      const commands = [];
      const order = cmd => {
        assert.ok(allowed(s, cmd), 'illegal captain order ' + cmd);
        commands.push([s.time, cmd]);
        assert.ok(cast(s, cmd));
      };
      // Some runs begin with manual orders and hand off during recovery.
      if (seed % 2) {
        order('wisp');
        order('hook');
        advance(s, 17);
      }
      while (!s.end && s.time < 900) {
        captain(s, order);
        if (s.time === 93) assert.deepEqual(replay(gear, seed, s.time, commands), s);
        tick(s);
      }
      assert.ok(['power', 'retreat'].includes(s.end));
      assert.deepEqual(replay(gear, seed, s.time, commands), s);
      if (s.end === 'power') wins++;
    }
    assert.ok(wins > 0, 'captain must be able to finish with this gear');
  });

  test(gear + ' · automatic attacks alone do not carry the repair', () => {
    for (let seed = 0; seed < 64; seed++) {
      const s = begin(gear, seed);
      while (!s.end && s.time < 900) tick(s);
      assert.equal(s.end, 'retreat');
      assert.equal(s.hp, 0);
      assert.ok(s.work < REPAIR);
    }
  });
}
