import test from 'node:test';
import assert from 'node:assert/strict';
import {actions,advanceTunnel,tunnelSteps} from './tunnel.js';
import {fresh, move, elapse, loadTown, saveTown, townKey, scouts, odds} from './campaign.js';

const HOUR = 3600000;
const machines = ['saw', 'winch'];
const wheels = ['oak', 'patch'];

function use(s, ...cmds) {
  for (const cmd of cmds) assert.equal(move(s, cmd, s.at), true, cmd);
  return s;
}

function reject(s, ...cmds) {
  const before = structuredClone(s);
  for (const cmd of cmds) {
    assert.equal(move(s, cmd, s.at), false, cmd);
    assert.deepEqual(s, before, cmd);
  }
}

function equipped(wheel = 'patch', machine = 'saw') {
  return use(fresh(0), wheel, 'loaves', 'keeper', machine);
}

function pending() {
  return use(equipped(), 'work', 'mill', 'teach', 'cast', 'haul');
}

function storage(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map();
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, value); }
  }});
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  return data;
}

test('wheel, crew meal, first bell, paired gears and landing are single receipts', () => {
  const s = fresh(0);
  reject(s, 'loaves', 'lamp', 'saw', 'work', 'quay', 'teach', 'cast', 'haul',
    'lead', 'send-pip', 'marked', 'power', 'ring', 'people', null, 'unknown');
  use(s, 'oak');
  assert.deepEqual([s.flour, s.timber], [2, 0]);
  reject(s, 'patch', 'keeper');
  use(s, 'loaves');
  assert.equal(s.flour, 0);
  reject(s, 'loaves', 'work', 'winch');
  use(s, 'lamp');
  reject(s, 'keeper', 'work');
  use(s, 'saw');
  reject(s, 'winch', 'mill');
  use(s, 'work');
  assert.deepEqual([s.flour, s.timber, s.at], [4, 8, 0]);
  reject(s, 'work');
  use(s, 'mill');
  assert.deepEqual([s.flour, s.timber], [0, 0]);
  reject(s, 'quay', 'work', 'cast', 'lead', 'send-pip', 'power', 'freight');
});

test('every economy protects the kit and reaches it unattended in at most eight hours', () => {
  for (const wheel of wheels) for (const machine of machines) {
    const s = equipped(wheel, machine);
    assert.equal(s.timber, wheel === 'patch' ? 4 : 0);
    for (let hour = 1; hour <= 8; hour++) {
      const saved = Math.min(s.flour, 4);
      elapse(s, hour * HOUR);
      assert.ok(s.flour >= saved);
    }
    assert.ok(s.flour >= 4 && s.timber >= 8);
    assert.equal(s.landing, null);
    reject(s, 'work');
    const {flour, timber} = s;
    use(s, 'quay');
    assert.deepEqual([s.flour, s.timber], [flour - 4, timber - 8]);
  }
});

test('Tess fills only missing amounts, with no starter-loaf or elapsed-time duplication', () => {
  const s = fresh(0);
  use(s, 'patch');
  elapse(s, 7 * HOUR);
  use(s, 'loaves', 'keeper', 'saw', 'work');
  assert.deepEqual([s.flour, s.timber, s.at], [7, 8, 7 * HOUR]);
  use(s, 'quay');
  assert.equal(s.flour, 3);
  const other = equipped();
  elapse(other, 3 * HOUR);
  use(other, 'work');
  assert.deepEqual([other.flour, other.timber], [4, 10]);
});

test('an afternoon check, fractional hours, clock rollback and duplicate opens cannot farm inventory', t => {
  const data = storage(t);
  const s = loadTown(0);
  assert.deepEqual([...data.keys()], [townKey]);
  assert.ok(move(s, 'patch', HOUR / 2));
  use(s, 'loaves', 'keeper', 'saw');
  assert.ok(saveTown(s));
  const justBefore = loadTown(1.5 * HOUR - 1);
  assert.deepEqual([justBefore.at, justBefore.flour, justBefore.timber], [HOUR / 2, 0, 4]);
  const justAfter = loadTown(1.5 * HOUR);
  assert.deepEqual([justAfter.at, justAfter.flour, justAfter.timber], [1.5 * HOUR, 1, 6]);
  assert.deepEqual(loadTown(0), justAfter);
  assert.deepEqual(loadTown(1.5 * HOUR), justAfter);
  const direct = structuredClone(s);
  elapse(direct, 13.75 * HOUR);
  assert.deepEqual(loadTown(13.75 * HOUR), direct);
});

test('one gap or many achieve the same bounded production without resolving discoveries', () => {
  for (const wheel of wheels) for (const machine of machines) for (const bank of ['mill', 'quay']) {
    const s = use(equipped(wheel, machine), 'work', bank, 'teach', 'cast');
    const other = structuredClone(s);
    for (const hour of [0.5, 2, 7.7, 19, 40, 110, 300, 50000]) elapse(other, HOUR * hour);
    elapse(s, HOUR * 50000);
    assert.deepEqual(s, other);
    assert.ok(s.flour <= 24 && s.timber <= 48 && s.ore === 24);
    assert.ok(s.hauled && s.found && !s.tunnel && !s.leader && !s.power && !s.third && !s.car);
    reject(s, 'haul', 'power', 'ring', 'freight');
  }
});

