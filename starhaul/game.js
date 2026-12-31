import { buyCargo, loadCargo, sellCargo } from "./ledger.js?v=12";
import { coverageFor, switchRelay } from "./relays.js";
import { escortPreview, resolveEscort, fighterCap, fitBay, orderWing } from "./escorts.js?v=10";
import { configureRegions, hasRaider, region, wormhole } from "./regions.js";
import { fastestCourse } from "./courses.js?v=15";
import { shipLoss, reclaimShip } from "./recovery-yard.js?v=11";
import { demand, exportsAt, targetStock } from "./commerce.js?v=10";
import { configurePorts, checkService, deepDock } from "./ports.js?v=10";
import { bossAt, bossReports, cachePortReports, winRaider } from "./bosses.js?v=15";
import { buildGate, gateView, gateExit, gateTurns, gateCost } from "./gates.js?v=15";
import { resolveConquest, conquestTurns, siegeTurns } from "./conquest.js?v=15";
import { planetKey, planetSector } from "./planets.js?v=7";
import { observe, sensorView } from "./intel.js?v=10";
import { friendly, socialView, socialAction, updateChart } from "./social.js?v=10";
import { outpostAction, outpostView } from "./outposts.js?v=12";
import { contact, trafficView } from "./traffic.js?v=12";
import { career, wanted, canFly, patrolWin, raid, hunt, convoyWait, convoyBounty, recordPiracy } from "./careers.js?v=10";
import {
  equipment,
  unitCap,
  colonyReport,
  outfit,
  raidColony,
  raidTurns,
  bombTurns,
  bombCost,
} from "./defenses.js?v=15";
import { planetAction, planetView, settle } from "./colonies.js?v=15";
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
export const hasPort = (id) => sectors[id].kind !== "belt" && sectors[id].kind !== "empty";
export const ships = [
  {
    name: "Kestrel",
    role: "Light trader",
    asset: "ship",
    hold: 30,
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
    cost: 0,
    berths: 35,
    turns: 1,
    armor: 24,
    rank: "Dreadlord",
  },
];
export const cargoCount = (p) => p.cargo.reduce((a, b) => a + b, 0);
export const capacity = (p) => ships[p.ship].hold + 10 * p.hold;
export const upgrades = {
  hold: ["Cargo hold", "+10 cargo slots"],
  drive: ["Probe drive", "+1 jump of probe range"],
  plating: ["Hull plating", "+2 armor and +5% fighter rating"],
};
export const armor = (p, ship = ships[p.ship]) => ship.armor + 2 * (p.plating ?? 0);
export const upgradeCost = (level) => 4000 * 2 ** level;
configureRegions(sectors);
configurePorts(sectors);
export const scannerPrice = 4000;
export const probeRange = 4;
export const rangeFor = (p) => probeRange + (p.drive ?? 0);
export const supplies = {
  fighters: { label: "Fighters", price: equipment.fighters.cost, cap: fighterCap(0) },
  mines: { label: "Mines", price: equipment.mines.cost, cap: unitCap },
  probes: { label: "Probes", price: 250, cap: 8 },
  bombs: { label: "Bombs", price: bombCost, cap: 3 },
};
export const number = (id) => String(id).padStart(2, "0");

