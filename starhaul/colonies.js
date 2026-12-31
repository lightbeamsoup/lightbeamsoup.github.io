import { loadCargo, unloadCargo } from "./ledger.js?v=12";
import { withdrawal } from "./treasury.js?v=10";
import { rollClass, growFood } from "./worlds.js?v=7";
import { friendly } from "./social.js?v=10";
import { defenses, fighterSlots } from "./defenses.js?v=15";
import { freePlanetKey, planetKey, planetKeys } from "./planets.js?v=7";
export { maxPlanets, planetKey, planetKeys, planetSector } from "./planets.js?v=7";
// A colony has a fixed 20-minute production cycle anchored to its founding.
// Store the last settled cycle and derive the rest from the server clock.
const cycleMs = 20 * 60_000;
const recipes = {
  farms: { credits: 450, cargo: [0, 4, 0, 0] },
  factories: { credits: 800, cargo: [4, 0, 0, 0] },
  citadel: { credits: 1200, cargo: [0, 0, 2, 1] },
};
const cargoNames = ["iron ore", "provisions", "microchips", "nova crystals"];
export const torpedoPrice = 3500;
export const farePerColonist = 4;
export const canBoard = (id) => [1, 2, 3, 4, 5, 7].includes(id);

function check(valid, message) {
  if (!valid) throw new Error(message);
}

export function buildCost(part, level) {
  if (
    typeof part !== "string" ||
    !Object.hasOwn(recipes, part) ||
    !Number.isInteger(level) ||
    level < 0 ||
    level >= 3
  )
    return null;
  const recipe = recipes[part];
  return { credits: recipe.credits * (level + 1), cargo: [...recipe.cargo] };
}

const capacity = (planet) => 250 * (1 + planet.farms);
const treasury = (planet) =>
  (planet.citadel === 3 ? 5200 : 400 + 500 * planet.citadel) + (planet.worldClass === "glacial" ? 250 : 0);
const growth = (planet) => 2 + (planet.worldClass === "ocean" ? 3 : 2) * planet.farms;
export const fighterWork = 25;

// Citadels repair ships for half the public port price.
export const citadelRepair = (ship) => (100 - ship.hull) * 4;

// Production is split before the cash cap. A full garrison returns all
// output to the treasury. Keep unfinished work when the line is paused.
export function output(c) {
  const bonus = c.worldClass === "forge" && c.factories ? 1 : 0;
  const base = 2 + Math.floor(c.population / 100) * (1 + 2 * c.factories + bonus);
  const gross = c.disruption > 0 ? Math.ceil(base / 2) : base;
  const room = defenses(c).fighters < fighterSlots(c);
  const work =
    c.assembling && !c.siege && c.factories && room
      ? Math.min(fighterWork - (c.work ?? 0), Math.max(1, Math.floor(gross / 4)))
      : 0;
  return { work, income: gross - work };
}

export function settle(stored, now) {
  // A siege pauses assembly but leaves population, farms and income running.
  // Split long offline intervals at expiry so past cycles stay paused.
  if (stored.siege && stored.siege.expires <= now) {
    const resumed = stored.at < stored.siege.expires
      ? settle(stored, stored.siege.expires - 1)
      : { ...stored };
    delete resumed.siege;
    return settle(resumed, now);
  }
  const planet = { ...stored, worldClass: stored.worldClass ?? "temperate" };
  // A previous solo season priced fighters at 200 units of work.
  if (planet.work >= fighterWork)
    planet.work = Math.min(fighterWork - 1, Math.floor((planet.work * fighterWork) / 200));
  let cycles = Math.max(0, Math.floor((now - planet.at) / cycleMs));
  planet.at += cycles * cycleMs;

  // Skip whole batches until a population tier, factory recovery or
  // fighter completion. No per-cycle loop even after years offline.
  const max = capacity(planet);
  const rate = growth(planet);
  while (cycles > 0) {
    const nextTier = 100 - (planet.population % 100);
    const { work, income } = output(planet);
    let batch = planet.population >= max ? cycles : Math.min(cycles, Math.ceil(nextTier / rate));
    if (planet.disruption > 0) {
      batch = Math.min(planet.disruption, batch);
    }
    if (work) {
      const remaining = fighterWork - (planet.work ?? 0);
      // Split the final partial installment so unused credits go to cash.
      batch = Math.min(batch, Math.floor(remaining / work));
      planet.work = (planet.work ?? 0) + work * batch;
      if (planet.work === fighterWork) {
        planet.defense = defenses(planet);
        planet.defense.fighters++;
        planet.work = 0;
      }
    }
    growFood(planet, batch);
    if (planet.disruption > 0) planet.disruption -= batch;
    planet.cash = Math.min(treasury(planet), planet.cash + batch * income);
    planet.population = Math.min(max, planet.population + batch * rate);
    cycles -= batch;
  }
  return planet;
}

export function planetView(p, w, now) {
  const planets = {};
  for (const id of p.mapped) {
    for (const key of planetKeys(w.planets, id)) {
      const { at, gate, ...planet } = settle(w.planets[key], now);
      planets[key] = {
        ...planet,
        ...(gate ? { gate: true } : {}),
        defense: defenses(planet),
        capacity: capacity(planet),
        treasury: treasury(planet),
        growth: growth(planet),
        income: output(planet).income,
      };
    }
  }
  return planets;
}

