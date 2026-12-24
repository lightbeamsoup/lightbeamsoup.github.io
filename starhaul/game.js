import { friendly, socialView, socialAction, updateChart } from "./social.js";
import { outpostAction, outpostView } from "./outposts.js";
import { contact, trafficView } from "./traffic.js";
import { career, wanted, canFly, patrolWin, raid, hunt, convoyWait, recordPiracy } from "./careers.js?v=4";
import { colonyReport, outfit, raidColony, raidTurns, bombTurns, bombCost } from "./defenses.js?v=4";
import { planetAction, planetView, settle } from "./colonies.js?v=4";
// Shared rules. Only the Worker can commit changes to the multiplayer galaxy.
export const goods = ["Iron ore", "Provisions", "Microchips", "Nova crystals"];
export const sectors = [null];
const names = `Haven Cinder Vesper Relay-7 Viridia Drift Borealis
Axiom Osprey Argo Solstice Eos Praxis Lyra Tempest Kora Gemini Vega Lotus
Titan Sparrow Zenith Hollow Rook Halo Helix Argent Faraday Oasis Io Erebus Kodiak Selene Umbra Kepler Iris Prism
Arcadia Dusk Janus Rift Tidal Cipher Autumn Beacon Tycho Corvus Azure Apex Flux Calypso Peregrine Frontier Ascent Charon Embers Aster Tundra Midas Vortex Orion
Sunfall Tethys Horizon`.split(/\s+/);

function sector(x, y, kind) {
  const id = sectors.length;
  sectors.push({
    id,
    name: names[id - 1] || names[(id - 65) % names.length] + " " + (2 + Math.floor((id - 65) / names.length)),
    x: Math.round(x),
    y: Math.round(y),
    kind,
    links: [],
  });
}
function link(a, b) {
  if (sectors[a].links.includes(b)) return;
  sectors[a].links.push(b);
  sectors[b].links.push(a);
}
sector(0, 0, "haven");
sector(-218, -139, "lava");
sector(165, -170, "purple");
sector(264, 60, "station");
sector(-143, 157, "green");
sector(-355, 42, "belt");
sector(97, 219, "ice");
for (const id of [2, 3, 4, 5]) link(1, id);
for (const [a, b] of [
  [6, 2],
  [2, 3],
  [3, 4],
  [4, 7],
  [7, 5],
  [5, 6],
])
  link(a, b);

// The outer arms fan out in staggered rings. Explicit inner positions make
// the opening chart legible in both wide and narrow windows.
let seed = 181;
const sample = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const types = ["ice", "green", "belt", "lava", "station", "purple", "ice", "belt", "haven"];
let prev = [4, 7, 5, 6, 2, 3];
for (let n = 2; n <= 18; n++) {
  const ids = [];
  for (let j = 0; j < n * 6 && sectors.length <= 1024; j++) {
    const angle = (2 * Math.PI * (j + 0.09 + (sample() - 0.5) * 0.38)) / (n * 6);
    let x = (236 * n + sample() * 65 - 38) * Math.cos(angle);
    let y = (176 * n + sample() * 46 - 26) * Math.sin(angle);
    if (n === 2)
      [x, y] = [
        [465, 16],
        [351, 235],
        [210, 338],
        [0, 333],
        [-218, 360],
        [-392, 231],
        [-555, 21],
        [-419, -141],
        [-225, -310],
        [-45, -269],
        [224, -330],
        [384, -129],
      ][j];
    sector(x, y, types[Math.floor(sample() * types.length)]);
    const id = sectors.length - 1;
    ids.push(id);
    const parent = prev.reduce((a, b) => (distance(a, id) < distance(b, id) ? a : b));
    link(parent, id);
    if (j && sample() > 0.24) link(id - 1, id);
  }
  link(ids.at(-1), ids[0]);
  prev = ids;
}
function distance(a, b) {
  return Math.hypot(sectors[a].x - sectors[b].x, sectors[a].y - sectors[b].y);
}
export const total = sectors.length - 1;
export const hasPort = (id) => sectors[id].kind !== "belt";
export const ships = [
  {
    name: "Kestrel",
    role: "Light trader",
    asset: "ship",
    hold: 30,
    fuel: 5,
    cost: 0,
    berths: 20,
    turns: 2,
    armor: 0,
  },
  {
    name: "Swift",
    role: "Scout",
    asset: "scout",
    hold: 22,
    fuel: 3,
    cost: 7000,
    berths: 10,
    turns: 1,
    armor: 4,
  },
  {
    name: "Bison",
    role: "Freighter",
    asset: "hauler",
    hold: 65,
    fuel: 7,
    cost: 11800,
    berths: 60,
    turns: 3,
    armor: 2,
  },
  {
    name: "Specter",
    role: "Heavy cruiser",
    asset: "cruiser",
    hold: 80,
    fuel: 4,
    cost: 45000,
    berths: 60,
    turns: 2,
    armor: 21,
  },
  {
    name: "Aurora",
    role: "Patrol flagship",
    asset: "aurora",
    hold: 85,
    fuel: 3,
    cost: 0,
    berths: 90,
    turns: 2,
    armor: 30,
    rank: "Marshal",
  },
  {
    name: "Revenant",
    role: "Pirate flagship",
    asset: "revenant",
    raidBonus: 6,
    hold: 120,
    fuel: 3,
    cost: 0,
    berths: 35,
    turns: 1,
    armor: 24,
    rank: "Dreadlord",
  },
];
export const fuelCost = (p) => Math.max(1, ships[p.ship].fuel - p.drive);
export const cargoCount = (p) => p.cargo.reduce((a, b) => a + b, 0);
export const capacity = (p) => ships[p.ship].hold + 10 * p.hold;
export const upgradeCost = (level) => 4000 * 2 ** level;
export const resupplyCost = (p) => (100 - p.fuel) * 5;
export const number = (id) => String(id).padStart(2, "0");