export function newPlayer() {
  return {
    credits: 12500,
    sector: 1,
    cargo: [0, 0, 0, 0],
    trades: [],
    hold: 0,
    drive: 0,
    plating: 0,
    passengers: 0,
    hull: 100,
    day: 0,
    spent: 0,
    evaded: false,
    ship: 0,
    hangar: [0],
    torpedoes: 1,
    fighters: 20,
    escort: true,
    wing: 0,
    mines: 2,
    bombs: 0,
    probes: 1,
    scanner: false,
    scouted: [],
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

const interval = 60000;
// Inventories slowly return to their local equilibrium. A unit changes price
// after every fill, equally in both directions, to prevent bulk round trips.
function inventory(id, i, world, now) {
  const target = targetStock(sectors[id], i);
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
function marketQuote(stock, i, id) {
  const item = quote(stock, i);
  if (!exportsAt(sectors[id]).includes(i)) item.buy = null;
  return item;
}
export const portCapacity = 210;
export function unitPrices(item, i, qty, buy) {
  return Array.from({ length: qty }, (_, j) => {
    const q = quote(item.stock + (buy ? -j : j), i);
    return buy ? q.buy : q.sell;
  });
}
export function totalPrice(item, i, qty, buy) {
  if (buy && item.buy === null && qty > 0) return Infinity;
  return unitPrices(item, i, qty, buy).reduce((sum, price) => sum + price, 0);
}
function market(world, id, now) {
  return goods.map((_, i) => marketQuote(inventory(id, i, world, now), i, id));
}

// Freight agents compete for scarce deliveries. A completed contract
// leaves the board for everyone until the agent returns.
export function contract(id, world, now) {
  if (sectors[id].kind === "empty") return null;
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
  const i = demand(sectors[id]);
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

export const lastStandTurns = 3;
function raider(id, p, w, now) {
  if (id === p.sector && p.evaded) return null;
  const leader = bossAt(w, id, now);
  if (!leader && (!hasRaider(id) || (w.raids[id] || 0) > now)) return null;
  const tier = (id * 3) % 5;
  const hot = region(id).danger === "hot";
  const fighters = 8 + tier * 2 + (hot ? 2 : 0);
  const escort = escortPreview(p, leader?.strike ?? fighters * 3, armor(p));
  return {
    name: leader?.name ?? ["Ash Jackal", "Night Corsair", "Red Claw", "Void Wasp", "Ghost Talon"][tier],
    incoming: escort.incoming,
    escort,
    damage: escort.damage,
    bounty: leader?.bounty ?? (783 + 135 * tier + (hot ? 250 : 0)),
    ...(leader && { boss: leader.boss }),
  };
}
const instruments = {
  sectors,
  quotes: market,
  quote: marketQuote,
  enemy: raider,
  traffic: trafficView,
  colonies: planetView,
  outpost: outpostView,
  contract,
};
function knownChart(player, social, coverage, gates) {
  return [
    ...new Set([
      ...player.mapped,
      ...(player.scouted ?? []),
      ...social.shared,
      ...Object.keys(coverage.sites).map(Number),
      ...gates.flatMap(({ a, b }) => [planetSector(a), planetSector(b)]),
    ]),
  ];
}

export function view(player, world, now, pilot = "Guest", directory = []) {
  const social = socialView(player, world, now, pilot);
  const coverage = coverageFor(player, world, pilot);
  const gates = gateView(world, pilot);
  const chart = knownChart(player, social, coverage, gates);
  const dock = deepDock(world);
  const sensors = sensorView(player, world, now, pilot, chart, social, directory, instruments, coverage);
  const { intel: privateRecords, relayArchive, relays, bossIntel, ...publicShip } = player;
  // A conquest updates the world even while the previous owner is offline.
  // Expose installation readiness without granting a live market or unit feed.
  const gateSites = Object.entries(world.planets ?? {})
    .filter(([, c]) => c.owner === pilot)
    .map(([key, c]) => ({ key: Number(key), name: c.name, citadel: c.citadel, linked: !!c.gate }));
  const sieges = Object.entries(world.planets ?? {})
    .filter(([, c]) => c.siege?.expires > now && (c.owner === pilot || c.siege.attacker === pilot))
    .map(([key, c]) => ({ key: Number(key), name: c.name, owner: c.owner, ...c.siege }))
    .sort((a, b) => a.opens - b.opens);
  publicShip.colonies = (player.colonies ?? []).filter((key) => world.planets?.[key]?.owner === pilot);
  const sightings = new Map();
  for (const [id, report] of Object.entries(sensors.intel))
    for (const name of report.pilots) sightings.set(name, +id);
  return {
    player: publicShip,
    gateSites,
    sieges,
    gates,
    bossReports: bossReports(player, world, now, hasPort(player.sector)),
    chart,
    deepDock: chart.includes(dock) ? dock : null,
    social,
    ...sensors,
    coverage,
    bulletin: world.bulletin || [],
    reports: world.reports?.["@" + pilot] ?? [],
    serverTime: now,
    career: career(world, pilot),
    wanted: wanted(world).map((entry) => ({
      ...entry,
      sector: entry.name === pilot ? player.sector : sightings.get(entry.name),
    })),
    convoy: convoyWait(world, player.sector, now),
    available: ships.map(
      (_, i) => !player.wrecks?.includes(i) && (player.hangar.includes(i) || canFly(world, pilot, i)),
    ),
    hostile: raider(player.sector, player, world, now),
    turns: turnsLeft(player, now),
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

export function plotFlight(p, target, chart = p.mapped, gates = []) {
  return fastestCourse(sectors, p.sector, target, chart, ships[p.ship].turns, gates);
}

export function apply(p, w, a, now, pilot = "Guest", directory = []) {
  const before = p.sector;
  const building = a.type === "found" || (a.type === "outpost" && a.op === "build");
  const previous = building ? coverageFor(p, w, pilot).active : null;
  runCommand(p, w, a, now, pilot, directory);
  if (building) p.relays = coverageFor({ relays: previous }, w, pilot).active;
  if (a.type === "travel") return; // Each successful leg records its own visit.
  if (hasPort(before) || hasPort(p.sector)) cachePortReports(p, w, now);
  if (p.colonies?.some((key) => w.planets?.[key]?.owner !== pilot))
    p.colonies = p.colonies.filter((key) => w.planets?.[key]?.owner === pilot);
  p.intel ??= {};
  if (before !== p.sector)
    p.intel[before] = { ...observe(w, before, now, "visit", directory, pilot, instruments), departed: true };
  p.intel[p.sector] = observe(w, p.sector, now, "visit", directory, pilot, instruments);
  if (p.relayArchive) delete p.relayArchive[p.sector];
}

export function probePath(p, to) {
  if (!Number.isInteger(to) || !sectors[to] || to === p.sector) return [];
  let queue = [[p.sector]],
    seen = new Set([p.sector]);
  for (const path of queue) {
    if (path.length > rangeFor(p)) break;
    for (const id of sectors[path.at(-1)].links) {
      if (seen.has(id)) continue;
      if (id === to) return [...path, id];
      seen.add(id);
      queue.push([...path, id]);
    }
  }
  return [];
}

function runCommand(p, w, a, now, pilot, directory) {
  const id = p.sector;
  const here = sectors[id];
  const log = (message) => {
    (p.logTimes ??= []).unshift(now);
    if (p.logTimes.length > 60) p.logTimes.pop();
    p.log.unshift(message);
    p.log.length = Math.min(60, p.log.length);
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
  if (
    foe &&
    !["social", "escort", "fight", "evade", "jump", "travel", "repair"].includes(a.type)
  ) {
    throw Error("Hostile ship! Fight, evade or leave the sector.");
  }
  checkService(id, a.type, deepDock(w));
  switch (a.type) {
    case "relay": {
      switchRelay(p, w, pilot, a);
      // Save the last received report privately. Crew members retain the
      // last actual visit or scan, never a snapshot of a private feed.
      p.relayArchive ??= {};
      p.relayArchive[a.replace] = observe(w, a.replace, now, "archive", directory, pilot, instruments);
      log("Live coverage moved from " + sectors[a.replace].name + " to " + here.name + ".");
      break;
    }
    case "escort":
      log(orderWing(p, a.enabled, a.qty));
      break;
    case "reload": {
      const before = p.fighters ?? 0;
      requireRule(
        p.reserveFighters > 0 && before < fighterCap(p.ship),
        "Check your reserve and fighter bays.",
      );
      fitBay(p, p.ship);
      log("Loaded " + (p.fighters - before) + " fighters from reserve.");
      break;
    }
    case "stock": {
      requireRule(typeof a.unit === "string" && Object.hasOwn(supplies, a.unit), "Select equipment.");
      const spec = supplies[a.unit];
      const carried = p[a.unit] ?? 0;
      const cap = a.unit === "fighters" ? fighterCap(p.ship) : spec.cap;
      requireRule(
        Number.isSafeInteger(a.qty) && a.qty > 0 && a.qty <= cap - carried,
        "Check your equipment capacity.",
      );
      spend(a.qty * spec.price);
      p[a.unit] = carried + a.qty;
      log("Loaded " + spec.label.toLowerCase() + " × " + a.qty + ". −" + a.qty * spec.price + " cr.");
      break;
    }
    case "probe":
    case "scan": {
      const probing = a.type === "probe";
      requireRule(
        probing ? p.probes > 0 : p.scanner,
        probing ? "Buy a probe at a military base." : "Install a scanner at a shipyard.",
      );
      const targets = probing ? probePath(p, a.to).slice(1) : here.links;
      requireRule(targets.length, "Choose a different sector within " + rangeFor(p) + " jumps.");
      const left = turnsLeft(p, now);
      requireRule(left > 0, "Out of turns. Your allowance resets at midnight UTC.");
      p.day = dayOf(now);
      p.spent = daily - left + 1;
      if (probing) p.probes--;
      p.scouted ??= [];
      p.intel ??= {};
      for (const target of targets) {
        if (!p.mapped.includes(target) && !p.scouted.includes(target)) p.scouted.push(target);
        p.intel[target] = observe(w, target, now, a.type, directory, pilot, instruments);
        if (p.relayArchive) delete p.relayArchive[target];
      }
      updateChart(p, w, pilot);
      log(
        (probing ? "Probe" : "Scan") +
          " reported on " +
          targets.length +
          " sector" +
          (targets.length === 1 ? "" : "s") +
          ". −1 turn.",
      );
      break;
    }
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
    case "buildGate": {
      const to = buildGate(p, w, pilot, a);
      log("Linked " + w.planets[a.planet].name + " to " + w.planets[a.other].name +
        " (#" + to + "). −" + gateCost.toLocaleString("en-US") + " cr, −1 wormhole pair.");
      break;
    }
    case "breach":
    case "conquer": {
      const left = turnsLeft(p, now);
      log(resolveConquest(p, w, pilot, a, now, left));
      p.spent = daily - left + (a.type === "breach" ? siegeTurns : conquestTurns);
      p.day = dayOf(now);
      break;
    }
    case "deploy":
    case "recall":
    case "bombard":
    case "raidPlanet": {
      const key = planetKey(p, w, a);
      const colony = w.planets?.[key];
      requireRule(id > 7 && colony, "No frontier colony in this sector.");
      const planet = settle(colony, now);
      const ally = friendly(w, pilot, planet.owner);
      if (a.type === "raidPlanet" || a.type === "bombard") {
        requireRule(!ally, "Your alliance protects this planet.");
        requireRule(!planet.siege, "This colony is under siege.");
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
              ". −1 bomb, −" +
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
        const deployed = outfit(p, planet, a, pilot, ally);
        if (planet.siege && a.type === "deploy") {
          colonyReport(w, planet.siege.attacker, {
            at: now, sector: id, planet: key, support: "Reinforcements ended your siege of " + planet.name + ".",
          });
          delete planet.siege;
          planet.defense.protectedUntil = now + 24 * 3600000;
          log(deployed + " Siege lifted. Protected for 24 hours.");
        } else log(deployed);
        if (ally)
          colonyReport(w, planet.owner, {
            at: now,
            sector: id,
            planet: key,
            support: pilot + " deployed " + a.qty + " " + (a.qty === 1 ? a.unit.slice(0, -1) : a.unit) + ".",
          });
      }
      w.planets[key] = planet;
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
      else if (career(w, pilot).bounty === convoyBounty) announce("raided a convoy and is now wanted.");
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
      requireRule(foe.boss === a.boss, "Raider changed. Review the encounter again.");
      if (p.hull <= foe.damage) {
        // Never turn a stale normal attack into a ship-loss roll.
        requireRule(
          a.lastStand === true && a.sector === id && a.ship === p.ship && a.hull === p.hull,
          "Repair, evade or confirm a last stand.",
        );
        const remaining = turnsLeft(p, now);
        requireRule(remaining >= lastStandTurns, "Not enough turns for a last stand.");
        p.day = dayOf(now);
        p.spent = daily - remaining + lastStandTurns;
        if (crypto.getRandomValues(new Uint8Array(1))[0] < 128) {
          const losses = resolveEscort(p, foe.escort);
          log(shipLoss(p, ships) + losses);
          break;
        }
        p.hull = 1;
      } else {
        requireRule(!a.lastStand, "Check the new combat forecast.");
        p.hull -= foe.damage;
      }
      const losses = resolveEscort(p, foe.escort);
      p.credits += foe.bounty;
      w.raids[id] = now + 1800000;
      patrolWin(w, pilot);
      const report = winRaider(p, w, id, now, foe.boss);
      log(
        "Defeated " +
          foe.name +
          ". +" +
          foe.bounty +
          (a.lastStand ? " cr. Last stand won with 1 hull remaining." : foe.damage ? " cr, −" + foe.damage + " hull." : " cr, no hull damage.") +
          losses + report,
      );
      break;
    }
    case "evade": {
      requireRule(foe, "The raider has left.");
      const left = turnsLeft(p, now);
      // A final jump can consume today's last turn. Decoys keep the pilot
      // able to dock and restock without waiting for tomorrow's reset.
      if (left > 0) {
        p.spent = daily - left + 1;
        p.day = dayOf(now);
        log("Evaded " + foe.name + " in 1 turn. Fighters held back.");
      } else {
        const loss = Math.min(120, p.credits);
        p.credits -= loss;
        log("Evaded " + foe.name + " using " + loss + " cr of decoys.");
      }
      p.evaded = true;
      break;
    }
    case "job": {
      const job = contract(id, w, now);
      requireRule(job, "No freight agent in open space.");
      requireRule(!job.wait, "This contract was filled.");
      requireRule(p.cargo[job.good] >= job.qty, "Collect the requested cargo first.");
      const result = sellCargo(p, now, "Contract", job.good, job.qty, job.pay);
      p.credits += job.pay;
      w.jobs[id] = now + 300000;
      log("Delivered to " + job.name + " for " + job.pay + " cr." + result);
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
    case "fixHull":
    case "collect": {
      const key = ["board", "disembark", "torpedo", "found"].includes(a.type) ? null : planetKey(p, w, a);
      log(planetAction(p, w, a, now, pilot, ships[p.ship].berths, capacity(p)));
      if (a.type === "develop" && w.planets[key].owner !== pilot)
        colonyReport(w, w.planets[key].owner, {
          at: now,
          sector: id,
          planet: key,
          support: pilot + " upgraded " + a.part + " to level " + w.planets[key][a.part] + ".",
        });
      if (a.type === "found") announce("founded " + w.planets[p.colonies.at(-1)].name + ".");
      if ((a.type === "land" || a.type === "aid") && w.planets[key].owner !== pilot)
        announce("helped settle " + w.planets[key].name + ".");
      break;
    }
    case "reclaim":
      log(reclaimShip(p, a.index, ships));
      break;
    case "ship": {
      requireRule(
        Number.isInteger(a.index) && !!ships[a.index] && p.ship !== a.index,
        "Choose a different ship.",
      );
      requireRule(!p.wrecks?.includes(a.index), "Reclaim that ship at a shipyard first.");
      const next = ships[a.index];
      requireRule(p.passengers <= next.berths, "Land your passengers before changing to a smaller ship.");
      requireRule(cargoCount(p) <= next.hold + 10 * p.hold, "Unload excess cargo before switching ships.");
      if (!p.hangar.includes(a.index)) {
        requireRule(canFly(w, pilot, a.index), "Reach the required rank first.");
        spend(next.cost);
        p.hangar.push(a.index);
        if (next.rank) announce("claimed the " + next.name + " flagship.");
      }
      fitBay(p, a.index);
      p.ship = a.index;
      log("Transferred to " + next.name + ".");
      break;
    }
    case "travel": {
      const gates = gateView(w, pilot);
      const chart = knownChart(p, socialView(p, w, now, pilot), coverageFor(p, w, pilot), gates);
      const course = a.via === true ? plotFlight(p, a.to, chart, gates) : null;
      const path = course?.path ?? route(p, a.to, chart);
      const cost = course?.turns ?? (path.length - 1) * ships[p.ship].turns;
      requireRule(path.length > 1 && chart.includes(a.to), "Select a mapped sector.");
      if (course)
        requireRule(
          a.turns === cost && a.jumps === path.length - 1,
          "Route changed. Check the new flight plan.",
        );
      requireRule(turnsLeft(p, now) >= cost, "Not enough turns for this route.");
      for (const to of path.slice(1)) {
        const type = wormhole(p.sector) === to ? "wormhole" : "jump";
        const gate = course?.gateLegs?.[to];
        const leg = gate
          ? { type: "transit", target: p.sector, planet: gate.from, other: gate.to, to }
          : { type, to };
        apply(p, w, leg, now, pilot, directory);
        if (raider(to, p, w, now)) break;
      }
      break;
    }
    case "transit":
    case "wormhole":
    case "jump": {
      const crossing = a.type === "wormhole";
      const planetary = a.type === "transit";
      if (planetary) gateExit(p, w, pilot, a);
      else if (crossing)
        requireRule(Number.isInteger(a.to) && wormhole(id) === a.to, "Choose the linked wormhole exit.");
      else requireRule(here.links.includes(a.to), "Choose a connected sector.");
      const turns = planetary ? gateTurns : ships[p.ship].turns + (crossing ? 1 : 0);
      requireRule(turnsLeft(p, now) >= turns, "Out of turns. Your allowance resets at midnight UTC.");
      p.spent = daily - turnsLeft(p, now) + turns;
      p.day = dayOf(now);
      p.evaded = false;
      p.sector = a.to;
      const dest = sectors[a.to];
      let message = planetary
        ? "Transited to " + w.planets[a.other].name + " at " + dest.name + " · " + gateTurns + " turns."
        : (crossing ? "Crossed the wormhole to " : "Jumped to ") + dest.name + ".";
      if (!p.visited.includes(a.to)) {
        p.visited.push(a.to);
        if (!p.mapped.includes(a.to)) p.mapped.push(a.to);
        const first = a.to > 7 && !w.claims[a.to];
        if (first) w.claims[a.to] = pilot;
        const reward = !first ? 150 : hasPort(a.to) ? 1500 : dest.kind === "belt" ? 700 : 350;
        p.credits += reward;
        message += (first ? " First discovery!" : " Survey complete.") + " +" + reward + " cr";
        if (p.visited.length === total) {
          p.credits += 50000;
          message += " Galaxy charted! +50000 cr";
        }
      }
      if (p.scouted?.includes(a.to)) p.scouted = p.scouted.filter((n) => n !== a.to);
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
        !buy || item.buy !== null,
        "This port only accepts deliveries of " + goods[i].toLowerCase() + ".",
      );
      requireRule(
        price === item[a.type] && (a.stock === undefined || a.stock === item.stock),
        "Prices changed. Check the latest quote.",
      );
      const prices = unitPrices(item, i, qty, buy);
      const cost = prices.reduce((sum, price) => sum + price, 0);
      let result = "";
      if (buy) {
        requireRule(item.stock >= qty, "Insufficient stock.");
        requireRule(cargoCount(p) + qty <= capacity(p), "Insufficient cargo space.");
        spend(cost);
        buyCargo(p, now, "Port", i, prices);
      } else {
        requireRule(p.cargo[i] >= qty, "Not enough cargo to sell.");
        requireRule(item.stock + qty <= portCapacity, "Port storage is full.");
        p.credits += cost;
        result = sellCargo(p, now, "Port", i, qty, cost);
      }
      w.ports[id] ??= {};
      w.ports[id][i] = { stock: item.stock + (buy ? -qty : qty), at: now };
      log(
        (buy ? "Bought " : "Sold ") + qty + " × " + goods[i] + " for " + cost + " cr at " + here.name + "." + result,
      );
      break;
    }
    case "upgrade": {
      if (a.part === "scanner") {
        requireRule(!p.scanner, "Scanner already installed.");
        spend(scannerPrice);
        p.scanner = true;
        log("Installed a sector scanner.");
        break;
      }
      requireRule(typeof a.part === "string" && Object.hasOwn(upgrades, a.part), "Unknown upgrade.");
      const level = p[a.part] ?? 0;
      requireRule(level < 3, "Already at maximum level.");
      spend(upgradeCost(level));
      p[a.part] = level + 1;
      log(upgrades[a.part][0] + " upgraded to level " + p[a.part] + ".");
      break;
    }
    case "mine": {
      requireRule(here.kind === "belt", "Mining requires an asteroid belt.");
      requireRule(!(w.mines[id] > now), "This belt is regenerating.");
      requireRule(cargoCount(p) + 5 <= capacity(p), "Free up 5 cargo slots.");
      w.mines[id] = now + 120000;
      loadCargo(p, 0, [0, 0, 0, 0]);
      loadCargo(p, 3, [0]);
      log("Mined 4 iron ore and 1 nova crystal at " + here.name + ".");
      break;
    }
    default:
      throw Error("Unknown command.");
  }
}
