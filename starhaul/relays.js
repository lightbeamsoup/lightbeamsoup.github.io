import { planetSector } from "./planets.js?v=7";

// Only the world's ownership records grant coverage. A saved list can choose
// between eligible sectors, never turn a visit, alliance or claim into a feed.
export const relayLimit = 9;

export function coverageFor(player, world, pilot) {
  const sites = {};
  for (const [key, colony] of Object.entries(world.planets ?? {})) {
    const id = planetSector(key);
    if (id && colony.owner === pilot) (sites[id] ??= {}).colony = true;
  }
  for (const [id, site] of Object.entries(world.outposts ?? {})) {
    if (site.owner === pilot) (sites[id] ??= {})[site.type] = true;
  }

  // Fill empty slots for existing saves too, without writing during polling.
  // Persisted choices take priority over the fallback order.
  const ids = Object.keys(sites).map(Number);
  const saved = (player.relays ?? []).filter((id) => Number.isInteger(id) && sites[id]);
  const active = [...new Set([...saved, ...ids])].slice(0, relayLimit);
  return { sites, active, limit: relayLimit };
}

export function switchRelay(player, world, pilot, action) {
  const { sites, active } = coverageFor(player, world, pilot);
  const id = player.sector;
  if (action.target !== id || !sites[id]) throw Error("Visit one of your colonies, mines or trading posts.");
  if (active.includes(id) || !active.includes(action.replace))
    throw Error("Coverage changed. Check your live sectors.");
  player.relays = active.map((n) => (n === action.replace ? id : n));
}
