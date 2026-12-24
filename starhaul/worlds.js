// The Seed outcome is tied to the sector and a private per-galaxy roll.
// Old saves use the original temperate growth, capacity and factory rules.
export const worldClasses = {
  temperate: { code: "M", name: "Temperate", hours: 4, store: 18, trait: "Balanced farms and industry" },
  garden: { code: "G", name: "Garden", hours: 2, store: 24, trait: "Double food production" },
  forge: {
    code: "F",
    name: "Forge",
    hours: 8,
    store: 12,
    trait: "Factories add 1 cr per 100 settlers each cycle",
  },
  ocean: {
    code: "O",
    name: "Ocean",
    hours: 3,
    store: 18,
    trait: "Each farm grows one extra settler per cycle",
  },
  glacial: {
    code: "I",
    name: "Glacial",
    hours: 8,
    store: 30,
    trait: "Cold storage adds 250 cr of treasury space",
  },
};
export const worldType = (c) => worldClasses[c.worldClass] ?? worldClasses.temperate;
export function rollClass(sector, salt = 3) {
  const n = Math.imul(sector ^ salt, 2654435761);
  const roll = ((n ^ (n >>> 16)) >>> 0) % 100;
  return roll < 35
    ? "temperate"
    : roll < 55
      ? "garden"
      : roll < 73
        ? "forge"
        : roll < 88
          ? "ocean"
          : "glacial";
}

// Measure work in half cycles so disruptions cut farm output in half too.
// Only the fractional remainder carries over when storage fills.
export function growFood(planet, cycles) {
  if (!planet.farms || !cycles) return;
  const { hours, store } = worldType(planet);
  const perUnit = 6 * hours;
  const work = (planet.farmWork ?? 0) + cycles * planet.farms * (planet.disruption > 0 ? 1 : 2);
  planet.provisions = Math.min(store, (planet.provisions ?? 0) + Math.floor(work / perUnit));
  planet.farmWork = work % perUnit;
}
