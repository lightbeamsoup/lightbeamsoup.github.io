import { saleFigures, sellCargo, unloadCargo } from "./ledger.js?v=12";
import { demand } from "./commerce.js?v=10";
// Five local shuttles, seventeen frontier crews and sixty-two deep-space ships.
// Each ship advances one actual jump every three minutes, even between visits.
export const stopMs = 180_000;
export const priceGuide = [80, 56, 168, 295];
export const buyerHours = 2;
export const receiptLimit = 8;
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

// At a public port, crews look for imports. A stop in empty space can
// attract any of the four orders, including goods exported by nearby ports.
function order(sector, shipId) {
  return manifests[demand(sector, 1 + (shipId % 4))];
}

// Each crew returns to this sector on a fixed loop. Index just the stops of
// sectors with a post. Even years away take at most 40 successful sales to
// simulate, independent of the number of days since the last visit.
const callers = new WeakMap();
function arrivals(sectors, id) {
  if (!callers.has(sectors)) callers.set(sectors, new Map());
  const sites = callers.get(sectors);
  if (!sites.has(id)) {
    const stops = [],
      bids = [0, 0, 0, 0];
    for (const { path, offset, shipId, name } of schedule(sectors)) {
      let index = path.indexOf(id);
      if (index < 0) continue;
      const { good, qty, pay } = order(sectors[id], shipId);
      // Personal delivery still pays a premium over automated service.
      const budget = Math.floor((pay * (64 + ((shipId * 5 + id * 7) % 27))) / (100 * qty));
      bids[good] = Math.max(bids[good], budget);
      for (; index >= 0; index = path.indexOf(id, index + 1)) {
        stops.push({ shipId, name, good, qty, budget, index, offset, length: path.length });
      }
    }
    sites.set(id, { stops, bids });
  }
  return sites.get(id);
}

export const localBids = (sectors, id) => [...arrivals(sectors, id).bids];

export function recordSale(post, buyer, npc, good, qty, at) {
  const price = post.prices[good];
  const figures = saleFigures(post, good, qty, price * qty);
  unloadCargo(post, good, qty);
  post.cash += price * qty;
  post.receipts = [{ buyer, npc, good, qty, price, at, ...figures }, ...(post.receipts ?? [])].slice(
    0,
    receiptLimit,
  );
}

// A crew tries posted stock on arrival. Unfilled orders stay open to local
// pilots for the rest of the stop. Never replay an arrival after listing,
// restocking or repricing. Only an accepted post command commits this copy.
export function projectPost(site, now, sectors, id) {
  const post = { ...site, stock: [...site.stock], prices: [...(site.prices ?? priceGuide)] };
  const previous = site.at ?? now;
  post.at = Math.max(previous, now);
  let ready = Math.max(previous + 1, site.nextBuyerAt ?? 0);
  if (ready > now || !post.stock.some(Boolean)) return post;
  const { stops } = arrivals(sectors, id);
  while (ready <= now) {
    let at = Infinity,
      buyer;
    for (const stop of stops) {
      if (!post.stock[stop.good] || post.prices[stop.good] > stop.budget) continue;
      const first = stop.index * stopMs - stop.offset;
      const period = stop.length * stopMs;
      const arrival = first + Math.ceil((ready - first) / period) * period;
      if (arrival < at) {
        at = arrival;
        buyer = stop;
      }
    }
    if (at > now) break;
    const qty = Math.min(post.stock[buyer.good], buyer.qty);
    recordSale(post, buyer.name, true, buyer.good, qty, at);
    // Keep the claimed stop even if a flurry of player sales fills the ledger.
    post.lastOrder = ((at + buyer.offset) / stopMs) * 100 + buyer.shipId;
    post.revision++;
    ready = post.nextBuyerAt = at + buyerHours * 3600000;
  }
  return post;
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
    const { good, item, qty, pay } = order(sectors[here], shipId);
    const site = world.outposts?.[here];
    const filledAtPost = site?.type === "post" && projectPost(site, now, sectors, here).lastOrder === id;
    (traffic[here] ??= []).push({
      id,
      shipId,
      name,
      role,
      asset,
      offer: { good, item, qty, pay },
      destination: mapped.has(next) ? next : null,
      departAt: (slot + 1) * stopMs - offset,
      claimed: filledAtPost || world.contacts?.[shipId] >= id,
      filledAtPost,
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
  const result = sellCargo(player, now, "NPC · " + npc.name, good, qty, pay);
  player.credits += pay;
  return "Sold " + qty + " × " + item + " to " + npc.name + ". +" + pay + " cr." + result;
}
