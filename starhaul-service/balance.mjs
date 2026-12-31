// node starhaul-service/balance.mjs [days=60] [jumpsPerSession=12] [players=4]
// WORLDS=1..12 sets the simulated colony target. Set PIVOT=15 for a midcareer
// switch or LATE=15 for a new fourth account on day 15.
// A repeatable, in-memory economy playtest. Every purchase, reward, expense,
// harvest, and move comes from the same apply() as a real multiplayer action.
import assert from "node:assert/strict";
import {
  apply,
  capacity,
  cargoCount,
  daily,
  newPlayer,
  newWorld,
  route,
  scannerPrice,
  sectors,
  ships,
  totalPrice,
  turnsLeft,
  upgradeCost,
  view,
} from "../starhaul/game.js";
import { buildCost, canBoard, settle, torpedoPrice, planetSector } from "../starhaul/colonies.js";
import { withdrawal } from "../starhaul/treasury.js";
import { career } from "../starhaul/careers.js";
import { fighterCap } from "../starhaul/escorts.js";
import { port } from "../starhaul/ports.js?v=10";

const days = Number(process.argv[2] || 60),
  legs = Number(process.argv[3] || 12);
assert.ok(Number.isSafeInteger(days) && days >= 1, "Days must be a positive integer.");
assert.ok(Number.isSafeInteger(legs) && legs >= 1, "Jumps per session must be a positive integer.");
assert.ok(["3", "4"].includes(process.argv[4] ?? "4"), "Choose three or four pilots.");
// Optional career changes use the same pilot and same universe. The late
// pilot begins at Haven, with a fresh account and no retroactive turns.
const pivot = Number(process.env.PIVOT || 0);
const late = Number(process.env.LATE || 0);
const worlds = Number(process.env.WORLDS || 6);
assert.ok(Number.isInteger(worlds) && worlds >= 1 && worlds <= 12);
assert.ok(
  process.argv[4] !== "3" || !(late || pivot),
  "The switch and late-start scenarios need four pilots.",
);
assert.ok(!(late && pivot) && [pivot, late].every((d) => Number.isInteger(d) && d >= 0 && d <= days));
const world = newWorld(),
  start = Date.UTC(2027, 0, 1);
const names = [
  "Glass Bay",
  "Stone Harbor",
  "Keel",
  "Tern",
  "East Point",
  "Wren",
  "Tyne",
  "Vale",
  "Shore",
  "Ark",
  "Anchor",
  "Landing",
];
// Initially follow the same trade lane to open the frontier. Both loops use
// actual adjacent links. A new destination is scouted before its first trade.
const colonyLoop = [1, 4, 8, 19, 18, 3, 4, 7, 10, 11, 12, 5];
const convoyLoop = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
let seed = 583,
  now,
  day;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// The engine can observe all pilots, including those parked offline. The
// simulated captains only see sightings returned by their own sensor view.
const directory = () =>
  players.filter((p) => day >= p.startDay).map(({ name, p }) => ({ name, sector: p.sector }));

