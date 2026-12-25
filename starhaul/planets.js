// Slot zero keeps the original sector ID, including sector 1024. Additional
// slots live in separate ranges so legacy saves need no data migration.
const sectors = 1024;
export const maxPlanets = 5;

export function planetSector(key) {
  // Object.keys returns strings. Commands, by contrast, must supply numbers.
  if (typeof key === "string" && /^[1-9]\d{0,3}$/.test(key)) key = Number(key);
  if (!Number.isInteger(key) || key < 1 || key > sectors * maxPlanets) return 0;
  return ((key - 1) % sectors) + 1;
}

export function planetKeys(planets, sector) {
  const keys = [];
  if (!planets || !Number.isInteger(sector) || sector < 1 || sector > sectors) return keys;
  for (let slot = 0; slot < maxPlanets; slot++) {
    const key = sector + sectors * slot;
    if (planets[key]) keys.push(key);
  }
  return keys;
}

export function freePlanetKey(planets, sector) {
  if (!Number.isInteger(sector) || sector < 8 || sector > sectors)
    throw Error("Found a planet beyond the seven core sectors.");
  for (let slot = 0; slot < maxPlanets; slot++) {
    const key = sector + sectors * slot;
    if (!planets?.[key]) return key;
  }
  throw Error("This sector already has five planets.");
}

export function planetKey(p, w, action) {
  const key = action.planet === undefined ? p.sector : action.planet;
  if (
    !Number.isInteger(key) ||
    planetSector(key) !== p.sector ||
    (action.target !== undefined && action.target !== p.sector) ||
    !w.planets?.[key]
  )
    throw Error("Choose a colony in your own sector while in orbit.");
  return key;
}