export function newPlayer() {
  return {
    credits: 12500,
    sector: 1,
    fuel: 100,
    cargo: [0, 0, 0, 0],
    hold: 0,
    drive: 0,
    passengers: 0,
    hull: 100,
    day: 0,
    spent: 0,
    evaded: false,
    ship: 0,
    hangar: [0],
    torpedoes: 1,
    colonies: [],
    mapped: [1, 2, 3, 4, 5, 6, 7],
    visited: [1],
    log: ["Flight systems online. Welcome to Haven."],
  };
}
export function newWorld() {
  return { ports: {}, claims: {}, mines: {}, planets: {}, jobs: {}, raids: {} };
}
function requireRule(ok, message) {
  if (!ok) throw Error(message);
}

const supply = {
  haven: [90, 145, 70, 40],
  lava: [160, 46, 79, 104],
  green: [40, 172, 102, 68],
  station: [62, 77, 169, 89],
  purple: [95, 42, 128, 141],
  ice: [135, 112, 42, 149],
};
const interval = 60000;
// Inventories slowly return to their local equilibrium. A unit changes price
// after every fill, equally in both directions, to prevent bulk round trips.
function inventory(id, i, world, now) {
  const target = supply[sectors[id].kind][i] + ((id * 17 + i * 7) % 13) - 6;
  const entry = world.ports[id]?.[i];
  if (!entry) return target;
  const d = target - entry.stock;
  return (
    entry.stock + Math.sign(d) * Math.min(Math.abs(d), Math.max(0, Math.floor((now - entry.at) / interval)))
  );
}
function quote(stock, i) {
  const mid = Math.round([84, 60, 176, 310][i] * (1.6 - stock / 170));
  return { stock, buy: mid + 4, sell: mid - 4 };
}
export function totalPrice(item, i, qty, buy) {
  let sum = 0;
  for (let j = 0; j < qty; j++) {
    const q = quote(item.stock + (buy ? -j : j), i);
    sum += buy ? q.buy : q.sell;
  }
  return sum;
}
function market(world, id, now) {
  return goods.map((_, i) => quote(inventory(id, i, world, now), i));
}

// Freight agents compete for scarce deliveries. A completed contract
// leaves the board for everyone until the agent returns.
export function contract(id, world, now) {
  const names = [
    "Nia Vale",
    "Pax-9",
    "Ada Voss",
    "Riko Sun",
    "Juno Sky",
    "Cal Holt",
    "Mika Ray",
    "Ember Fox",
  ];
  const i = (id * 7 + 1) % 4;
  const qty = 3 + (id % 4);
  return {
    name: names[(id - 1) % names.length],
    good: i,
    qty,
    pay: [145, 108, 284, 490][i] * qty,
    wait: Math.max(0, Math.ceil(((world.jobs[id] || 0) - now) / 1000)),
  };
}
export const daily = 96;
export const dayOf = (now) => Math.floor(now / 86400000);
export const turnsLeft = (p, now) => daily - (dayOf(now) === p.day ? p.spent : 0);
export const repairCost = (p) => (100 - p.hull) * 8;

