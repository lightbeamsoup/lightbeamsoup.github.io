import { demand } from "./commerce.js";
// Five local shuttles, seventeen frontier crews and sixty-two deep-space ships.
// Each ship advances one actual jump every three minutes, even between visits.
export const stopMs = 180_000;
const manifests = [
  { role: "Hauler", asset: "hauler", good: 0, item: "iron ore", qty: 3, pay: 360 },
  { role: "Courier", asset: "scout", good: 1, item: "provisions", qty: 3, pay: 264 },
  { role: "Mechanic", asset: "ship", good: 2, item: "microchips", qty: 2, pay: 470 },
  { role: "Broker", asset: "cruiser", good: 3, item: "nova crystal", qty: 1, pay: 390 },
];
const first = "Tavi Luz Milo Jun Anya Theo Sora Remy Ada Kit Dex Noor".split(" ");
const last = "Pike Vega Khan Moss Lin Cruz Gray".split(" ");
const schedules = new WeakMap();

// A depth-first tour walks each edge of a spanning tree in both directions.
// Omitting the final return to start gives a loop with no teleport at the seam.
function tour(sectors, firstId, lastId) {
  const path = [],
    seen = new Set(),
    stack = [firstId];
  while (stack.length) {
    const here = stack.at(-1);
    path.push(here);
    seen.add(here);
    const next = sectors[here].links.find((id) => id >= firstId && id <= lastId && !seen.has(id));
    if (next) stack.push(next);
    else stack.pop();
  }
  path.pop();
  return path;
}

function schedule(sectors) {
  if (schedules.has(sectors)) return schedules.get(sectors);
  const ships = [];
  function line(path, count) {
    for (let i = 0; i < count; i++) {
      const shipId = ships.length;
      const name = first[shipId % first.length] + " " + last[shipId % last.length];
      const { role, asset } = manifests[shipId % manifests.length];
      // Space departures over the whole circuit, including partial stops.
      const offset = Math.floor((i * path.length * stopMs) / count);
      ships.push({ path, offset, shipId, name, role, asset });
    }
  }
  line([1, 2, 6, 5, 1, 4, 3, 2, 1, 5, 7, 4], 5);
  line(tour(sectors, 8, 91), 17);
  line(tour(sectors, 92, sectors.length - 1), 62);
  schedules.set(sectors, ships);
  return ships;
}

export function trafficView(player, world, now, pilot, sectors) {
  const mapped = new Set(player.mapped),
    traffic = {};
  for (const { path, offset, shipId, name, role, asset } of schedule(sectors)) {
    const slot = Math.floor((now + offset) / stopMs);
    const here = path[slot % path.length];
    if (!mapped.has(here)) continue;
    // The numeric contact ID identifies a particular stop, not just a ship.
    // A stale click stays invalid even when the same ship returns.
    const id = slot * 100 + shipId;
    const next = path[(slot + 1) % path.length];
    // Merchants change their orders at each stop to match local shortages.
    const { good, item, qty, pay } = manifests[demand(sectors[here], 1 + (shipId % 2))];
    (traffic[here] ??= []).push({
      id,
      shipId,
      name,
      role,
      asset,
      offer: { good, item, qty, pay },
      destination: mapped.has(next) ? next : null,
      departAt: (slot + 1) * stopMs - offset,
      claimed: world.contacts?.[shipId] >= id,
    });
  }
  return traffic;
}

export function contact(player, world, action, now, pilot, sectors) {
  const nearby = trafficView(player, world, now, pilot, sectors)[player.sector];
  const npc = nearby?.find((ship) => ship.id === action.id);
  if (!npc) throw Error("That ship has already left.");
  if (npc.claimed) throw Error("Another pilot already filled this order.");
  const { good, item, qty, pay } = npc.offer;
  if (player.cargo[good] < qty) throw Error("Bring " + qty + " × " + item + " first.");
  // One shared sale per stop, with just the latest receipt per ship persisted.
  world.contacts ??= {};
  world.contacts[npc.shipId] = npc.id;
  player.cargo[good] -= qty;
  player.credits += pay;
  return "Sold " + qty + " × " + item + " to " + npc.name + ". +" + pay + " cr.";
}