export function planetAction(p, w, a, now, pilot, berths = 20, hold = 0) {
  const id = p.sector;
  const passengers = p.passengers ?? 0;
  const qty = a.qty;
  if (a.type === "board" || a.type === "land") {
    check(Number.isSafeInteger(qty) && qty > 0, "Choose a positive number of colonists.");
  }
  if (a.type === "disembark") {
    check(canBoard(id) && passengers > 0, "Return to a core port with passengers.");
    p.passengers = 0;
    return "Disembarked " + passengers + " at the core port.";
  }
  if (a.type === "board") {
    check(canBoard(id), "Pick up colonists at a core port.");
    check(qty <= berths - passengers, "Not enough free passenger berths.");
    p.passengers = passengers + qty;
    return "Boarded " + qty + (qty === 1 ? " colonist." : " colonists.");
  }
  if (a.type === "torpedo") {
    check(p.credits >= torpedoPrice, "A Seed torpedo costs 3,500 cr.");
    p.credits -= torpedoPrice;
    p.torpedoes++;
    return "Bought a Seed torpedo for 3,500 cr.";
  }

  if (a.type === "found") {
    const key = freePlanetKey(w.planets, id);
    check(p.torpedoes > 0, "You need a Seed torpedo.");
    const name = typeof a.name === "string" ? a.name.trim().replace(/ +/g, " ") : "";
    check(
      /^[A-Za-z0-9][A-Za-z0-9 -]{1,23}$/.test(name),
      "Use 2–24 letters, numbers, spaces or dashes. Start with a letter or number.",
    );
    w.planets ??= {};
    w.planets[key] = {
      name,
      owner: pilot,
      worldClass: rollClass(key, w.genesisSeed),
      at: now,
      population: 100,
      cash: 0,
      farms: 0,
      factories: 0,
      citadel: 0,
    };
    p.torpedoes--;
    p.colonies.push(key);
    return "Founded " + name + " in sector " + id + " with 100 settlers.";
  }

  const key = planetKey(p, w, a);
  const planet = settle(w.planets[key], now);
  const owner = planet.owner === pilot;
  let message;
  if (a.type === "fixHull") {
    check(owner || friendly(w, pilot, planet.owner), "Only owners and allies can use these services.");
    check(planet.citadel > 0, "Build a citadel first.");
    const repair = citadelRepair(p);
    check(repair > 0, "Hull is intact.");
    check(p.credits >= repair, "Not enough credits to repair your hull.");
    p.credits -= repair;
    p.hull = 100;
    message = "Hull repaired at " + planet.name + " for " + repair + " cr.";
  } else if (a.type === "harvest") {
    check(owner && a.target === id, "Only the owner can load provisions in orbit.");
    const qty = Math.min(planet.provisions ?? 0, hold - p.cargo.reduce((sum, x) => sum + x, 0));
    check(qty > 0, "Check your hold and available provisions.");
    planet.provisions -= qty;
    loadCargo(p, 1, Array(qty).fill(0));
    message = "Loaded " + qty + " provisions from " + planet.name + ".";
  } else if (a.type === "production") {
    check(owner && a.target === id, "Manage fighter production from your own planet.");
    check(planet.factories > 0, "Build a factory first.");
    check(
      typeof a.enabled === "boolean" && a.enabled !== !!planet.assembling,
      "Check your production order.",
    );
    planet.assembling = a.enabled;
    message = planet.name + " fighter production " + (a.enabled ? "enabled." : "paused.");
  } else if (a.type === "land") {
    check(qty <= passengers, "You don't have that many colonists on board.");
    check(qty <= capacity(planet) - planet.population, "Not enough room for these colonists.");
    const fare = qty * farePerColonist;
    p.passengers = passengers - qty;
    planet.population += qty;
    p.credits += fare;
    message =
      "Landed " +
      qty +
      (qty === 1 ? " colonist" : " colonists") +
      " on " +
      planet.name +
      ". +" +
      fare +
      " cr";
  } else if (a.type === "aid") {
    const settlers = Math.min(60, capacity(planet) - planet.population);
    check(settlers > 0, "This colony is at capacity.");
    check(p.cargo[1] >= 3, "Bring 3 provisions to support settlers.");
    unloadCargo(p, 1, 3);
    planet.population += settlers;
    if (!owner) p.credits += 300;
    message = settlers + " settlers joined " + planet.name + "." + (owner ? "" : " +300 cr");
  } else if (a.type === "develop") {
    check(owner || friendly(w, pilot, planet.owner), "Only owners and allies can develop this planet.");
    const part = a.part;
    check(typeof part === "string" && Object.hasOwn(recipes, part), "Unknown building.");
    if (a.level !== undefined)
      check(a.level === planet[part], "This building changed. Review the new price.");
    const cost = buildCost(part, planet[part]);
    check(cost, "Already at maximum level.");
    check(p.credits >= cost.credits, "Not enough credits.");
    for (const [i, qty] of cost.cargo.entries())
      check(p.cargo[i] >= qty, "Bring " + qty + " " + cargoNames[i] + " to build.");
    p.credits -= cost.credits;
    cost.cargo.forEach((qty, i) => {
      if (qty) unloadCargo(p, i, qty);
    });
    planet[part]++;
    message = planet.name + " " + part + " reached level " + planet[part] + ".";
  } else if (a.type === "collect") {
    check(owner, "Only the owner can collect this treasury.");
    check(planet.cash > 0, "The treasury is empty. Income arrives every 20 minutes.");
    const {net,fee,ledger} = withdrawal(p, planet.cash, now);
    check(net>0, "Allow more income to accumulate before collecting.");
    p.collections = ledger;
    p.credits += net;
    message = "Collected " + net + " cr from " + planet.name + "." + (fee ? " Administration cost "+fee+" cr." : "");
    planet.cash = 0;
  } else {
    throw new Error("Unknown colony command.");
  }
  w.planets[key] = planet;
  return message;
}