function raider(id, p, w, now) {
  if (id < 8 || id % 4 !== 1 || (w.raids[id] || 0) > now || (id === p.sector && p.evaded)) return null;
  const tier = (id * 3) % 5;
  return {
    name: ["Ash Jackal", "Night Corsair", "Red Claw", "Void Wasp", "Ghost Talon"][tier],
    damage: Math.max(5, 24 + tier * 5 - ships[p.ship].armor),
    bounty: 580 + 100 * tier,
  };
}
export function view(player, world, now, pilot = "Guest") {
  const markets = {},
    claims = {},
    mines = {};
  const social = socialView(player, world, now, pilot);
  // Alliance data is a revocable overlay. Neither rankings nor discovery
  // rewards use other people's surveys.
  const chart = social.shared.length ? [...player.mapped, ...social.shared] : player.mapped;
  const observer = { ...player, mapped: chart };
  for (const id of chart) {
    if (hasPort(id)) markets[id] = market(world, id, now);
    else mines[id] = Math.max(0, Math.ceil(((world.mines[id] || 0) - now) / 1000));
    if (world.claims[id]) claims[id] = world.claims[id];
  }
  const threats = chart.filter((id) => raider(id, player, world, now));
  return {
    player,
    chart,
    social,
    markets,
    claims,
    mines,
    threats,
    outposts: outpostView(observer, world, now, pilot, sectors),
    traffic: trafficView(observer, world, now, pilot, sectors),
    bulletin: world.bulletin || [],
    reports: world.reports?.["@" + pilot] ?? [],
    serverTime: now,
    career: career(world, pilot),
    wanted: wanted(world),
    convoy: convoyWait(world, player.sector, now),
    available: ships.map((_, i) => player.hangar.includes(i) || canFly(world, pilot, i)),
    hostile: raider(player.sector, player, world, now),
    turns: turnsLeft(player, now),
    planets: planetView(observer, world, now),
    job: contract(player.sector, world, now),
  };
}

export function route(p, target, chart = p.mapped) {
  const known = new Set(chart);
  const queue = [[p.sector]],
    seen = new Set([p.sector]);
  for (const path of queue) {
    for (const next of sectors[path.at(-1)].links) {
      if (seen.has(next)) continue;
      if (next === target) return [...path, next];
      seen.add(next);
      if (known.has(next)) queue.push([...path, next]);
    }
  }
  return [];
}

