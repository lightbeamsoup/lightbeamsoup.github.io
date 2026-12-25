// node starhaul-service/routes-balance.mjs
// Compare shortest travel costs on a fully charted galaxy. Each wormhole
// uses one extra turn. Combat, refueling stops and scouting are excluded.
import assert from "node:assert/strict";
import { daily, plotFlight, route, sectors, ships } from "../starhaul/game.js";
import { configureRegions, region, hasRaider, wormhole } from "../starhaul/regions.js";

configureRegions(sectors);
const ids = sectors.slice(1).map((s) => s.id);
const gates = ids.filter(wormhole);
const pairs = gates.filter((id) => wormhole(id) > id);
const percent = (n) => (100 * n).toFixed(1) + "%";
const mean = (n, count) => (n / count).toFixed(2);

console.table(
  [...Map.groupBy(ids, (id) => region(id).name)].map(([name, group]) => ({
    name,
    danger: region(group[0]).danger,
    sectors: group.length,
    raiders: group.filter(hasRaider).length,
    density: percent(group.filter(hasRaider).length / group.length),
    gates: group.filter(wormhole).length,
  })),
);

// Dijkstra with an integer queue bucket for each possible turn cost.
// No gate surcharge means an unweighted jump count. Null excludes gates.
function distances(start, jump, surcharge) {
  const cost = new Float64Array(sectors.length).fill(Infinity);
  const queue = [];
  // Match the planner's ordinary-lanes-first order and keep the first route
  // at each cost, including when another route would use fewer jumps.
  const hops = new Uint16Array(sectors.length);
  function offer(id, turns, count) {
    if (turns >= cost[id]) return;
    cost[id] = turns;
    hops[id] = count;
    (queue[turns] ??= []).push(id);
  }
  offer(start, 0, 0);
  for (let turns = 0; turns < queue.length; turns++) {
    for (const id of queue[turns] ?? []) {
      if (cost[id] !== turns) continue;
      for (const to of sectors[id].links) offer(to, turns + jump, hops[id] + 1);
      if (surcharge !== null && wormhole(id)) offer(wormhole(id), turns + jump + surcharge, hops[id] + 1);
    }
  }
  return { cost, hops };
}

const ordinary = sectors.map((s) => s && distances(s.id, 1, null).cost);
const lengths = pairs.map((id) => ordinary[id][wormhole(id)]);
assert.ok(Math.min(...lengths) >= 14);
const shared = gates.filter((id) => sectors[id].links.some(wormhole));
const nearest = ids.map((id) => Math.min(...gates.map((gate) => ordinary[id][gate])));
const furthest = Math.max(...nearest);
console.log({
  sectorPairs: (ids.length * (ids.length - 1)) / 2,
  passages: pairs.length,
  endpointsNextToAnother: shared.length,
  shortestByNormalLinks: Math.min(...lengths),
  longestByNormalLinks: Math.max(...lengths),
  raiderSectors: ids.filter(hasRaider).length,
  meanJumpsToGate: mean(
    nearest.reduce((sum, n) => sum + n, 0),
    ids.length,
  ),
  furthestSectors: ids.filter((id) => nearest[id - 1] === furthest),
});
console.table(
  Array.from({ length: furthest + 1 }, (_, hops) => ({
    hops,
    sectors: nearest.filter((n) => n === hops).length,
    coverage: percent(nearest.filter((n) => n <= hops).length / ids.length),
  })),
);

function compare(jump, surcharge) {
  let before = 0,
    after = 0,
    fast = 0,
    count = 0,
    coreBefore = 0,
    coreAfter = 0;
  const examples = new Map();
  function record(metric, value, origin, dest, base, best) {
    if (value > (examples.get(metric)?.value ?? -1)) {
      examples.set(metric, { value, origin, dest, base, best });
    }
  }
  for (const origin of ids) {
    const { cost: via, hops } = distances(origin, jump, surcharge);
    // Ties depend on route direction. Distances and turn savings are symmetric.
    for (const dest of ids) {
      if (origin === dest) continue;
      const base = ordinary[origin][dest] * jump;
      const best = via[dest];
      record("most jumps on chosen route", hops[dest], origin, dest, base, best);
      if (origin > dest) continue;
      assert.ok(Number.isFinite(base) && best > 0 && best <= base);
      count++;
      if (best < base) fast++;
      before += base;
      after += best;
      record("longest before", base, origin, dest, base, best);
      record("longest after", best, origin, dest, base, best);
      record("largest saving", base - best, origin, dest, base, best);
      record("largest share", 1 - best / base, origin, dest, base, best);
      if (origin === 1) {
        coreBefore += base;
        coreAfter += best;
        record("Haven before", base, origin, dest, base, best);
        record("Haven after", best, origin, dest, base, best);
      }
    }
  }
  assert.equal(count, (ids.length * (ids.length - 1)) / 2);
  assert.ok(after <= before * 0.7 && fast >= count * 0.65);
  const unit = surcharge ? jump + (jump === 1 ? " turn/jump" : " turns/jump") : "hops";
  const maxBefore = examples.get("longest before").value;
  const maxAfter = examples.get("longest after").value;
  if (surcharge) assert.ok(maxAfter <= daily);
  const maxJumps = examples.get("most jumps on chosen route").value;
  console.log(unit);
  console.table(
    [...examples].map(([metric, { origin, dest, base, best }]) => {
      const pilot = { sector: origin, ship: ships.findIndex((s) => s.turns === jump), mapped: ids };
      assert.equal((route(pilot, dest).length - 1) * jump, base);
      if (surcharge) {
        const plan = plotFlight(pilot, dest);
        assert.equal(plan.turns, best);
        if (metric === "most jumps on chosen route") assert.equal(plan.path.length - 1, maxJumps);
      }
      return { metric, origin, dest, base, best, saved: base - best, share: percent(1 - best / base) };
    }),
  );
  return {
    unit,
    meanBefore: mean(before, count),
    meanAfter: mean(after, count),
    improved: fast,
    fasterPairs: percent(fast / count),
    totalSaved: percent(1 - after / before),
    fromHavenSaved: percent(1 - coreAfter / coreBefore),
    maxBefore,
    maxAfter,
    maxJumps,
  };
}
const speeds = [...new Set(ships.map((s) => s.turns))].sort();
console.table([compare(1, 0), ...speeds.map((jump) => compare(jump, 1))]);
