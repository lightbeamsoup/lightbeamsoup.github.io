// A port takes deliveries of all four commodities up to warehouse capacity.
// Only local products can be bought back. Imports stay in the local economy.
const products = {
  haven: [0, 1],
  lava: [0, 3],
  green: [1, 2],
  station: [0, 2],
  purple: [2, 3],
  ice: [0, 3],
  belt: [],
  empty: [],
};
export const exportsAt = (sector) => products[sector.kind];

export function demand(sector, offset = 0) {
  // Belts supply ore and crystals directly through mining.
  const imports =
    sector.kind === "belt" ? [1, 2] : [0, 1, 2, 3].filter((i) => !exportsAt(sector).includes(i));
  return imports[(sector.id + offset) % imports.length];
}

// A small local variation breaks ties between producers. The price curve
// still depends on actual stock, including deliveries and older world saves.
const supply = {
  haven: [119, 145, 70, 67],
  lava: [153, 57, 79, 121],
  green: [53, 156, 113, 78],
  station: [116, 77, 154, 84],
  purple: [94, 55, 128, 137],
  ice: [134, 86, 51, 143],
};
export function targetStock(sector, good) {
  return supply[sector.kind][good] + ((sector.id * 17 + good * 7) % 13) - 6;
}
