// node starhaul-service/logistics-balance.mjs
// Worst-case escape routes on a charted galaxy. No discovery bonuses,
// spare cargo, fighters, credits or turns, and only one hull point.
import assert from "node:assert/strict";
import {
  apply,
  daily,
  dayOf,
  newPlayer,
  newWorld,
  sectors,
  ships,
  turnsLeft,
  view,
} from "../starhaul/game.js";
import { port, deepDock, serviceAt } from "../starhaul/ports.js?v=10";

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
  minCash = Infinity,
  minAfterRepair = Infinity;
function recover(path, belt, ship) {
  // Previsit the whole route so none of these jumps pays out survey credits.
  const known = [...new Set(path)];
  const p = {
    ...newPlayer(),
    ship,
    hangar: ship ? [0, ship] : [0],
    sector: path[0],
    fighters: 0,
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
  let evasions = 0;
  const evade = () => {
    if (local().hostile) {
      act("evade");
      evasions++;
    }
  };
  // Even a broke pilot can escape once the next UTC day begins.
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
    act("jump", { to });
    assert.equal(p.credits, 0);
    jumps++;
  }
  assert.ok(port(p.sector));
  evade();
  for (const good of [0, 3]) {
    const { sell, stock } = local().markets[p.sector][good];
    act("sell", { good, qty: p.cargo[good], price: sell, stock });
  }
  minCash = Math.min(minCash, p.credits);
  act("repair");
  assert.equal(p.hull, 100);
  assert.ok(p.credits >= 0);
  minAfterRepair = Math.min(minAfterRepair, p.credits);
  const spent = (path.length - 1) * ships[ship].turns + evasions;
  assert.equal(turnsLeft(p, now), daily - spent);
  maxTurns = Math.max(maxTurns, spent);
  flights++;
}

const counts = {},
  furthest = { repair: 0, dock: 0, base: 0, belt: 0 };
const docks = new Set(sectors.slice(1).map((s) => deepDock({ dockSeed: s.id })));
for (const sector of sectors.slice(1)) {
  const id = sector.id;
  const kind = port(id) ?? sector.kind;
  counts[kind] = (counts[kind] ?? 0) + 1;
  // Use only the fixed dock at Haven here. Every possible second dock
  // can only shorten these routes.
  furthest.dock = Math.max(furthest.dock, nearest(id, (to) => to === 1).length - 1);
  furthest.base = Math.max(
    furthest.base,
    nearest(id, (to) => ["hub", "base"].includes(serviceAt(to, null))).length - 1,
  );
  furthest.repair = Math.max(furthest.repair, nearest(id, port).length - 1);
  const path = nearest(id, (to) => sectors[to].kind === "belt");
  furthest.belt = Math.max(furthest.belt, path.length - 1);
  const belt = path.at(-1);
  path.push(...nearest(belt, port).slice(1));
  for (const ship of ships.keys()) recover(path, belt, ship);
}
assert.deepEqual(counts, { hub: 2, base: 12, trade: 242, belt: 128, empty: 640 });
assert.ok(furthest.repair <= 4 && furthest.base <= 11 && furthest.belt <= 6 && furthest.dock <= 19);
assert.ok(maxTurns <= daily);
console.log({ counts, furthest, possibleDocks: docks.size, flights, jumps, maxTurns, minCash, minAfterRepair });
