// A design comparison on the SAME sample crew. The trial never imports this
// file. In particular it gives no local deputy a founder's Mend or signature.
import assert from 'node:assert/strict';
import {available, defaultKit, deploy, issue, plan, resolve, sites} from './far-bank.mjs';

// Try one coaching correction to Rescue, using only this turn's forecast.
// Four is a provisional margin at reversal, never a minimum on later turns.
function order(s, taught) {
  const p = plan(s);
  if (taught && p.left === 'move' && p.right === 'reverse' && p.after.echo &&
      p.after.R < 4 && available(s, 'L').includes('heal')) {
    const m = resolve(s, 'heal', 'reverse');
    if (m.after.R >= 4 && !m.after.end) return {left:'heal', right:'reverse', ...m, changed:true};
  }
  return p;
}

function run(initial, taught, playerCall = 0) {
  let s = initial;
  const steps = [];
  while (!s.end && s.turn <= 20) {
    const p = s.turn === playerCall ? plan(s, {call:true}) : order(s, taught);
    assert(!p.after.cut);
    if (s.turn !== playerCall) assert.equal(p.after.call, s.call);
    if (p.after.end === 'retreat') return {s, steps, result:'ask'};
    s = p.after;
    steps.push(p);
  }
  assert.equal(s.end, 'count');
  assert.equal(s.saved, 6);
  return {s, steps, result:'safe'};
}

const kit = {...defaultKit, storm:true, ally:'iven'};
const drill = deploy(kit, ['mark'], 1);
const stopped = run(drill, false);
assert.deepEqual([stopped.result, stopped.s.turn, stopped.s.saved, stopped.s.R], ['ask',4,2,1]);
const helped = run(drill, false, 4);
assert.deepEqual([helped.steps.length, helped.s.R, helped.s.call], [5,1,false]);
const taught = run(drill, true);
assert.deepEqual([taught.steps.length, taught.s.R, taught.s.call], [8,3,true]);
assert.equal(taught.steps[1].changed, true);
assert.equal(stopped.steps[1].after.R, 2);
assert.equal(taught.steps[1].after.R, 4);
const tools = deploy({...kit, standard:'rig'}, ['mark'], 1);
const equipped = run(tools, true);
assert.deepEqual(equipped, run(tools, false));
assert.deepEqual([equipped.steps[1].left, equipped.steps[1].after.R], ['move',4]);
assert.deepEqual([equipped.steps.length, equipped.s.R], [8,3]);
const porter = run(deploy({...kit, standard:'rig', pattern:'none'}, ['porter'], 1), true);
assert.deepEqual([porter.result, porter.s.turn, porter.s.saved, porter.s.R], ['ask',6,5,1]);
assert.equal(porter.steps[3].changed, true);

const routes = Object.values(sites).reduce((sets,site) => [
  ...sets, ...sets.filter(x => x.length < 2).flatMap(x => site.choices.map(([id]) => [...x, id]))
], [[]]);
for (const storm of [false,true]) {
  let total = 0, changed = 0, recovered = 0, stillPaused = 0, lost = 0;
  for (const standard in issue.standard) for (const pattern in issue.pattern)
  for (const signature in issue.signature) for (const route of routes) {
    const s = deploy({standard, pattern, signature, storm, ally:'none'}, route, 2-route.length);
    const old = run(s, false), next = run(s, true);
    total++;
    if (!next.steps.some(p => p.changed)) continue;
    changed++;
    if (old.result === 'ask' && next.result === 'safe') recovered++;
    if (old.result === 'ask' && next.result === 'ask') stillPaused++;
    if (old.result === 'safe' && next.result === 'ask') lost++;
  }
  assert.deepEqual([total, changed, recovered, stillPaused, lost],
    storm ? [1900,82,68,2,0] : [1900,0,0,0,0]);
  console.log(storm ? 'Hard' : 'Standard', {total, changed, recovered, stillPaused, lost});
}