test('both landings change the first haul and the two bells reveal a report in either order', () => {
  for (const bank of ['mill','quay']) {
    const s = use(equipped(), 'work', bank);
    const early = structuredClone(s);
    elapse(early, HOUR);
    assert.deepEqual([early.timber, early.ore], bank === 'mill' ? [3, 2] : [2, 3]);
    assert.ok(early.hauled && !early.found);
    reject(early, 'haul', 'send-pip');
    use(early, 'teach', 'cast');
    assert.ok(early.found);
    use(s, 'teach', 'cast');
    assert.ok(!s.hauled && !s.found);
    use(s, 'haul');
    assert.equal(s.ore, early.ore);
    assert.ok(s.found && !s.tunnel);
    reject(s, 'haul', 'marked', 'plain', 'send-unknown');
  }
});

test('manual exploration resumes exactly, with optional salvage applied once up to storage', t => {
  storage(t);
  for (const timber of [0, 47, 48]) {
    const s = use(pending(), 'lead');
    assert.equal(s.step, 'entry');
    assert.equal(s.leader, 'self');
    reject(s, 'send-pip', 'power', 'lead');
    s.step = 'ribbon';
    s.timber = timber;
    assert.ok(saveTown(s));
    const restored = loadTown(0);
    assert.deepEqual(restored, s);
    use(restored, 'marked');
    assert.equal(restored.salvage, Math.min(2, 48 - timber));
    assert.equal(restored.timber, timber + restored.salvage);
    assert.ok(restored.tunnel && restored.sign && !restored.found);
    assert.equal(restored.roll, null);
    reject(restored, 'marked', 'plain', 'send-mara');
    assert.ok(saveTown(restored));
    assert.deepEqual(loadTown(0), restored);
  }
});

test('all scouts test the same die against disclosed odds and a miss never blocks the key', t => {
  storage(t);
  assert.deepEqual(scouts.map(p => [p.id, odds(p)]), [['mara',66], ['orin',52], ['pip',88]]);
  for (const person of scouts) for (const roll of [1, odds(person), odds(person) + 1, 100]) {
    const s = pending();
    s.seed = Math.floor((roll - 0.5) * 4294967296 / 100);
    assert.ok(saveTown(s));
    const next = loadTown(0);
    use(next, 'send-' + person.id);
    assert.equal(next.leader, person.id);
    assert.equal(next.roll, roll);
    assert.equal(next.sign, roll <= odds(person));
    assert.equal(next.timber, next.sign ? 2 : 0);
    assert.ok(next.tunnel && !next.found);
    assert.ok(saveTown(next));
    const restored = loadTown(0);
    assert.deepEqual(restored, next);
    reject(restored, 'lead', 'marked', 'send-orin', 'send-pip', 'send-mara');
    use(restored, 'power', 'ring', 'people');
    assert.equal(restored.ore, 0);
    assert.ok(saveTown(restored));
    assert.deepEqual(loadTown(0), restored);
    reject(restored, 'power', 'ring', 'freight', 'haul');
  }
});

test('all manual paths can depart by rail in one sitting without waiting for a tick', () => {
  for (const wheel of wheels) for (const machine of machines) for (const ending of ['keeper','lamp'])
    for (const bank of ['mill','quay']) for (const route of ['marked','plain']) for (const car of ['people','freight']) {
      const s = use(fresh(0), wheel, 'loaves', ending, machine, 'work', bank,
        'teach', 'cast', 'haul', 'lead', route, 'power', 'ring', car);
      assert.deepEqual([s.at, s.car, s.sign, s.ore], [0, car, route === 'marked', bank === 'mill' ? 0 : 1]);
      elapse(s, 8 * HOUR);
      assert.ok(!s.found && s.third && s.car === car && s.ore > 0);
    }
});

test('unreadable data and inconsistent links cannot skip the story or strand the crew', t => {
  const data = storage(t);
  data.set(townKey, '{');
  assert.equal(loadTown(0).wheel, null);
  data.set(townKey, JSON.stringify({wheel:'patch',flour:-20,timber:500,second:true,car:'freight'}));
  const s = loadTown(0);
  assert.deepEqual([s.flour, s.timber, s.car, s.second], [2, 48, null, false]);
  use(s, 'loaves', 'lamp', 'winch', 'work', 'mill', 'teach', 'cast', 'haul', 'lead');
  s.step = 'x'.repeat(1000);
  s.ore = 0;
  assert.ok(saveTown(s));
  const restored = loadTown(0);
  assert.equal(restored.step, 'entry');
  use(restored, 'plain', 'power', 'ring');
  assert.ok(restored.third);
});

test('the tunnel resumes at each stop and both routes reach the generator', t=>{
  storage(t);
  for(const inspect of [true,false]){
    let town=use(pending(),'lead');
    for(const id of [...inspect?['clean']:[],'enter','pull','take']){
      saveTown(town);
      town=loadTown(town.at);
      assert.ok(actions(town.step).some(option=>option.id===id));
      assert.throws(()=>advanceTunnel(town.step,'bad-order'));
      const next=advanceTunnel(town.step,id);
      if(tunnelSteps.includes(next))town.step=next;
      else use(town,next);
    }
    assert.equal(town.sign,inspect);
    assert.equal(town.salvage,inspect?2:0);
    use(town,'power','ring','people');
    assert.equal(town.car,'people');
  }
});
