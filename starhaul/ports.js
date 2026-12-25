import { hasRaider, wormhole } from "./regions.js";

// Keep the lanes, gate endpoints and early trade circuits stable. Outside
// these sites the frontier is mostly open space, including every dead end.
let facilities = [],
  candidates = [],
  chartDock;
export function configurePorts(sectors) {
  const ports = new Set([1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 18, 19, 43, 69, 75]);
  const belts = new Set([6, 9, 16, 23, 40]);
  const outer = sectors.slice(20).filter((s) => s.links.length > 1);
  for (const sector of outer) if (wormhole(sector.id)) ports.add(sector.id);

  // Sample without replacement. Use an independent stream so changing
  // commodities or quotas cannot change the sector graph.
  let seed = 27182;
  for (let i = outer.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [outer[i], outer[j]] = [outer[j], outer[i]];
  }
  for (const s of outer) {
    if (s.kind === "belt") {
      if (belts.size < 128) belts.add(s.id);
    } else if (s.kind !== "empty" && ports.size < 256) ports.add(s.id);
  }
  facilities = sectors.map((s) => {
    if (!s) return null;
    if (ports.has(s.id)) return s.id === 1 ? "hub" : "trade";
    if (!belts.has(s.id)) s.kind = "empty";
    return null;
  });

  // Place each new base at a safe port far from the existing supply network.
  // Use ordinary jumps so a new pilot does not need to know the gates.
  const distances = sectors.map(() => Infinity);
  const eligible = outer.filter((s) => ports.has(s.id) && !hasRaider(s.id));
  let next = 4;
  for (let i = 0; i < 12; i++) {
    facilities[next] = "base";
    distances[next] = 0;
    const queue = [next];
    for (const id of queue) {
      for (const to of sectors[id].links)
        if (distances[to] > distances[id] + 1) {
          distances[to] = distances[id] + 1;
          queue.push(to);
        }
    }
    next = eligible.reduce((best, s) => (distances[s.id] > distances[best] ? s.id : best), next);
  }
  // The second dock upgrades an existing trade port. Its secret placement
  // can change each season without changing a single lane or supply base.
  candidates = eligible
    .filter((s) => s.id >= 600 && facilities[s.id] === "trade" && !wormhole(s.id))
    .map((s) => s.id);
  chartDock = deepDock({});
}
export const deepDock = (world) => candidates[(world.dockSeed ?? 0) % candidates.length];
// Only the browser sets the dock learned from its current pilot's chart.
// The Worker always passes the actual dock from the saved universe below.
export function setChartDock(id) {
  chartDock = id;
}
export const port = (id) => serviceAt(id, chartDock);
export function serviceAt(id, dock) {
  if (!Number.isInteger(id) || !facilities[id]) return null;
  return id === dock ? "hub" : facilities[id];
}

export function checkService(id, type, dock = chartDock) {
  const here = serviceAt(id, dock);
  if (here === "hub") return;
  if (["ship", "reload", "reclaim", "upgrade"].includes(type))
    throw Error("Visit a star dock shipyard to change ships or upgrade.");
  if ((type === "torpedo" || type === "stock") && here !== "base")
    throw Error("Visit a military base or star dock to buy supplies.");
  if (type === "repair" && !here) throw Error("Visit a port for hull repairs.");
}
