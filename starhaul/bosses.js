import { courseTree } from "./courses.js?v=15";

// Disjoint loops follow actual jumps between hot raider sites. The boss
// replaces the ordinary encounter while on station, never adding a new
// hostile sector. Delayed sightings can put a hunter one jump behind.
const patrols = [
  { name: "Razor Keel", fighters: 48, route: [146, 191, 241, 297, 241, 191] },
  { name: "Violet Fang", fighters: 54, route: [280, 341, 340, 341, 408, 481, 408, 341] },
  { name: "Iron Siren", fighters: 60, route: [449, 450, 526, 525] },
  { name: "Cinder Queen", fighters: 66, route: [561, 560, 645, 644, 735, 832, 735, 644, 645, 560] },
  {
    name: "Black Zenith",
    fighters: 72,
    route: [610, 609, 697, 696, 790, 890, 997, 890, 889, 890, 790, 696, 697, 609],
  },
];
const routes = new Map();
for (const [slot, patrol] of patrols.entries()) {
  for (const sector of patrol.route) routes.set(sector, slot);
}

const hour = 3_600_000;
const patrolTime = 4 * hour;
const portDelay = hour;
const cooldown = 6 * hour;
const step = (slot, at) => Math.floor((at + (slot * patrolTime) / patrols.length) / patrolTime);

function position(w, slot, at) {
  if (w.bossDefeats?.[slot]?.some((when) => when <= at && at < when + cooldown)) return null;
  const { route } = patrols[slot];
  const offset = (w.dockSeed ?? 0) >>> (slot * 5);
  const index = (step(slot, at) + offset) % route.length;
  return route[index < 0 ? index + route.length : index];
}

export function bossAt(w, id, now) {
  const slot = routes.get(id);
  if (slot === undefined || position(w, slot, now) !== id) return null;
  const { name, fighters } = patrols[slot];
  return { boss: slot + "-" + step(slot, now), name, strike: fighters * 3, bounty: fighters * 50 };
}

// Timestamp the snapshot even when every boss is down so an older port
// broadcast cannot overwrite a fresh capture. No future positions, timers,
// private seeds or additional sector intel are sent to a pilot.
function snapshot(w, at, source) {
  return { at, source, sectors: patrols.map((_, slot) => position(w, slot, at)) };
}

function portFeed(p, w, now) {
  const at = now - portDelay;
  return p.bossIntel?.at >= at ? p.bossIntel : snapshot(w, at, "port");
}

export function cachePortReports(p, w, now) {
  p.bossIntel = portFeed(p, w, now);
}

export function bossReports(p, w, now, atPort) {
  const intel = atPort ? portFeed(p, w, now) : p.bossIntel;
  if (!intel) return [];
  const { at, source } = intel;
  const reports = [];
  for (const [slot, sector] of intel.sectors.entries()) {
    if (!sector) continue;
    const stale = step(slot, at) !== step(slot, now);
    reports.push({ name: patrols[slot].name, sector, at, source, stale });
  }
  return reports;
}

// Called only on a won fight. The Worker commits the pilot and the shared
// defeat together under its world revision check.
export function winRaider(p, w, id, now, boss) {
  if (bossAt(w, id, now)?.boss !== boss) throw Error("Raider changed. Review the encounter again.");
  if (boss) {
    const slot = routes.get(id);
    const history = (w.bossDefeats ??= {});
    // The preceding defeat can still affect the delayed port feed if this
    // boss is shot down again immediately after its six-hour return.
    history[slot] = [now, ...(history[slot] ?? []).slice(0, 1)];
    p.wormholePairs = (p.wormholePairs ?? 0) + 1;
  }
  p.bossIntel = snapshot(w, now, "raider");
  return boss ? " Captured a wormhole pair. Boss reports updated." : " Boss reports updated.";
}

// Choose only an already visible frontier marker. Use apparent distance
// on the chart for the unexplored part, without inspecting hidden lanes.
export function leadApproach(sectors, origin, chart, sector, gates = [], jumpTurns = 1) {
  if (!Number.isInteger(sector) || !sectors[sector]) return null;
  const { times } = courseTree(sectors, origin, chart, jumpTurns, undefined, gates);
  if (times.has(sector)) return null;
  const target = sectors[sector];
  let best = null,
    distance = Infinity;
  for (const id of times.keys()) {
    for (const next of sectors[id].links) {
      if (times.has(next)) continue;
      const { x, y } = sectors[next];
      const d = Math.hypot(x - target.x, y - target.y);
      if (d < distance) {
        best = next;
        distance = d;
      }
    }
  }
  return best;
}
