import { defenses } from "./defenses.js";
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
const treasury = (planet) => 400 + 500 * planet.citadel;
const growth = (planet) => 2 + 2 * planet.farms;
const income = (planet) => 2 + Math.floor(planet.population / 100) * (1 + 2 * planet.factories);

export function settle(stored, now) {
  const planet = { ...stored };
  let cycles = Math.max(0, Math.floor((now - planet.at) / cycleMs));
  planet.at += cycles * cycleMs;

  // Batch whole cycles at a constant income. Even after years away there
  // are at most ten population tiers, with no per-cycle catch-up loop.
  const max = capacity(planet);
  const rate = growth(planet);
  while (cycles > 0) {
    const nextTier = 100 - (planet.population % 100);
    const batch = planet.population >= max ? cycles : Math.min(cycles, Math.ceil(nextTier / rate));
    planet.cash = Math.min(treasury(planet), planet.cash + batch * income(planet));
    planet.population = Math.min(max, planet.population + batch * rate);
    cycles -= batch;
  }
  return planet;
}

export function planetView(p, w, now) {
  const planets = {};
  for (const id of p.mapped) {
    const stored = w.planets?.[id];
    if (!stored) continue;
    const { at, ...planet } = settle(stored, now);
    planets[id] = {
      ...planet,
      defense: defenses(planet),
      capacity: capacity(planet),
      treasury: treasury(planet),
      growth: growth(planet),
      income: income(planet),
    };
  }
  return planets;
}

export function planetAction(p, w, a, now, pilot, berths = 20) {
  const id = p.sector;
  const stored = w.planets?.[id];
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
    check(Number.isSafeInteger(id) && id >= 8, "Found a planet beyond the seven core sectors.");
    check(!stored, "This sector already has a colony.");
    check(p.torpedoes > 0, "You need a Seed torpedo.");
    const name = typeof a.name === "string" ? a.name.trim().replace(/ +/g, " ") : "";
    check(
      /^[A-Za-z0-9][A-Za-z0-9 -]{1,23}$/.test(name),
      "Use 2–24 letters, numbers, spaces or dashes. Start with a letter or number.",
    );
    w.planets ??= {};
    w.planets[id] = {
      name,
      owner: pilot,
      at: now,
      population: 100,
      cash: 0,
      farms: 0,
      factories: 0,
      citadel: 0,
    };
    p.torpedoes--;
    p.colonies.push(id);
    return "Founded " + name + " in sector " + id + " with 100 settlers.";
  }

  check(stored, "There is no colony in this sector.");
  const planet = settle(stored, now);
  const owner = planet.owner === pilot;
  let message;
  if (a.type === "land") {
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
    p.cargo[1] -= 3;
    planet.population += settlers;
    if (!owner) p.credits += 300;
    message = settlers + " settlers joined " + planet.name + "." + (owner ? "" : " +300 cr");
  } else if (a.type === "develop") {
    check(owner, "Only the founder can develop this planet.");
    const part = a.part;
    check(typeof part === "string" && Object.hasOwn(recipes, part), "Unknown building.");
    const cost = buildCost(part, planet[part]);
    check(cost, "Already at maximum level.");
    check(p.credits >= cost.credits, "Not enough credits.");
    for (const [i, qty] of cost.cargo.entries())
      check(p.cargo[i] >= qty, "Bring " + qty + " " + cargoNames[i] + " to build.");
    p.credits -= cost.credits;
    cost.cargo.forEach((qty, i) => {
      p.cargo[i] -= qty;
    });
    planet[part]++;
    message = planet.name + " " + part + " reached level " + planet[part] + ".";
  } else if (a.type === "collect") {
    check(owner, "Only the founder can collect this treasury.");
    check(planet.cash > 0, "The treasury is empty. Income arrives every 20 minutes.");
    p.credits += planet.cash;
    message = "Collected " + planet.cash + " cr from " + planet.name + ".";
    planet.cash = 0;
  } else {
    throw new Error("Unknown colony command.");
  }
  w.planets[id] = planet;
  return message;
}
