// Run with node starhaul-service/traffic-balance.mjs
// No writes or external services. Sample three weeks of traffic, then have
// three and four pilots act on profitable orders during staggered sessions.
import assert from "node:assert/strict";
import {
  apply,
  newPlayer,
  newWorld,
  sectors,
  view,
  fuelCost,
  totalPrice,
  resupplyCost,
  turnsLeft,
} from "../starhaul/game.js";
import { trafficView } from "../starhaul/traffic.js";
import { port } from "../starhaul/ports.js?v=7";

const start = Date.UTC(2027, 0, 1),
  minute = 60000,
  days = 21;
const map = { mapped: sectors.slice(1).map((s) => s.id) };
const groups = [
  { range: [1, 7], visits: 0 },
  { range: [8, 91], visits: 0 },
  { range: [92, 1024], visits: 0 },
];
const world = newWorld();
const samples = days * 24 * 60,
  covered = new Set();
let peak = 0,
  doubles = 0;
for (let t = 0; t < samples; t++) {
  const positions = trafficView(map, world, start + t * minute, "Observer", sectors);
  assert.ok(positions[1]?.length, "Opening sector should have traffic");
  let population = 0;
  for (const [id, list] of Object.entries(positions)) {
    covered.add(id);
    groups.find((group) => id <= group.range[1]).visits++;
    peak = Math.max(peak, list.length);
    population += list.length;
    if (list.length > 1) doubles++;
  }
  assert.equal(population, 84);
}
assert.equal(covered.size, map.mapped.length);
assert.ok(peak <= 2, "Overcrowded sector");
console.log({
  days,
  samples,
  sectorsVisited: covered.size,
  peak,
  averageDoubleOccupancy: (doubles / samples).toFixed(2),
});
console.table(
  groups.map(({ range: [min, max], visits }) => ({
    sectors: min + "–" + max,
    meanOccupied: (visits / samples).toFixed(2),
    encounterRate: ((100 * visits) / samples / (max - min + 1)).toFixed(1) + "%",
  })),
);

// Keep one full order of each good on board. Track each lot separately so
// cargo still in the hold at the end of the run is excluded from sale costs.
const loads = [3, 3, 2, 1];
function restock(stats, w, now, act) {
  const { player: p, lots, name } = stats;
  if (!port(p.sector) || lots.every(Boolean)) return;
  const state = view(p, w, now, name);
  if (state.hostile) return;
  for (const [good, qty] of loads.entries()) {
    const item = state.markets[p.sector][good];
    if (lots[good] || item.buy === null || item.stock < qty) continue;
    const quoted = totalPrice(item, good, qty, true);
    if (quoted > p.credits) continue;
    const before = p.credits;
    act("buy", { good, qty, stock: item.stock, price: item.buy });
    const cost = before - p.credits;
    assert.equal(cost, quoted);
    assert.equal(p.cargo[good], qty);
    lots[good] = { cost, source: p.sector };
    stats.purchases += cost;
  }
}

function flights(count) {
  let seed = 481;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const w = newWorld();
  const pilots = ["Shuttle", "Regional", "Explorer", "Hauler"].slice(0, count).map((name) => ({
    name,
    player: newPlayer(),
    visits: 0,
    encounters: 0,
    orders: 0,
    lots: loads.map(() => null),
    purchases: 0,
    costOfSales: 0,
    profit: 0,
  }));
  for (let session = 0; session < 3 * days; session++) {
    for (const [index, stats] of pilots.entries()) {
      const { name, player: p } = stats;
      let now = start + (session * 480 + index * 33 + Math.floor(random() * 17)) * minute;
      const act = (type, data = {}) => apply(p, w, { type, ...data }, now, name);
      for (let hop = 0; hop < 12; hop++) {
        const links = sectors[p.sector].links;
        const limit = index === 0 ? 7 : index === 1 ? 91 : sectors.length;
        const pool = links.filter((id) => id <= limit);
        const unknown = pool.filter((id) => !p.visited.includes(id));
        const choices = unknown.length ? unknown : pool;
        if (port(p.sector) && p.fuel < 3 * fuelCost(p) && p.credits >= resupplyCost(p)) act("refuel");
        if (p.fuel < fuelCost(p)) act("rescue");
        restock(stats, w, now, act);
        act("jump", { to: choices[Math.floor(random() * choices.length)] });
        assert.ok(turnsLeft(p, now) >= 0 && p.fuel >= 0);
        now += Math.floor((0.3 + random() * 0.5) * minute);
        const nearby = trafficView(p, w, now, name, sectors)[p.sector] || [];
        stats.visits++;
        if (nearby.length) stats.encounters++;
        if (!nearby.length) continue;
        const state = view(p, w, now, name);
        if (state.hostile) continue;
        for (const npc of nearby) {
          if (npc.claimed || npc.departAt <= now + 10000) continue;
          const { good, qty, pay } = npc.offer;
          if (port(p.sector)) assert.equal(state.markets[p.sector][good].buy, null);
          const lot = stats.lots[good];
          if (!lot || lot.cost >= pay) continue;
          assert.notEqual(lot.source, p.sector);
          assert.equal(p.cargo[good], qty);
          const before = p.credits;
          now += 10000;
          act("contact", { id: npc.id });
          assert.equal(p.credits - before, pay);
          assert.equal(p.cargo[good], 0);
          stats.lots[good] = null;
          stats.orders++;
          stats.costOfSales += lot.cost;
          stats.profit += p.credits - before - lot.cost;
        }
      }
    }
  }
  for (const { purchases, costOfSales, lots } of pilots) {
    const unsold = lots.reduce((sum, lot) => sum + (lot?.cost ?? 0), 0);
    assert.equal(purchases, costOfSales + unsold);
  }
  assert.ok(Object.keys(w.contacts).length <= 84);
  console.log({ pilots: count, receiptBytes: JSON.stringify(w.contacts).length });
  console.table(
    pilots.map(({ name, visits, encounters, orders, costOfSales, profit }) => ({
      name,
      visits,
      encounters,
      orders,
      costOfSales,
      profit,
      creditsPerDay: Math.round(profit / days),
    })),
  );
}
flights(3);
flights(4);