export function apply(p, w, a, now, pilot = "Guest") {
  const id = p.sector;
  const here = sectors[id];
  const log = (message) => {
    p.log.unshift(message);
    p.log.length = Math.min(30, p.log.length);
  };
  const announce = (text) => {
    w.bulletin ??= [];
    w.bulletin.unshift({ at: now, message: pilot + " " + text });
    if (w.bulletin.length > 24) w.bulletin.pop();
  };
  const spend = (price) => {
    requireRule(p.credits >= price, "Not enough credits.");
    p.credits -= price;
  };
  const foe = raider(id, p, w, now);
  if (foe && !["social", "fight", "evade", "jump", "travel", "repair", "rescue", "refuel"].includes(a.type)) {
    throw Error("Hostile ship! Fight, evade or leave the sector.");
  }
  switch (a.type) {
    case "social":
      log(socialAction(p, w, a, now, pilot));
      break;
    case "outpost":
      log(outpostAction(p, w, a, now, pilot, sectors, capacity(p)));
      if (a.op === "build") announce("opened " + w.outposts[id].name + " in sector " + id + ".");
      break;
    case "contact":
      log(contact(p, w, a, now, pilot, sectors));
      break;
    case "deploy":
    case "recall":
    case "bombard":
    case "raidPlanet": {
      const colony = w.planets?.[id];
      requireRule(id > 7 && colony, "No frontier colony in this sector.");
      const planet = settle(colony, now);
      const ally = friendly(w, pilot, planet.owner);
      if (a.type === "raidPlanet" || a.type === "bombard") {
        requireRule(!ally, "Your alliance protects this planet.");
        const turns = a.type === "bombard" ? bombTurns : raidTurns;
        requireRule(turnsLeft(p, now) >= turns, "Not enough turns to attack this colony.");
        const result = raidColony(p, w, planet, a, now, pilot, ships[p.ship]);
        p.spent = daily - turnsLeft(p, now) + turns;
        p.day = dayOf(now);
        if (result.bomb) {
          recordPiracy(w, pilot, result.bounty);
          log(
            (result.blocked ? "Intercepted at " : "Bombarded ") +
              planet.name +
              ". −" +
              bombCost +
              " cr, −" +
              result.damage +
              " hull, +" +
              result.bounty +
              " cr bounty.",
          );
        } else if (result.loot) {
          recordPiracy(w, pilot, result.bounty);
          log(
            "Raided " +
              planet.name +
              ". +" +
              result.loot +
              " cr, −" +
              result.damage +
              " hull, +" +
              result.bounty +
              " cr bounty.",
          );
        } else {
          log("Raid failed at " + planet.name + ". −" + result.damage + " hull.");
        }
      } else {
        log(outfit(p, planet, a, pilot, ally));
        if (ally)
          colonyReport(w, planet.owner, {
            at: now,
            sector: id,
            support: pilot + " deployed " + a.qty + " " + (a.qty === 1 ? a.unit.slice(0, -1) : a.unit) + ".",
          });
      }
      w.planets[id] = planet;
      break;
    }
    case "hunt":
    case "raid": {
      if (a.type === "hunt")
        requireRule(!friendly(w, pilot, a.target), "You can’t capture a fellow member or ally.");
      requireRule(turnsLeft(p, now) >= 2, "You need 2 turns.");
      const message = a.type === "raid" ? raid(p, w, now, pilot) : hunt(p, w, now, pilot, a.target);
      p.spent = daily - turnsLeft(p, now) + 2;
      p.day = dayOf(now);
      if (a.type === "hunt") announce("collected the bounty on " + a.target + ".");
      else if (career(w, pilot).bounty === 600) announce("raided a convoy and is now wanted.");
      log(message);
      break;
    }
    case "repair": {
      requireRule(p.hull < 100, "Hull is intact.");
      spend(repairCost(p));
      p.hull = 100;
      log("Hull repaired.");
      break;
    }
    case "fight": {
      requireRule(foe, "The raider has left.");
      requireRule(p.hull > foe.damage, "Repair your hull or evade.");
      p.hull -= foe.damage;
      p.credits += foe.bounty;
      w.raids[id] = now + 1800000;
      patrolWin(w, pilot);
      log("Defeated " + foe.name + ". +" + foe.bounty + " cr, −" + foe.damage + " hull.");
      break;
    }
    case "evade": {
      requireRule(foe, "The raider has left.");
      const loss = Math.min(120, p.credits);
      p.credits -= loss;
      p.evaded = true;
      log("Evaded " + foe.name + " using " + loss + " cr of decoys.");
      break;
    }
    case "job": {
      const job = contract(id, w, now);
      requireRule(!job.wait, "This contract was filled.");
      requireRule(p.cargo[job.good] >= job.qty, "Collect the requested cargo first.");
      p.cargo[job.good] -= job.qty;
      p.credits += job.pay;
      w.jobs[id] = now + 300000;
      log("Delivered to " + job.name + " for " + job.pay + " cr.");
      break;
    }
    case "disembark":
    case "board":
    case "land":
    case "torpedo":
    case "found":
    case "aid":
    case "harvest":
    case "production":
    case "develop":
    case "collect":
      log(planetAction(p, w, a, now, pilot, ships[p.ship].berths, capacity(p)));
      if (a.type === "develop" && w.planets[id].owner !== pilot)
        colonyReport(w, w.planets[id].owner, {
          at: now,
          sector: id,
          support: pilot + " upgraded " + a.part + " to level " + w.planets[id][a.part] + ".",
        });
      if (a.type === "found") announce("founded " + w.planets[id].name + " in sector " + id + ".");
      if ((a.type === "land" || a.type === "aid") && w.planets[id].owner !== pilot)
        announce("helped settle " + w.planets[id].name + ".");
      break;
    case "ship": {
      requireRule(
        Number.isInteger(a.index) && !!ships[a.index] && p.ship !== a.index,
        "Choose a different ship.",
      );
      const next = ships[a.index];
      requireRule(p.passengers <= next.berths, "Land your passengers before changing to a smaller ship.");
      requireRule(cargoCount(p) <= next.hold + 10 * p.hold, "Unload excess cargo before switching ships.");
      if (!p.hangar.includes(a.index)) {
        requireRule(canFly(w, pilot, a.index), "Reach the required rank first.");
        spend(next.cost);
        p.hangar.push(a.index);
        if (next.rank) announce("claimed the " + next.name + " flagship.");
      }
      p.ship = a.index;
      log("Transferred to " + next.name + ".");
      break;
    }
    case "travel": {
      const shared = socialView(p, w, now, pilot).shared;
      const chart = p.mapped.concat(shared);
      const path = route(p, a.to, chart);
      requireRule(path.length > 1 && chart.includes(a.to), "Select a mapped sector.");
      requireRule(p.fuel >= (path.length - 1) * fuelCost(p), "Not enough fuel for this route.");
      requireRule(
        turnsLeft(p, now) >= (path.length - 1) * ships[p.ship].turns,
        "Not enough turns for this route.",
      );
      for (const to of path.slice(1)) {
        apply(p, w, { type: "jump", to }, now, pilot);
        if (raider(to, p, w, now)) break;
      }
      break;
    }
    case "jump": {
      requireRule(here.links.includes(a.to), "Choose a connected sector.");
      requireRule(p.fuel >= fuelCost(p), "Refuel your ship before jumping.");
      const turns = ships[p.ship].turns;
      requireRule(turnsLeft(p, now) >= turns, "Out of turns. Your allowance resets at midnight UTC.");
      p.spent = daily - turnsLeft(p, now) + turns;
      p.day = dayOf(now);
      p.evaded = false;
      p.fuel -= fuelCost(p);
      p.sector = a.to;
      const dest = sectors[a.to];
      let message = "Jumped to " + dest.name + ".";
      if (!p.visited.includes(a.to)) {
        p.visited.push(a.to);
        if (!p.mapped.includes(a.to)) p.mapped.push(a.to);
        const first = a.to > 7 && !w.claims[a.to];
        if (first) w.claims[a.to] = pilot;
        const reward = first ? 1500 : 350;
        p.credits += reward;
        message += (first ? " First discovery!" : " Survey complete.") + " +" + reward + " cr";
        if (p.visited.length === total) {
          p.credits += 50000;
          message += " Galaxy charted! +50000 cr";
        }
      }
      updateChart(p, w, pilot);
      log(message);
      break;
    }
    case "sell":
    case "buy": {
      requireRule(hasPort(id), "No trade port in this sector.");
      const { good: i, qty, price } = a;
      requireRule(
        Number.isInteger(i) &&
          i >= 0 &&
          i < goods.length &&
          Number.isSafeInteger(qty) &&
          qty > 0 &&
          qty <= capacity(p),
        "Invalid cargo order.",
      );
      const item = market(w, id, now)[i],
        buy = a.type === "buy";
      requireRule(
        price === item[a.type] && (a.stock === undefined || a.stock === item.stock),
        "Prices changed. Check the latest quote.",
      );
      const cost = totalPrice(item, i, qty, buy);
      if (buy) {
        requireRule(item.stock >= qty, "Insufficient stock.");
        requireRule(cargoCount(p) + qty <= capacity(p), "Insufficient cargo space.");
        spend(cost);
      } else {
        requireRule(p.cargo[i] >= qty, "Not enough cargo to sell.");
        requireRule(item.stock + qty <= 210, "Port storage is full.");
        p.credits += cost;
      }
      p.cargo[i] += buy ? qty : -qty;
      w.ports[id] ??= {};
      w.ports[id][i] = { stock: item.stock + (buy ? -qty : qty), at: now };
      log(
        (buy ? "Bought " : "Sold ") + qty + " × " + goods[i] + " for " + cost + " cr at " + here.name + ".",
      );
      break;
    }
    case "refuel": {
      requireRule(p.fuel < 100, "Fuel tank is full.");
      const cost = resupplyCost(p);
      spend(cost);
      p.fuel = 100;
      log("Refueled for " + cost + " cr.");
      break;
    }
    case "rescue": {
      requireRule(
        p.fuel < fuelCost(p) && p.credits < resupplyCost(p),
        "Emergency fuel is for stranded pilots only.",
      );
      p.fuel = fuelCost(p);
      log("Rescue tug delivered fuel for one jump.");
      break;
    }
    case "upgrade": {
      requireRule(a.part === "hold" || a.part === "drive", "Unknown upgrade.");
      requireRule(p[a.part] < 3, "Already at maximum level.");
      spend(upgradeCost(p[a.part]));
      p[a.part]++;
      log((a.part === "hold" ? "Cargo hold" : "Jump drive") + " upgraded to level " + p[a.part] + ".");
      break;
    }
    case "mine": {
      requireRule(!hasPort(id), "Mining requires an asteroid belt.");
      requireRule(!(w.mines[id] > now), "This belt is regenerating.");
      requireRule(cargoCount(p) + 5 <= capacity(p), "Free up 5 cargo slots.");
      w.mines[id] = now + 120000;
      p.cargo[0] += 4;
      p.cargo[3]++;
      log("Mined 4 iron ore and 1 nova crystal at " + here.name + ".");
      break;
    }
    default:
      throw Error("Unknown command.");
  }
}
