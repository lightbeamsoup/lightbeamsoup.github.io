// These are overlays. Ordinary links, civilian paths and the seeded galaxy
// stay the same when a pilot learns about a new region or wormhole.
const core = { name: "Haven Core", danger: "safe" };
const inner = { name: "Inner Frontier", danger: "frontier" };
const rim = [
  { name: "Brightwater", danger: "calm" },
  { name: "Ash Passage", danger: "hot" },
  { name: "Meridian", danger: "calm" },
  { name: "Gallows Reach", danger: "hot" },
  { name: "Quiet Sea", danger: "calm" },
  { name: "Opal Shoals", danger: "calm" },
  { name: "Red Marches", danger: "hot" },
  { name: "Blue Strand", danger: "calm" },
];

let regions = [];
export function configureRegions(sectors) {
  regions = sectors.map((s) => {
    if (!s) return null;
    if (s.id <= 7) return core;
    if (s.id <= 37) return inner;
    // Undo the map's elliptical spacing before splitting it into octants.
    // The 20-degree offset keeps each region connected by its ordinary links.
    const degrees = (Math.atan2(s.y / 176, s.x / 236) * 180) / Math.PI;
    return rim[Math.floor(((degrees + 360 + 20) % 360) / 45)];
  });
}

export const region = (id) => (Number.isInteger(id) ? (regions[id] ?? null) : null);

export function hasRaider(id) {
  const danger = region(id)?.danger;
  if (!danger || danger === "safe") return false;
  if (danger === "calm") return id % 8 === 1;
  if (id % 4 === 1) return true;
  // Keep the old frontier patrols and add 27% of the remaining sites in
  // dangerous regions. Hash by ID so visits and server restarts never reroll.
  return danger === "hot" && Math.imul(id, 0x9e3779b1) >>> 0 < 0.27 * 2 ** 32;
}

// Fixed pairs at well-connected, raider-free ports. Each replaces 14–32
// ordinary jumps. Traversal is a separate action, never part of a normal link.
const passages = new Map();
for (const [a, b] of [
  [8, 588],
  [18, 552],
  [20, 528],
  [36, 655],
  [59, 855],
  [61, 598],
  [90, 562],
  [114, 652],
  [236, 720],
  [291, 452],
  [354, 595],
  [375, 551],
  [432, 731],
  [589, 808],
  [653, 786],
  [747, 802],
]) {
  passages.set(a, b);
  passages.set(b, a);
}
export const wormhole = (id) => passages.get(id) ?? null;
