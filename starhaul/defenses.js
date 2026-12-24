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

export function outfit(p, planet, action, pilot) {
  if (planet.owner !== pilot) throw Error("Only the founder can change these defenses.");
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
export function raidForecast(planet, ship) {
  const { fixed, total } = defensesAt(planet);
  const power = 30 + Math.floor(ship.armor / 2) + (ship.raidBonus ?? 0);
  const mineUsed = fixed < power && total > fixed;
  const resistance = mineUsed ? total : fixed;
  const damage = Math.max(6, 10 + resistance - Math.floor(ship.armor / 2));
  const blocked = resistance >= power;
  const loot = blocked ? 0 : Math.floor((planet.cash * (power - resistance)) / (2 * power));
  return { power, resistance, damage, blocked, mineUsed, loot, bounty: Math.min(loot, 600) };
}

export function raidColony(p, world, planet, action, now, pilot, ship) {
  if (action.target !== p.sector || planet.owner === pilot)
    throw Error("Choose another pilot’s colony in this sector.");
  const d = defenses(planet);
  if (d.protectedUntil > now) throw Error("This colony is protected after a recent raid.");
  if (planet.cash < 2) throw Error("There is no loot in this treasury.");
  const result = raidForecast(planet, ship);
  // An owner may have collected funds or reinforced between preview and
  // launch. A changed quote must never commit a surprise loss.
  if (
    action.quote !== undefined &&
    (action.quote?.loot !== result.loot || action.quote?.damage !== result.damage)
  )
    throw Error("Raid conditions changed. Review the new forecast.");
  if (p.hull <= result.damage) throw Error("Repair your hull before launching this raid.");
  if (result.mineUsed) d.mines--;
  d.protectedUntil = now + shieldHours * 3600000;
  planet.defense = d;
  planet.cash -= result.loot;
  p.hull -= result.damage;
  p.credits += result.loot;

  // Keep a bounded inbox in the shared transaction. No session or write
  // to the founder's save is necessary while they are offline.
  world.reports ??= {};
  const inbox = (world.reports["@" + planet.owner] ??= []);
  inbox.unshift({ at: now, sector: p.sector, attacker: pilot, ...result });
  if (inbox.length > reportLimit) inbox.length = reportLimit;
  return result;
}
