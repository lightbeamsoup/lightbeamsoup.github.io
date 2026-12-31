import { planetKey, planetSector } from "./planets.js?v=7";
import { friendly } from "./social.js?v=10";

export const gateCost = 50000;
export const gateTurns = 3;

// Both commands must explicitly address a planet, even in slot zero. A stale
// selection must never spend a pair on the first planet in a different sector.
function endpoints(p, w, action) {
  if (!Number.isInteger(action.planet) || action.target !== p.sector)
    throw Error("Select the departure planet in your current sector.");
  const key = planetKey(p, w, action);
  const other = action.other;
  const to = planetSector(other);
  if (!Number.isInteger(other) || !to || to === p.sector)
    throw Error("Choose a planet in a different sector.");
  return { key, other, to };
}

export function buildGate(p, w, pilot, action) {
  const { key, other, to } = endpoints(p, w, action);
  const start = w.planets[key];
  const end = w.planets[other];
  if (action.type !== "buildGate" || start.owner !== pilot || end?.owner !== pilot)
    throw Error("You must own both planets to install a wormhole.");
  if (start.citadel !== 3 || end.citadel !== 3) throw Error("Both planets need level 3 citadels.");
  if (start.gate != null || end.gate != null) throw Error("A planet can support only one wormhole endpoint.");
  if (!(p.wormholePairs > 0)) throw Error("Capture a wormhole pair from a boss raider first.");
  if (!(p.credits >= gateCost)) throw Error("Installing a wormhole costs 50,000 cr.");

  // Store the link on the planets themselves. Ownership changes transfer
  // access immediately without moving or copying any equipment between pilots.
  p.credits -= gateCost;
  p.wormholePairs--;
  start.gate = other;
  end.gate = key;
  return to;
}

function linked(w, a, b) {
  const start = w.planets[a];
  const end = w.planets[b];
  return start?.gate === b && end?.gate === a && start.citadel === 3 && end.citadel === 3;
}

function canDepart(w, pilot, planet) {
  return pilot === planet.owner || friendly(w, pilot, planet.owner);
}

export function gateView(w, pilot) {
  const gates = [];
  for (const [key, start] of Object.entries(w.planets ?? {})) {
    const a = Number(key);
    const b = start.gate;
    if (!Number.isInteger(b) || b <= a || !planetSector(a) || !planetSector(b)) continue;
    if (planetSector(a) === planetSector(b) || !linked(w, a, b)) continue;
    const end = w.planets[b];
    const fromA = canDepart(w, pilot, start);
    const fromB = canDepart(w, pilot, end);
    if (fromA || fromB) gates.push({ a, b, aName: start.name, bName: end.name, fromA, fromB });
  }
  return gates;
}

export function gateExit(p, w, pilot, action) {
  const { key, other, to } = endpoints(p, w, action);
  if (!canDepart(w, pilot, w.planets[key]))
    throw Error("Only the departure planet’s owner and allies can transit.");
  if (action.type !== "transit" || action.to !== to || !linked(w, key, other))
    throw Error("Wormhole unavailable. Check the current endpoints.");
  return to;
}