class Pilot {
  constructor(name, role) {
    this.name = name;
    this.startDay = role === "trader" && late ? late : 1;
    this.pivotDay = role === "trader" ? late || pivot : 0;
    this.invested = this.collected = this.parts = this.buildings = this.seeds = this.fares = 0;
    this.basis = [[], [], [], []];
    this.role = role;
    this.p = newPlayer();
    if (process.env.ESCORTS === "off") this.p.escort = false;
    this.count = {};
    this.startingCredits = this.p.credits;
    this.net = {};
    this.legs = this.turns = this.daysCapped = this.landed = this.dry = this.marketVisits = this.crowded = 0;
    this.loop = this.shipments = this.dated = 0;
  }
  // Project only known neighboring sectors for cheap quote checks. The
  // authoritative player and persistent chart are passed intact to apply.
  state(all = false) {
    const p = this.p;
    const mapped = all
      ? p.mapped
      : [p.sector, ...sectors[p.sector].links.filter((id) => p.mapped.includes(id))];
    const scouted = all ? p.scouted : p.scouted.filter((id) => sectors[p.sector].links.includes(id));
    return view({ ...p, mapped, scouted }, world, now, this.name, directory());
  }
  act(type, data = {}, category = type) {
    const p = this.p,
      cash = p.credits,
      cargo = [...p.cargo];
    apply(p, world, { type, ...data }, now, this.name, directory());
    this.count[type] = (this.count[type] || 0) + 1;
    this.net[category] = (this.net[category] || 0) + p.credits - cash;
    if (type === "collect") this.collected += p.credits - cash;
    if (type === "develop") this.buildings += cash - p.credits;
    if (type === "torpedo") this.seeds += cash - p.credits;
    if (type === "land") this.fares += p.credits - cash;
    // Keep actual purchase prices for construction inputs. Set aside the oldest
    // materials for building and sell the newer freight first. Mined ore is free.
    for (const [i, before] of cargo.entries()) {
      const removed = before - p.cargo[i];
      if (type === "mine" && removed < 0) this.basis[i].push(...Array(-removed).fill(0));
      if (removed > 0) {
        const used = type === "develop" ? this.basis[i].splice(0, removed) : this.basis[i].splice(-removed);
        assert.equal(used.length, removed);
        if (type === "develop") this.parts += used.reduce((a, b) => a + b, 0);
      }
      if (type !== "buy") assert.equal(this.basis[i].length, p.cargo[i]);
    }
    this.invested = this.buildings + this.seeds + this.parts;
    if (type === "found") this.founded ??= day;
    if (type === "land") this.landed += data.qty;
    assert.ok(p.credits >= 0 && turnsLeft(p, now) >= 0);
    assert.ok(p.cargo.every((n) => n >= 0) && cargoCount(p) <= capacity(p));
    now += 5000;
  }
  trade(type, good, qty, category = "trade") {
    if (!qty) return;
    const item = this.state().markets[this.p.sector][good];
    const old = this.p.credits;
    this.act(type, { good, qty, price: item[type], stock: item.stock }, category);
    if (type === "buy") {
      let charged = 0;
      for (let i = 0; i < qty; i++) {
        const price = totalPrice({ ...item, stock: item.stock - i }, good, 1, true);
        this.basis[good].push(price);
        charged += price;
      }
      assert.equal(old - this.p.credits, charged);
      assert.equal(this.basis[good].length, this.p.cargo[good]);
    }
  }
  unload() {
    const p = this.p,
      { markets, job } = this.state(),
      port = markets[p.sector];
    if (!port) {
      if (this.state().mines[p.sector] === 0 && capacity(p) - cargoCount(p) >= 5) this.act("mine");
      return;
    }
    this.marketVisits++;
    if (port.some((item) => item.stock === 0 || item.stock === 210)) this.dry++;
    if (job.wait) this.crowded++;
    // Haul in the freight before selling excess cargo to the public port.
    // Settlers set aside one construction kit across stops on the circuit.
    const kit = this.role === "settler" ? [4, 4, 2, 1] : [0, 0, 0, 0];
    if (!job.wait && p.cargo[job.good] >= job.qty + kit[job.good]) this.act("job", {}, "jobs");
    p.cargo.forEach((qty, i) =>
      this.trade("sell", i, Math.min(Math.max(0, qty - kit[i]), 210 - port[i].stock)),
    );
    if (this.role === "settler") {
      for (const [i, item] of this.state().markets[p.sector].entries()) {
        const qty = Math.min(kit[i] - p.cargo[i], item.stock, capacity(p) - cargoCount(p));
        if (qty > 0 && item.buy !== null && totalPrice(item, i, qty, true) <= p.credits - 4000)
          this.trade("buy", i, qty, "settlement");
      }
    }
  }
  shipment(to) {
    const p = this.p,
      { markets } = this.state();
    const from = markets[p.sector],
      dest = markets[to];
    if (!dest || !from) return { profit: 0 };
    // Choose one commodity with a positive marginal spread after slippage.
    let best = { profit: 0 };
    for (const [i, item] of from.entries()) {
      if (item.buy === null || item.buy >= dest[i].sell) continue;
      const limit = Math.min(item.stock, 210 - dest[i].stock, capacity(p) - cargoCount(p));
      let profit = 0;
      for (let qty = 1; qty <= limit; qty++) {
        const cost = totalPrice(item, i, qty, true);
        const gain = totalPrice(dest[i], i, qty, false) - cost;
        if (cost > p.credits - 1000 || gain <= profit) break;
        profit = gain;
        if (profit > best.profit) best = { profit, qty, i };
      }
    }
    return best;
  }
  outfit() {
    const p = this.p,
      here = port(p.sector);
    if (
      this.role === "settler" &&
      (here === "hub" || here === "base") &&
      p.colonies.length < worlds &&
      !p.torpedoes &&
      p.credits >= torpedoPrice + 4000
    )
      this.act("torpedo", {}, "settlement");
    if (
      (here === "hub" || here === "base") &&
      ["patrol", "pirate"].includes(this.role) &&
      process.env.ESCORTS !== "off"
    ) {
      const fill = Math.min(fighterCap(p.ship), 60) - p.fighters;
      if (fill > 0 && p.credits >= fill * 40 + 4000)
        this.act("stock", { unit: "fighters", qty: fill }, "fighters");
      if (!p.escort) this.act("escort", { enabled: true });
    }
    if (here !== "hub") return;
    const available = this.state().available;
    const flagship = this.role === "pirate" ? 5 : 4;
    let index = this.role === "patrol" ? 1 : 2;
    if (available[flagship]) index = flagship;
    else if (p.credits > ships[3].cost + 15000 || p.ship === 3) index = 3;
    if (
      index !== p.ship &&
      p.credits >= ships[index].cost + 4500 &&
      p.passengers <= ships[index].berths &&
      cargoCount(p) <= ships[index].hold + 10 * p.hold
    ) {
      this.act("ship", { index }, "equipment");
      if (index >= 4 && !this.elite) this.elite = day;
    }
    if (["trader", "patrol"].includes(this.role) && !p.scanner && p.credits >= scannerPrice + 6000)
      this.act("upgrade", { part: "scanner" }, "equipment");
    for (const part of ["hold", "drive"]) {
      if (p[part] < 3 && p.credits >= upgradeCost(p[part]) + 12000)
        this.act("upgrade", { part }, "equipment");
    }
  }
  colony() {
    const p = this.p,
      id = p.sector;
    if (canBoard(id)) {
      const qty = ships[p.ship].berths - p.passengers;
      const need = Object.values(this.state(true).planets)
        .filter((planet) => planet.owner === this.name)
        .reduce((total, planet) => total + planet.capacity - planet.population, 0);
      const board = p.colonies.length < worlds ? qty : Math.min(qty, need - p.passengers);
      if (board > 0) this.act("board", { qty: board });
      return;
    }
    if (id < 8 || !colonyLoop.includes(id)) return;
    const sites = p.colonies.filter((k) => planetSector(k) === id);
    // Establish one colony on each of the six frontier sites before adding
    // a second orbit on a later circuit. The game enforces the five-orbit cap.
    const canExpand = sites.length === 0 || (p.colonies.length >= 6 && sites.length === 1);
    if (canExpand && p.colonies.length < worlds && p.torpedoes) {
      this.act("found", { name: this.name + " " + names[p.colonies.length] });
      sites.push(p.colonies.at(-1));
    }
    for (const key of sites) {
      const planet = this.state().planets[key];
      const qty = Math.min(p.passengers, planet.capacity - planet.population);
      if (qty > 0) this.act("land", { qty, planet: key }, "settlement");
      if (planet.cash) this.act("collect", { planet: key }, "settlement");
      for (const part of ["farms", "factories", "citadel"]) {
        const recipe = buildCost(part, planet[part]);
        if (!recipe || recipe.credits > p.credits - 3000 || recipe.cargo.some((q, i) => p.cargo[i] < q))
          continue;
        this.act("develop", { part, planet: key }, "settlement");
      }
    }
  }
  combat() {
    const p = this.p,
      state = this.state();
    if (p.hull <= 70 && port(p.sector)) this.act("repair", {}, "combat");
    if (state.hostile) {
      const evade = this.role === "pirate" || p.hull <= state.hostile.damage;
      this.act(evade ? "evade" : "fight", { boss: state.hostile.boss }, "combat");
    }
    if (p.sector < 8 || turnsLeft(p, now) < 2) return;
    if (this.role === "pirate" && !state.convoy && p.hull > 18) this.act("raid");
    // Offline bounty capture requires the other pilot's actual frontier location.
    if (this.role === "patrol" && p.hull > 24) {
      const target = state.wanted.find((w) => state.intel[p.sector].pilots.includes(w.name));
      if (target) this.act("hunt", { target: target.name });
    }
  }
  destination() {
    const p = this.p,
      id = p.sector,
      links = sectors[id].links;
    if (this.role === "settler") {
      // Relay-7 (#4) appears twice. A sector lookup on every jump would
      // retrace only the first half of the loop and miss three colonies.
      if (colonyLoop[this.loop] !== id) this.loop = colonyLoop.indexOf(id);
      if (this.loop < 0) return route(p, 1)[1];
      this.loop = (this.loop + 1) % colonyLoop.length;
      return colonyLoop[this.loop];
    }
    if (this.role === "pirate") {
      if (id < 8) return id === 1 ? 4 : 8;
      return convoyLoop[(convoyLoop.indexOf(id) + 1) % convoyLoop.length];
    }
    if (this.role === "patrol") {
      // Sweep the convoy lane first. A wanted pilot's sector is not a
      // navigation target until this patrol has actually charted it.
      if (this.legs < 13) {
        if (id < 8) return id === 1 ? 4 : 8;
        return convoyLoop[(convoyLoop.indexOf(id) + 1) % convoyLoop.length];
      }
      const state = this.state(true);
      const target = state.wanted.find((w) => w.sector >= 8);
      if (target) {
        const path = route(p, target.sector, state.chart);
        if (path.length > 1 && path.length <= 20) return path[1];
      }
      if (state.wanted.length) {
        // Lost sight of the target. Sweep the known convoy lane again.
        if (convoyLoop.includes(id)) return convoyLoop[(convoyLoop.indexOf(id) + 1) % convoyLoop.length];
        const path = route(p, 8, state.chart);
        if (path.length > 1 && path.length <= 12) return path[1];
      }
      // Explore nearby sectors, prioritizing known hostiles on the return.
      const targets = state.threats;
      const score = (to) => (!p.visited.includes(to) ? 6 : 0) + (targets.includes(to) ? 4 : 0) + random();
      const options = links.map((to) => ({ to, score: score(to) }));
      return options.sort((a, b) => b.score - a.score)[0].to;
    }
    const options = links.map((to) => ({ to, profit: this.shipment(to).profit }));
    const best = options.sort((a, b) => b.profit - a.profit)[0];
    const frontier = links.find((to) => !p.visited.includes(to));
    return frontier && (best.profit < 500 || random() < 0.1) ? frontier : best.to;
  }
  session() {
    const p = this.p;
    for (let i = 0; i <= legs; i++) {
      this.combat();
      this.unload();
      this.outfit();
      if (this.role === "settler") this.colony();
      if (i === legs || turnsLeft(p, now) < ships[p.ship].turns) break;
      // Both trader and patrol invest in frequent scanning. Other pilots estimate
      // demand using the prices they saw on their previous visit.
      if (p.scanner && turnsLeft(p, now) > ships[p.ship].turns) {
        const { intel } = this.state();
        if (sectors[p.sector].links.some((id) => !intel[id] || now - intel[id].at > 600000)) this.act("scan");
      }
      const to = this.destination(),
        { qty, i: good } = this.shipment(to);
      if (qty) {
        const report = this.state().intel[to];
        assert.ok(report && report.at <= now, "Shipment needs a dated market report.");
        this.shipments++;
        if (now - report.at > 600000) this.dated++;
        this.trade("buy", good, qty);
      }
      this.act("jump", { to }, "surveys");
      this.legs++;
    }
  }
  assets() {
    const p = this.p;
    // Equipment at purchase price plus liquid credits and the net amount
    // available if every remaining treasury were collected today.
    // Excludes unsold cargo and the hypothetical resale value of colonies.
    const shipsPaid = p.hangar.reduce((sum, i) => sum + ships[i].cost, 0);
    const treasury = Object.values(world.planets)
      .filter((planet) => planet.owner === this.name)
      .reduce((s, x) => s + settle(x, now).cash, 0);
    return (
      p.credits +
      shipsPaid +
      withdrawal(p, treasury, now).net +
      (p.scanner ? scannerPrice : 0) +
      [p.hold, p.drive].reduce(
        (s, lvl) => s + Array.from({ length: lvl }, (_, i) => upgradeCost(i)).reduce((a, b) => a + b, 0),
        0,
      )
    );
  }
}

