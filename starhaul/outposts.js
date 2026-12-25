import { buyCargo, loadCargo, unloadCargo } from "./ledger.js?v=11";
import { priceGuide, projectPost, localBids, recordSale } from "./traffic.js?v=11";

export const siteLimits = { mine: 3, post: 3 };
export const buildPrices = { mine: 3000, post: 2000 };
export const storage = { mine: 12, post: 40 };
export const oreHours = 2;
const orePeriod = oreHours * 3600000;
export const maxAskingPrice = 9999;
const names = ["iron ore", "provisions", "microchips", "nova crystals"];

function check(valid, message) {
  if (!valid) throw new Error(message);
}

export function siteType(sector) {
  return sector.kind === "belt" ? "mine" : "post";
}

// Project production without writing on reads. Advancing every completed
// cycle, even when storage is full, prevents a backlog of surplus ore.
function inventory(site, now, sectors, id) {
  if (site.type === "post") return projectPost(site, now, sectors, id);
  const stock = [...site.stock];
  const cycles = Math.max(0, Math.floor((now - site.at) / orePeriod));
  stock[0] = Math.min(storage.mine, stock[0] + cycles);
  return { ...site, stock, at: site.at + cycles * orePeriod };
}

export function outpostView(p, w, now, pilot, sectors) {
  const result = {};
  for (const id of p.mapped) {
    const site = w.outposts?.[id];
    if (!site || !sectors[id]) continue;
    const current = inventory(site, now, sectors, id);
    const { type, name, owner, revision, stock, at } = current;
    const detail = { type, name, owner, stock, revision };
    if (type === "mine") {
      detail.nextAt = stock[0] === storage.mine ? null : at + orePeriod;
    } else {
      detail.prices = current.prices;
      if (pilot === owner) {
        detail.cash = current.cash;
        detail.receipts = (current.receipts ?? []).map((sale) => ({ ...sale }));
        detail.bids = localBids(sectors, id);
        detail.nextBuyerAt = current.nextBuyerAt ?? 0;
      }
    }
    result[id] = detail;
  }
  return result;
}

// The caller passes the ship's actual capacity from the game rules. No ship,
// owner, price or outpost type supplied by a client determines the outcome.
export function outpostAction(p, w, a, now, pilot, sectors, capacity) {
  const id = p.sector;
  check(id > 7 && sectors[id] && a.target === id, "Travel to that frontier sector first.");
  const original = w.outposts?.[id];
  if (a.op === "build") {
    check(!original, "A pilot already operates an outpost here.");
    const type = siteType(sectors[id]);
    const owned = Object.values(w.outposts ?? {}).filter((s) => s.owner === pilot && s.type === type).length;
    check(
      owned < siteLimits[type],
      type === "mine" ? "You already operate three mines." : "You already operate three trading posts.",
    );
    const cost = buildPrices[type];
    check(p.credits >= cost, "Not enough credits to build this outpost.");
    const name = sectors[id].name + (type === "mine" ? " Mine" : " Exchange");
    const initial =
      type === "mine"
        ? { at: now, stock: [1, 0, 0, 0] }
        : { at: now, cash: 0, prices: [...priceGuide], stock: [0, 0, 0, 0] };
    w.outposts ??= {};
    w.outposts[id] = { name, owner: pilot, type, revision: 0, ...initial };
    p.credits -= cost;
    return "Opened " + name + " for " + cost + " cr.";
  }

  check(original, "There is no outpost here.");
  const site = inventory(original, now, sectors, id);
  check(a.revision === site.revision, "This outpost changed. Check the latest inventory.");
  const mine = site.type === "mine";
  const owner = site.owner === pilot;
  const next = { ...site, revision: site.revision + 1 };
  let message;
  if (a.op === "prices") {
    check(owner && !mine, "Only the trader can set asking prices.");
    check(
      Array.isArray(a.prices) &&
        a.prices.length === priceGuide.length &&
        priceGuide.every(
          (_, i) => Number.isSafeInteger(a.prices[i]) && a.prices[i] >= 1 && a.prices[i] <= maxAskingPrice,
        ),
      "Set each price between 1 and 9,999 whole credits.",
    );
    next.prices = [...a.prices];
    message = "Updated asking prices at " + site.name + ".";
  } else if (a.op === "collect") {
    check(owner && !mine, "Only the trader can collect sale proceeds.");
    check(site.cash > 0, "There are no sale proceeds yet.");
    p.credits += site.cash;
    next.cash = 0;
    message = "Collected " + site.cash + " cr from " + site.name + ".";
  } else {
    const { good, qty, op } = a;
    check(Number.isInteger(good) && good >= 0 && good < priceGuide.length, "Choose a commodity.");
    check(Number.isSafeInteger(qty) && qty > 0, "Choose a positive quantity.");
    const item = qty + " × " + names[good];
    if (op === "list") {
      check(owner && !mine, "Only the trader can list goods here.");
      check(qty <= p.cargo[good], "Not enough cargo on board.");
      const used = next.stock.reduce((sum, n) => sum + n, 0);
      check(qty <= storage.post - used, "Not enough room at the trading post.");
      loadCargo(next, good, unloadCargo(p, good, qty));
      message = "Listed " + item + " at " + site.name + ".";
    } else {
      const buy = op === "buy";
      check(buy ? !mine && !owner : op === "take" && owner, "This transfer is not allowed.");
      check(qty <= next.stock[good], "Insufficient outpost stock.");
      const used = p.cargo.reduce((sum, n) => sum + n, 0);
      check(qty <= capacity - used, "Free up cargo space on your ship.");
      if (buy) {
        check(a.price === site.prices[good], "Review the current unit price.");
        const cost = qty * site.prices[good];
        check(p.credits >= cost, "Not enough credits for this purchase.");
        p.credits -= cost;
        recordSale(next, pilot, false, good, qty, now);
        buyCargo(p, now, "Trading post", good, Array(qty).fill(site.prices[good]));
        message = "Bought " + item + " from " + site.name + " for " + cost + " cr.";
      } else {
        const prices = unloadCargo(next, good, qty);
        loadCargo(p, good, mine ? Array(qty).fill(0) : prices);
        message = "Loaded " + item + " from " + site.name + ".";
      }
    }
  }
  w.outposts[id] = next;
  return message;
}
