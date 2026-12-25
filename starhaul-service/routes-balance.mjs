// node starhaul-service/routes-balance.mjs
// Compare shortest travel costs on a fully charted galaxy. Each wormhole
// uses one extra turn. Combat, refueling stops and scouting are excluded.
import assert from "node:assert/strict";
import { daily, sectors, ships } from "../starhaul/game.js?v=7";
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
function distances(start, jump, allowGates) {
  const cost = new Float64Array(sectors.length).fill(Infinity);
  const queue = [];
  function offer(id, turns) {
    if (turns >= cost[id]) return;
    cost[id] = turns;
    (queue[turns] ??= []).push(id);
  }
  offer(start, 0);
  for (let turns = 0; turns < queue.length; turns++) {
    for (const id of queue[turns] ?? []) {
      if (cost[id] !== turns) continue;
      for (const to of sectors[id].links) offer(to, turns + jump);
      if (allowGates && wormhole(id)) offer(wormhole(id), turns + jump + 1);
    }
  }
  return cost;
}

const ordinary = sectors.map((s) => s && distances(s.id, 1, false));
const lengths = pairs.map((id) => ordinary[id][wormhole(id)]);
assert.ok(Math.min(...lengths) >= 14);
const shared = gates.filter((id) => sectors[id].links.some(wormhole));
console.log({
  sectorPairs: (ids.length * (ids.length - 1)) / 2,
  passages: pairs.length,
  endpointsNextToAnother: shared.length,
  shortestByNormalLinks: Math.min(...lengths),
  longestByNormalLinks: Math.max(...lengths),
  raiderSectors: ids.filter(hasRaider).length,
});

function compare(jump) {
  let before = 0,
    after = 0,
    fast = 0,
    count = 0,
    maxBefore = 0,
    maxAfter = 0,
    coreBefore = 0,
    coreAfter = 0;
  for (const origin of ids) {
    const via = distances(origin, jump, true);
    for (let dest = origin + 1; dest < sectors.length; dest++) {
      const base = ordinary[origin][dest] * jump;
      const best = via[dest];
      assert.ok(Number.isFinite(base) && best > 0 && best <= base);
      count++;
      if (best < base) fast++;
      before += base;
      after += best;
      maxBefore = Math.max(maxBefore, base);
      maxAfter = Math.max(maxAfter, best);
      if (origin === 1) {
        coreBefore += base;
        coreAfter += best;
      }
    }
  }
  assert.ok(after <= before * 0.7 && fast >= count * 0.65);
  assert.ok(maxAfter <= daily);
  return {
    jumpTurns: jump,
    meanBefore: mean(before, count),
    meanAfter: mean(after, count),
    fasterPairs: percent(fast / count),
    turnsSaved: percent(1 - after / before),
    fromHavenSaved: percent(1 - coreAfter / coreBefore),
    maxBefore,
    maxAfter,
  };
}
console.table([...new Set(ships.map((s) => s.turns))].sort().map(compare));