const pirate = new Pilot("Vex", "pirate");
const players = [
  new Pilot("Jade", "trader"),
  new Pilot("Sol", "settler"),
  pirate,
  new Pilot("Lynx", "patrol"),
];
// Three-player runs omit the trader so both sides of the bounty system and
// the colony loop are still exercised.
if (process.argv[4] === "3") players.shift();
console.log({ days, legs, pilots: players.length, daily, sessions: 3 });
for (day = 1; day <= days; day++) {
  for (const hour of [6, 12, 18]) {
    for (const [i, player] of players.entries()) {
      if (day < player.startDay) continue;
      if (day === player.pivotDay && player.role === "trader") {
        player.changedAt = player.p.credits;
        player.role = "settler";
        player.loop = colonyLoop.indexOf(player.p.sector);
      }
      const session = start + ((day - 1) * 24 + hour + i) * 3600000;
      assert.ok(!now || session >= now, "Overlapping sessions, lower the jump count");
      now = session;
      player.session();
    }
  }
  for (const pilot of players) {
    if (day < pilot.startDay) continue;
    if (pilot.founded && pilot.collected >= pilot.invested && pilot.invested > 0) pilot.payback ??= day;
    else pilot.payback = undefined;
    if (day === 30)
      pilot.day30 = {
        credits: pilot.p.credits,
        invested: pilot.invested,
        treasury: pilot.collected,
        planets: pilot.p.colonies.length,
      };
    const left = turnsLeft(pilot.p, now);
    pilot.turns += daily - left;
    if (left < ships[pilot.p.ship].turns) pilot.daysCapped++;
  }
  if ([1, 7, 14, 21, 30, 45, 60, days].includes(day))
    console.log(
      "Day",
      day,
      "credits:",
      players.map((player) => [player.name, player.startDay <= day ? player.p.credits : null]),
    );
}
const result = players.map((pilot) => {
  const { p, role, name, count, legs, elite, landed, turns, daysCapped, dry } = pilot;
  const { rank, kills, raids, hunts, standing, infamy, captures } = career(world, name);
  assert.equal(p.credits, pilot.startingCredits + Object.values(pilot.net).reduce((a, b) => a + b, 0));
  assert.ok(turns <= daily * (days - pilot.startDay + 1));
  if (pilot.pivotDay) assert.equal(role, "settler");
  assert.ok(p.colonies.length <= worlds);
  if (pilot.founded && days - pilot.founded >= 30 && legs >= 12) {
    assert.equal(p.colonies.length, worlds, "The standard settler circuit should reach its target.");
    assert.equal(new Set(p.colonies.map(planetSector)).size, Math.min(6, worlds));
  }
  return {
    role,
    credits: p.credits,
    assets: pilot.assets(),
    ship: ships[p.ship].name,
    rank,
    elite,
    kills,
    raids,
    hunts,
    standing,
    infamy,
    captures,
    jumps: legs,
    mapped: p.mapped.length,
    colonies: p.colonies.length,
    landed,
    jobs: count.job || 0,
    dry,
    turns,
    daysCapped,
    busy: pilot.crowded,
    ports: pilot.marketVisits,
    scans: count.scan || 0,
    shipments: pilot.shipments,
    olderThan10m: pilot.dated,
    payback: pilot.payback,
    fighterCost: -(pilot.net.fighters || 0),
  };
});
console.table(result, [
  "role",
  "credits",
  "assets",
  "ship",
  "rank",
  "elite",
  "jumps",
  "mapped",
  "turns",
  "daysCapped",
]);
console.table(result, [
  "role",
  "standing",
  "infamy",
  "kills",
  "raids",
  "hunts",
  "captures",
  "colonies",
  "landed",
  "jobs",
  "dry",
  "busy",
  "ports",
]);
console.table(result, ["role", "scans", "shipments", "olderThan10m", "payback", "fighterCost"]);
// 'dry' counts visits with a full or depleted commodity, 'busy' counts
// unavailable contracts. 'elite' is the first day flying a prestige ship.
console.table(
  players.map((pilot) => ({
    role: pilot.role,
    ...Object.fromEntries(Object.entries(pilot.net).filter(([, delta]) => delta !== 0)),
  })),
);
const spread = (key) => {
  const values = result.map((r) => r[key]);
  return (Math.max(...values) / Math.min(...values)).toFixed(2);
};
console.log("Max/min", {
  credits: spread("credits"),
  assets: spread("assets"),
  worldBytes: JSON.stringify(world).length,
  ports: Object.keys(world.ports).length,
});

const summary = players.map((p, i) => ({
  pilot: p.name,
  role: p.role,
  start: p.startDay,
  changedAt: p.changedAt,
  day30: p.day30,
  seeds: p.seeds,
  buildings: p.buildings,
  parts: p.parts,
  fares: p.fares,
  credits: p.p.credits,
  assets: result[i].assets,
  turns: p.turns,
  colonies: p.p.colonies.length,
  first: p.founded,
  payback: p.payback,
  invested: p.invested,
  treasury: p.collected,
  net: p.net,
  surplus: p.collected - p.invested,
  roiPercent: p.invested ? Math.round((100 * (p.collected - p.invested)) / p.invested) : null,
}));
console.table(
  summary.filter((p) => p.invested),
  [
    "pilot",
    "colonies",
    "buildings",
    "seeds",
    "parts",
    "invested",
    "treasury",
    "payback",
    "surplus",
    "roiPercent",
  ],
);
console.log("FINAL", JSON.stringify(summary));
