export const siteLimits = { mine: 3, post: 3 };
export const buildPrices = { mine: 3000, post: 2000 };
export const storage = { mine: 12, post: 40 };
export const oreHours = 2;
const orePeriod = oreHours * 3600000;
const prices = [80, 56, 168, 295];
const names = ["iron ore", "provisions", "microchips", "nova crystals"];

function check(valid, message) {
  if (!valid) throw new Error(message);
}

export function siteType(sector) {
  return sector.kind === "belt" ? "mine" : "post";
}

// Project production without writing on reads. Advancing every completed
// cycle, even when storage is full, prevents a backlog of surplus ore.
function inventory(site, now) {
  const stock = [...site.stock];
  if (site.type !== "mine") return { stock };
  const cycles = Math.max(0, Math.floor((now - site.at) / orePeriod));
  stock[0] = Math.min(storage.mine, stock[0] + cycles);
  return { stock, at: site.at + cycles * orePeriod };
}

export function outpostView(p, w, now, pilot, sectors) {
  const result = {};
  for (const id of p.mapped) {
    const site = w.outposts?.[id];
    if (!site || !sectors[id]) continue;
    const { type, name, owner, revision } = site;
    const { stock, at } = inventory(site, now);
    const detail = { type, name, owner, stock, revision };
    if (type === "mine") {
      detail.nextAt = stock[0] === storage.mine ? null : at + orePeriod;
    } else {
      detail.prices = [...prices];
      if (pilot === owner) detail.cash = site.cash;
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
  const site = w.outposts?.[id];
  if (a.op === "build") {
    check(!site, "A pilot already operates an outpost here.");
    const type = siteType(sectors[id]);
    const owned = Object.values(w.outposts ?? {}).filter((s) => s.owner === pilot && s.type === type).length;
    check(
      owned < siteLimits[type],
      type === "mine" ? "You already operate three mines." : "You already operate three trading posts.",
    );
    const cost = buildPrices[type];
    check(p.credits >= cost, "Not enough credits to build this outpost.");
    const name = sectors[id].name + (type === "mine" ? " Mine" : " Exchange");
    const initial = type === "mine" ? { at: now, stock: [1, 0, 0, 0] } : { cash: 0, stock: [0, 0, 0, 0] };
    w.outposts ??= {};
    w.outposts[id] = { name, owner: pilot, type, revision: 0, ...initial };
    p.credits -= cost;
    return "Opened " + name + " for " + cost + " cr.";
  }

  check(site, "There is no outpost here.");
  check(a.revision === site.revision, "This outpost changed. Check the latest inventory.");
  const mine = site.type === "mine";
  const owner = site.owner === pilot;
  const next = { ...site, ...inventory(site, now), revision: site.revision + 1 };
  let message;
  if (a.op === "collect") {
    check(owner && !mine, "Only the trader can collect sale proceeds.");
    check(site.cash > 0, "There are no sale proceeds yet.");
    p.credits += site.cash;
    next.cash = 0;
    message = "Collected " + site.cash + " cr from " + site.name + ".";
  } else {
    const { good, qty, op } = a;
    check(Number.isInteger(good) && good >= 0 && good < prices.length, "Choose a commodity.");
    check(Number.isSafeInteger(qty) && qty > 0, "Choose a positive quantity.");
    const item = qty + " × " + names[good];
    if (op === "list") {
      check(owner && !mine, "Only the trader can list goods here.");
      check(qty <= p.cargo[good], "Not enough cargo on board.");
      const used = next.stock.reduce((sum, n) => sum + n, 0);
      check(qty <= storage.post - used, "Not enough room at the trading post.");
      p.cargo[good] -= qty;
      next.stock[good] += qty;
      message = "Listed " + item + " at " + site.name + ".";
    } else {
      const buy = op === "buy";
      check(buy ? !mine && !owner : op === "take" && owner, "This transfer is not allowed.");
      check(qty <= next.stock[good], "Insufficient outpost stock.");
      const used = p.cargo.reduce((sum, n) => sum + n, 0);
      check(qty <= capacity - used, "Free up cargo space on your ship.");
      if (buy) {
        check(a.price === prices[good], "Review the current unit price.");
        const cost = qty * prices[good];
        check(p.credits >= cost, "Not enough credits for this purchase.");
        p.credits -= cost;
        next.cash += cost;
        message = "Bought " + item + " from " + site.name + " for " + cost + " cr.";
      } else {
        message = "Loaded " + item + " from " + site.name + ".";
      }
      next.stock[good] -= qty;
      p.cargo[good] += qty;
    }
  }
  w.outposts[id] = next;
  return message;
}
