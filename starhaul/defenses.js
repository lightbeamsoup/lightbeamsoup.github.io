// The client previews the same deterministic exchange the Worker resolves.
// These prices include delivery to a colony. Recall salvages half the cost.
export const equipment = {
  fighters: { cost: 350, strength: 3, slots: 4 },
  mines: { cost: 40, strength: 12, slots: 3 },
};
export const battery = 8;
export const raidTurns = 4;
export const shieldHours = 6;
export const reportLimit = 20;
export const bombCost = 6000;
export const bombTurns = 8;
export const bombShieldHours = 72;
export const bombBounty = 1500;
export const minimumSettlers = 250;

// Older colonies already have a citadel level but no orbital equipment.
export function defenses(planet) {
  const { fighters = 0, mines = 0, protectedUntil = 0 } = planet.defense ?? {};
  return { fighters, mines, protectedUntil };
}

export function defensesAt(planet) {
  const { fighters, mines } = defenses(planet);
  const fixed = planet.citadel * battery + fighters * equipment.fighters.strength;
  return { fixed, total: fixed + (mines ? equipment.mines.strength : 0) };
}

export function outfit(p, planet, action, pilot, ally = false) {
  if (planet.owner !== pilot && !(ally && action.type === "deploy"))
    throw Error("Only the founder can recall defenses. Allies may deploy units.");
  const { type, unit, qty } = action;
  if (typeof unit !== "string" || !Object.hasOwn(equipment, unit) || !Number.isSafeInteger(qty) || qty < 1)
    throw Error("Choose a unit and a positive quantity.");
  const d = defenses(planet);
  const { cost, slots } = equipment[unit];
  const deploy = type === "deploy";
  if (deploy) {
    if (qty > slots + planet.citadel - d[unit]) throw Error("No room for that many units.");
    if (p.credits < cost * qty) throw Error("Not enough credits.");
  } else if (type !== "recall" || qty > d[unit]) {
    throw Error("Not enough deployed units.");
  }
  const delta = deploy ? -cost * qty : (cost * qty) / 2;
  d[unit] += deploy ? qty : -qty;
  p.credits += delta;
  planet.defense = d;
  const label = qty === 1 ? unit.slice(0, -1) : unit;
  return (
    (deploy ? "Deployed " : "Recalled ") +
    qty +
    " " +
    label +
    " at " +
    planet.name +
    ". " +
    (delta > 0 ? "+" : "") +
    delta +
    " cr"
  );
}

// A mine detonates only if the permanent defenses haven't already repelled
// the attacker. More mines buy endurance, not more damage on one approach.
function approach(planet, ship, base) {
  const { fixed, total } = defensesAt(planet);
  const power = base + Math.floor(ship.armor / 2) + (ship.raidBonus ?? 0);
  const mineUsed = fixed < power && total > fixed;
  const resistance = mineUsed ? total : fixed;
  const damage = Math.max(6, 10 + resistance - Math.floor(ship.armor / 2));
  const blocked = resistance >= power;
  return { power, resistance, damage, blocked, mineUsed };
}

export function raidForecast(planet, ship) {
  const result = approach(planet, ship, 30);
  const { power, resistance, blocked } = result;
  const loot = blocked ? 0 : Math.floor((planet.cash * (power - resistance)) / (2 * power));
  return { ...result, loot, bounty: Math.min(loot, 600) };
}

// The same defenses reduce both displacement and disrupted production time.
// One industrial cycle takes 20 minutes. A full hit affects at most 36 hours.
export function bombForecast(planet, ship) {
  const result = approach(planet, ship, 38);
  const impact = Math.max(0, 1 - result.resistance / result.power);
  const displaced = Math.min(
    Math.max(0, planet.population - 100),
    Math.floor((planet.population * impact) / 5),
  );
  const cycles = Math.ceil(108 * impact);
  return { ...result, bomb: true, cost: bombCost, displaced, cycles, bounty: bombBounty, loot: 0 };
}

export function bombEligibility(planet, now) {
  if (planet.bombShield > now) return "Protected from bombardment.";
  if (!planet.factories || planet.population < minimumSettlers)
    return "Requires a factory and " + minimumSettlers + " settlers.";
  return "";
}

export function raidColony(p, world, planet, action, now, pilot, ship) {
  if (action.target !== p.sector || planet.owner === pilot)
    throw Error("Choose another pilot’s colony in this sector.");
  const d = defenses(planet);
  if (d.protectedUntil > now) throw Error("This colony is protected after a recent raid.");
  const bomb = action.type === "bombard";
  if (bomb) {
    const reason = bombEligibility(planet, now);
    if (reason) throw Error(reason);
    if (p.credits < bombCost) throw Error("Not enough credits for a bomb.");
  } else if (planet.cash < 2) throw Error("There is no loot in this treasury.");
  const result = bomb ? bombForecast(planet, ship) : raidForecast(planet, ship);
  // An owner may have collected funds or reinforced between preview and
  // launch. A changed quote must never commit a surprise loss.
  if (
    bomb &&
    (action.quote?.cost !== bombCost ||
      !action.quote?.bomb ||
      ["damage", "displaced", "cycles", "mineUsed", "power", "bounty"].some(
        (k) => action.quote[k] !== result[k],
      ))
  )
    throw Error("Bombardment conditions changed. Review the new forecast.");
  if (
    !bomb &&
    action.quote !== undefined &&
    (action.quote?.loot !== result.loot || action.quote?.damage !== result.damage)
  )
    throw Error("Raid conditions changed. Review the new forecast.");
  if (p.hull <= result.damage) throw Error("Repair your hull before launching this raid.");
  if (result.mineUsed) d.mines--;
  d.protectedUntil = now + shieldHours * 3600000;
  planet.defense = d;
  if (bomb) {
    p.credits -= bombCost;
    planet.population -= result.displaced;
    planet.disruption = result.cycles;
    planet.bombShield = now + bombShieldHours * 3600000;
  }
  planet.cash -= result.loot;
  p.hull -= result.damage;
  p.credits += result.loot;

  // Keep a bounded inbox in the shared transaction. No session or write
  // to the founder's save is necessary while they are offline.
  colonyReport(world, planet.owner, { at: now, sector: p.sector, attacker: pilot, ...result });
  return result;
}

export function colonyReport(world, owner, report) {
  world.reports ??= {};
  const inbox = (world.reports["@" + owner] ??= []);
  inbox.unshift(report);
  if (inbox.length > reportLimit) inbox.length = reportLimit;
}
