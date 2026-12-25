import { escortPreview, resolveEscort } from "./escorts.js?v=10";

// Reputation and bounties live in the shared world. The server supplies
// canonical callsigns. Prefix keys so even "__proto__" is an ordinary pilot.
const ranks = {
  patrol: ["Ranger", "Captain", "Marshal"],
  pirate: ["Raider", "Corsair", "Dreadlord"],
};
const elite = 100;
export const convoyBounty = 750;
export const convoyPay = 1400;
const convoyDelay = 10 * 60_000;

function key(name) {
  if (typeof name !== "string" || !/^[A-Za-z0-9_-]{1,16}$/.test(name)) throw new Error("Invalid pilot.");
  return "@" + name;
}

function record(w, name) {
  const id = key(name);
  return (
    w.careers?.[id] ?? {
      standing: 0,
      infamy: 0,
      bounty: 0,
      kills: 0,
      raids: 0,
      hunts: 0,
      captures: 0,
      lastHunter: null,
    }
  );
}

export function career(w, pilot) {
  const stats = record(w, pilot);
  const { standing, infamy, bounty } = stats;
  const score = Math.max(standing, infamy);
  if (!score) return { ...stats, track: "independent", rank: "Independent" };
  const pirate = infamy > standing || (infamy === standing && bounty > 0);
  const track = pirate ? "pirate" : "patrol";
  const rank = ranks[track][score >= elite ? 2 : score >= 50 ? 1 : 0];
  return { ...stats, track, rank };
}

export function wanted(w) {
  const board = [];
  for (const [id, stats] of Object.entries(w.careers ?? {})) {
    if (!stats.bounty) continue;
    const name = id.slice(1);
    board.push({ name, bounty: stats.bounty, rank: career(w, name).rank });
  }
  return board.sort((a, b) => b.bounty - a.bounty || a.name.localeCompare(b.name));
}

export function canFly(w, pilot, index) {
  if (!Number.isInteger(index) || index < 0 || index > 5) return false;
  if (index < 4) return true;
  const stats = record(w, pilot);
  return (index === 4 ? stats.standing : stats.infamy) >= elite;
}

// Opposing deeds erode the other path. A change of career never cancels
// an outstanding bounty, which only a successful hunter can claim.
function advance(w, name, points) {
  const stats = record(w, name);
  stats.standing = Math.max(0, Math.min(elite, stats.standing + points));
  stats.infamy = Math.max(0, Math.min(elite, stats.infamy - points));
  w.careers ??= {};
  w.careers[key(name)] = stats;
  return stats;
}

export function patrolWin(w, pilot) {
  advance(w, pilot, 2).kills++;
}

export function convoyWait(w, id, now) {
  return Math.max(0, Math.ceil(((w.convoys?.[id] ?? 0) - now) / 1000));
}

function requireFrontier(p, damage) {
  if (!Number.isSafeInteger(p.sector) || p.sector < 8)
    throw new Error("Combat is forbidden in the core sectors.");
  if (!(p.hull > damage)) throw new Error("Repair your hull before engaging.");
}

export function recordPiracy(w, pilot, bounty = convoyBounty) {
  const stats = advance(w, pilot, -1);
  stats.raids++;
  stats.bounty += bounty;
  return stats;
}

export function raid(p, w, now, pilot) {
  const preview = escortPreview(p, 18);
  requireFrontier(p, preview.damage);
  if (convoyWait(w, p.sector, now)) throw new Error("No convoy yet. Try another sector.");
  const stats = recordPiracy(w, pilot);
  w.convoys ??= {};
  w.convoys[p.sector] = now + convoyDelay;
  p.hull -= preview.damage;
  p.credits += convoyPay;
  return (
    "Raided a convoy. +" +
    convoyPay.toLocaleString("en-US") +
    " cr, " +
    (preview.damage ? "−" + preview.damage + " hull" : "no hull damage") +
    ". Bounty now " +
    stats.bounty +
    " cr." +
    resolveEscort(p, preview)
  );
}

// The Worker checks the target's live location before committing this action.
export function hunt(p, w, now, pilot, target) {
  const preview = escortPreview(p, 24);
  requireFrontier(p, preview.damage);
  if (typeof target !== "string" || target.toLowerCase() === pilot.toLowerCase())
    throw new Error("Choose another pilot.");
  const pirate = record(w, target);
  const prize = pirate.bounty;
  if (!prize) throw new Error("This pilot has no active bounty.");
  advance(w, pilot, 4).hunts++;
  pirate.bounty = 0;
  pirate.infamy = Math.max(0, pirate.infamy - 3);
  pirate.lastHunter = pilot;
  pirate.captures++;
  p.hull -= preview.damage;
  p.credits += prize;
  return (
    "Captured " +
    target +
    ". +" +
    prize +
    " cr, " +
    (preview.damage ? "−" + preview.damage + " hull." : "no hull damage.") +
    resolveEscort(p, preview)
  );
}
