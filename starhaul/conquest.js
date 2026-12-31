import { recordPiracy } from "./careers.js?v=10";
import { settle } from "./colonies.js?v=15";
import { colonyReport, defenses, defensesAt } from "./defenses.js?v=15";
import { planetKey } from "./planets.js?v=7";
import { friendly } from "./social.js?v=10";

export const siegeTurns = 12;
export const conquestTurns = 8;
export const siegeBounty = 2500;
export const conquestBounty = 5000;
export const garrison = 20;
const day = 24 * 60 * 60 * 1000;

// Use only the existence of the gate. Its destination is private to travelers.
// Passive income and population growth do not change the combat forecast.
export function conquestQuote(c) {
  const { fighters, mines } = defenses(c);
  return {
    owner: c.owner,
    fighters,
    mines,
    citadel: c.citadel,
    loss: 20 + 10 * c.citadel + 2 * fighters + 5 * mines,
    damage: 8 + defensesAt(c).total,
    gate: !!c.gate,
    siegeAt: c.siege?.at ?? null,
  };
}

export function conquestReason(p, c, pilot, type, now, remainingTurns, ally = false) {
  if (type !== "breach" && type !== "conquer") return "Choose a siege or conquest.";
  if (p.sector < 8 || c.owner === pilot) return "Choose another pilot’s frontier planet.";
  if (ally) return "Your alliance protects this planet.";
  if (defenses(c).protectedUntil > now) return "This planet is protected against attacks.";
  const active = c.siege?.expires > now;
  const q = conquestQuote(c);
  if (type === "breach") {
    if (active) return "This planet is already under siege.";
    if (!(p.hull > q.damage)) return "Repair your hull before breaching this planet.";
    if (!(p.fighters >= q.loss)) return "Bring " + q.loss + " fighters to breach these defenses.";
    if (!(remainingTurns >= siegeTurns)) return "You need " + siegeTurns + " turns to start a siege.";
  } else {
    if (!active) return "No active siege. Breach the defenses first.";
    if (c.siege.attacker !== pilot) return "Only the pilot who breached the defenses can claim this planet.";
    if (now < c.siege.opens) return "Conquest opens 24 hours after the breach.";
    if (q.fighters || q.mines) return "The planet’s defenders have regrouped.";
    if (!(p.fighters >= garrison)) return "Bring " + garrison + " fighters for the new garrison.";
    if (!(remainingTurns >= conquestTurns))
      return "You need " + conquestTurns + " turns to claim this planet.";
  }
  return "";
}

export function resolveConquest(p, w, pilot, a, now, remainingTurns) {
  if (a.target !== p.sector || !Number.isInteger(a.planet)) throw Error("Select a planet in this sector.");
  const key = planetKey(p, w, a);
  const c = settle(w.planets[key], now);
  const owner = c.owner;
  const reason = conquestReason(p, c, pilot, a.type, now, remainingTurns, friendly(w, pilot, owner));
  if (reason) throw Error(reason);
  const q = conquestQuote(c);
  if (Object.keys(q).some((field) => a.quote?.[field] !== q[field]))
    throw Error("Planetary defenses or ownership changed. Review the new forecast.");

  const breach = a.type === "breach";
  const bounty = breach ? siegeBounty : conquestBounty;
  const damage = breach ? q.damage : 0;
  recordPiracy(w, pilot, bounty);
  p.fighters -= breach ? q.loss : garrison;
  p.hull -= damage;
  if (breach) {
    c.defense = { fighters: 0, mines: 0, protectedUntil: 0 };
    c.siege = { attacker: pilot, at: now, opens: now + day, expires: now + 2 * day };
  } else {
    c.founder ??= owner;
    c.owner = pilot;
    c.defense = { fighters: garrison, mines: 0, protectedUntil: now + 2 * day };
    delete c.siege;
    // A pilot may be reclaiming a former holding after time away.
    p.colonies = (p.colonies ?? []).filter((id) => w.planets[id]?.owner === pilot);
    p.colonies.push(key);
  }
  w.planets[key] = c;
  colonyReport(w, owner, {
    event: a.type,
    attacker: pilot,
    at: now,
    sector: p.sector,
    planet: key,
    damage,
    name: c.name,
  });
  return breach
    ? "Breached " +
        c.name +
        ". −" +
        q.loss +
        " fighters, −" +
        damage +
        " hull, +" +
        bounty +
        " cr bounty. Return in 24–48 hours to claim it."
    : "Conquered " + c.name + ". Garrisoned " + garrison + " fighters. +" + bounty + " cr bounty.";
}
