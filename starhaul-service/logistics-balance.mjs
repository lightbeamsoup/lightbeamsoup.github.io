// node starhaul-service/logistics-balance.mjs
// Worst-case escape routes on a charted galaxy. No discovery bonuses,
// spare cargo, usable fuel, credits or turns, and only one hull point.
import assert from "node:assert/strict";
import {
  apply,
  daily,
  dayOf,
  fuelCost,
  newPlayer,
  newWorld,
  sectors,
  ships,
  turnsLeft,
  view,
} from "../starhaul/game.js";
import { port, rescueCost } from "../starhaul/ports.js?v=7";

function nearest(origin, accept) {
  const seen = new Set([origin]),
    queue = [[origin]];
  for (const path of queue) {
    const id = path.at(-1);
    if (accept(id)) return path;
    for (const to of sectors[id].links) {
      if (seen.has(to)) continue;
      seen.add(to);
      queue.push([...path, to]);
    }
  }
  assert.fail("No route from sector " + origin);
}

const midnight = Date.UTC(2031, 0, 2);
let flights = 0,
  jumps = 0,
  maxTurns = 0,
  minCash = Infinity;
function recover(path, belt, ship, drive) {
  // Previsit the whole route so none of these jumps pays out survey credits.
  const known = [...new Set(path)];
  const p = {
    ...newPlayer(),
    ship,
    drive,
    hangar: ship ? [0, ship] : [0],
    sector: path[0],
    fuel: 0,
    credits: 0,
    hull: 1,
    mapped: known,
    visited: known,
    day: dayOf(midnight - 1),
    spent: daily,
  };
  const w = newWorld();
  let now = midnight - 1;
  const act = (type, data = {}) => apply(p, w, { type, ...data }, now);
  const local = () => view(p, w, now);
  const evade = () => {
    if (local().hostile) act("evade");
  };
  // A tug can arrive before midnight, but it cannot reset the turn clock.
  act("rescue");
  assert.throws(() => act("jump", { to: path[1] }), /turns/);
  assert.equal(turnsLeft(p, now), 0);
  now = midnight;
  for (const to of path.slice(1)) {
    if (p.sector === belt) {
      // Two free loads cover even a low-price destination. Wait out the
      // real regeneration interval rather than injecting inventory.
      evade();
      act("mine");
      now += 120000;
      act("mine");
    }
    if (!p.fuel) {
      assert.equal(rescueCost(p), 0);
      act("rescue");
    }
    assert.equal(p.fuel, fuelCost(p));
    assert.equal(rescueCost(p), null);
    act("jump", { to });
    assert.equal(p.credits, 0);
    assert.equal(p.fuel, 0);
    jumps++;
  }
  assert.ok(port(p.sector));
  evade();
  for (const good of [0, 3]) {
    const { sell, stock } = local().markets[p.sector][good];
    act("sell", { good, qty: p.cargo[good], price: sell, stock });
  }
  act("refuel");
  assert.equal(p.fuel, 100);
  assert.ok(p.credits >= 0);
  const spent = (path.length - 1) * ships[ship].turns;
  assert.equal(turnsLeft(p, now), daily - spent);
  minCash = Math.min(minCash, p.credits);
  maxTurns = Math.max(maxTurns, spent);
  flights++;
}

const counts = {},
  furthest = { fuel: 0, yard: 0, base: 0, belt: 0 };
for (const { id } of sectors.slice(1)) {
  const kind = port(id) ?? "belt";
  counts[kind] = (counts[kind] ?? 0) + 1;
  for (const service of ["yard", "base"]) {
    const hops = nearest(id, (to) => [service, "hub"].includes(port(to))).length - 1;
    furthest[service] = Math.max(furthest[service], hops);
  }
  furthest.fuel = Math.max(furthest.fuel, nearest(id, port).length - 1);
  const path = nearest(id, (to) => !port(to));
  furthest.belt = Math.max(furthest.belt, path.length - 1);
  const belt = path.at(-1);
  path.push(...nearest(belt, port).slice(1));
  for (const ship of ships.keys()) for (let drive = 0; drive <= 3; drive++) recover(path, belt, ship, drive);
}
assert.ok(furthest.yard <= 5 && furthest.base <= 5 && furthest.fuel <= 2);
assert.ok(maxTurns <= daily);
console.log({ counts, furthest, flights, jumps, maxTurns, minCashAfterRefuel: minCash });
