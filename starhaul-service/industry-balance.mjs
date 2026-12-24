// Run with node starhaul-service/industry-balance.mjs. Four pilots, one site,
// three weeks. Fixed starting assets isolate differences in factory output.
import assert from "node:assert/strict";
import { apply, newPlayer, newWorld, ships, view, turnsLeft } from "../starhaul/game.js";
import { bombCost, bombForecast, bombTurns } from "../starhaul/defenses.js";

const start = Date.UTC(2030, 0, 1),
  hour = 3600000,
  days = 21,
  sector = 8;
const names = ["Grove", "Hawk", "Swift", "Kite"];
function run({
  hours = 8,
  factories = 3,
  attack = false,
  line = false,
  fortified = false,
  citadel = 3,
} = {}) {
  const w = newWorld();
  const players = names.map((name, i) => {
    const p = newPlayer();
    p.sector = sector;
    p.mapped.push(sector);
    p.credits = 80000;
    if (i > 0) {
      p.ship = 5;
      p.hangar.push(5);
    }
    return p;
  });
  let now = start;
  const act = (i, a) => apply(players[i], w, a, now, names[i]);
  act(0, { type: "found", name: "Grove" });
  Object.assign(w.planets[sector], { farms: 3, factories, citadel, population: 1000 });
  if (fortified) {
    act(0, { type: "deploy", unit: "fighters", qty: 7 });
    act(0, { type: "deploy", unit: "mines", qty: 6 });
  }
  if (line) act(0, { type: "production", target: sector, enabled: true });
  const initial = players[0].credits;
  const colony = () => view(players[0], w, now, names[0]).planets[sector];
  let strikes = 0,
    locked = 0,
    intercepted = 0,
    repair = 0,
    displaced = 0;
  for (let h = 0; h < days * 24; h++) {
    now = start + h * hour;
    // Cycle through three fully funded pirate flagships every 8 hours.
    // Deliberately ignore their travel costs and stop against certain interception.
    if (attack && h % 8 === 0) {
      const i = 1 + ((h / 8 + Math.floor(h / 72)) % 3);
      const p = players[i],
        c = colony();
      const quote = bombForecast(c, ships[p.ship]);
      const fire = () => act(i, { type: "bombard", target: sector, quote });
      if (c.bombShield > now) {
        const before = JSON.stringify([p, w]);
        assert.throws(fire, /protected/i);
        assert.equal(JSON.stringify([p, w]), before);
        locked++;
      } else if (quote.blocked) {
        intercepted++;
      } else {
        const credits = p.credits,
          turns = turnsLeft(p, now);
        fire();
        assert.equal(p.credits, credits - bombCost);
        assert.equal(turnsLeft(p, now), turns - bombTurns);
        assert.equal(c.population - colony().population, quote.displaced);
        assert.equal(c.cash, colony().cash);
        assert.equal(colony().factories, factories);
        act(i, { type: "repair" });
        repair += credits - bombCost - p.credits;
        displaced += quote.displaced;
        strikes++;
      }
    }
    if ((h + 1) % hours === 0) {
      now += hour;
      if (colony().cash) act(0, { type: "collect" });
    }
  }
  const c = colony();
  assert.equal(c.owner, names[0]);
  assert.equal(c.population, 1000);
  assert.equal(c.disruption ?? 0, 0);
  assert.ok(strikes <= 7);
  return {
    revenue: players[0].credits - initial,
    strikes,
    locked,
    intercepted,
    displaced,
    expense: strikes * bombCost + repair,
    turns: strikes * bombTurns,
    fighters: c.defense.fighters,
  };
}
const rows = [];
for (const [mode, opts] of Object.entries({
  "Unfortified, frequent": { citadel: 0, hours: 1 },
  "Citadel, 3 visits/day": {},
  "Citadel, 1 visit/day": { hours: 24 },
  "Building fighters": { line: true },
  "Full defenses": { fortified: true },
})) {
  const base = run({ factories: 0, hours: opts.hours, citadel: opts.citadel });
  const peace = run(opts),
    war = run({ ...opts, attack: true });
  const lost = peace.revenue - war.revenue;
  const advantage = peace.revenue - base.revenue;
  assert.ok(war.revenue > base.revenue);
  assert.ok(war.expense >= lost);
  assert.ok(!opts.fortified || !lost);
  rows.push({
    mode,
    base: base.revenue,
    peace: peace.revenue,
    war: war.revenue,
    lost,
    advantageLeft: Math.round((100 * (advantage - lost)) / advantage) + "%",
    spent: war.expense,
    strikes: war.strikes,
    cooldowns: war.locked,
    deterred: war.intercepted,
    turns: war.turns,
    fighters: war.fighters,
  });
}
console.table(rows);
