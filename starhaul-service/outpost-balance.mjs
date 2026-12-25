import assert from "node:assert/strict";
import { newPlayer, newWorld, view, apply, sectors } from "../starhaul/game.js";
// Pure production and sale ceiling. Position pilots at the required sectors to
// exclude transit, survey rewards and intervening combat.
const planets = [8, 10, 11],
  mines = [16, 23, 40],
  posts = [43, 69, 75],
  assets = [...planets, ...mines, ...posts];
const start = Date.UTC(2027, 0, 1);
const days = Number(process.argv[2] ?? 60);
assert.ok(Number.isInteger(days) && days >= 1 && days <= 365);
console.log({ days });
for (const takeOpeningOre of [true, false]) {
  const w = newWorld();
  let now = start;
  const owner = { ...newPlayer(), credits: 30000 },
    buyer = newPlayer();
  const initialBuyerCash = buyer.credits;
  function label(p) {
    return p === owner ? "Owner" : "Buyer";
  }
  function at(p, id) {
    p.sector = id;
    if (!p.mapped.includes(id)) p.mapped.push(id);
  }
  function directory() {
    return [owner, buyer].map((p) => ({ sector: p.sector, name: label(p) }));
  }
  function act(p, a) {
    apply(p, w, a, now, label(p), directory());
  }
  function state(p) {
    return view(p, w, now, label(p), directory());
  }
  function site(p, op, qty) {
    const target = p.sector;
    const o = state(p).outposts[target];
    act(p, { type: "outpost", target, op, qty, good: 0, revision: o?.revision, price: o?.prices?.[0] });
  }
  act(owner, { type: "torpedo" });
  act(owner, { type: "torpedo" });
  for (const sector of planets) {
    at(owner, sector);
    act(owner, { type: "found", name: "Colony " + sector });
  }
  assert.equal(owner.credits, 23000);
  for (const id of [...mines, ...posts]) {
    at(owner, id);
    site(owner, "build");
  }
  assert.equal(owner.credits, 8000);
  let total = 0,
    sales = 0,
    count = 0;
  for (let day = takeOpeningOre ? 0 : 1; day <= days; day++) {
    now = start + day * 86400000;
    at(owner, 1);
    const snapshot = state(owner);
    assert.equal(snapshot.coverage.active.length, 9);
    for (const id of assets) assert.equal(snapshot.intel[id].method, "relay");
    for (const id of planets) assert.equal(snapshot.planets[id].owner, "Owner");
    for (const [i, id] of mines.entries()) {
      const qty = snapshot.outposts[id].stock[0];
      assert.equal(qty, day === 0 ? 1 : 12);
      at(owner, id);
      site(owner, "take", qty);
      total += qty;
      at(owner, posts[i]);
      site(owner, "list", qty);
      at(owner, 1);
      at(buyer, posts[i]);
      const stock = state(buyer).outposts[posts[i]];
      assert.equal(stock.prices[0], 80);
      assert.equal(stock.stock[0], qty);
      const paid = qty * stock.prices[0];
      site(buyer, "buy", qty);
      assert.equal(state(buyer).outposts[posts[i]].cash, undefined);
      const remote = state(owner);
      assert.equal(remote.outposts[posts[i]].cash, paid);
      assert.equal(remote.outposts[posts[i]].stock[0], 0);
      assert.deepEqual(remote.intel[posts[i]].pilots, ["Buyer"]);
      at(owner, posts[i]);
      site(owner, "collect");
      sales += paid;
      count++;
      const item = state(buyer).markets[posts[i]][0];
      act(buyer, { type: "sell", good: 0, qty, price: item.sell, stock: item.stock });
      assert.equal(owner.credits, 8000 + sales);
      assert.equal(owner.cargo[0] + buyer.cargo[0], 0);
    }
  }
  assert.equal(total, 3 * (days * 12 + Number(takeOpeningOre)));
  assert.equal(sales, total * 80);
  console.log({
    takeOpeningOre,
    total,
    sales,
    count,
    afterBuildings: sales - 15000,
    afterBuildingsAndTwoSeeds: owner.credits - 30000,
    buyerResaleProfit: buyer.credits - initialBuyerCash,
  });
}

// Compare pricing strategies over the same interval with real NPC routes. No human
// buyers, no free stock and no colony income. Empty three mines once a day,
// limited by each receiving post's remaining space. Day 0 uses opening ore.
// Leave the last 24 hours for buyers and collect on the final morning.
const dayMs = 86400000;
const deep = sectors
  .filter((s) => s?.id > 700 && s.kind === "empty")
  .slice(0, 3)
  .map((s) => s.id);
function npcSales(destinations, ask) {
  const world = newWorld();
  const p = { ...newPlayer(), credits: 30000, evaded: true };
  p.mapped.push(...mines, ...destinations);
  const startingCredits = p.credits;
  let now = start;
  const site = (target, op, qty) => {
    p.sector = target;
    const { revision, prices } = view(p, world, now).outposts[target] ?? {};
    if (op === "prices") prices[0] = ask;
    apply(p, world, { type: "outpost", target, op, revision, good: 0, qty, prices }, now);
  };
  for (const id of [...mines, ...destinations]) site(id, "build");
  const afterBuild = p.credits;
  for (const id of destinations) site(id, "prices");
  let listed = 0;
  for (let day = 0; day <= days; day++) {
    now = start + day * dayMs;
    p.sector = 1;
    const { outposts } = view(p, world, now);
    for (const [i, id] of destinations.entries()) {
      const post = outposts[id];
      assert.ok(post.receipts.every((r) => r.npc && r.price === ask));
      if (post.cash) site(id, "collect");
      const qty = Math.min(outposts[mines[i]].stock[0], 40 - post.stock[0]);
      if (qty && day < days) {
        site(mines[i], "take", qty);
        site(id, "list", qty);
        listed += qty;
      }
    }
  }
  const { outposts } = view(p, world, now);
  const remaining = destinations.reduce((n, id) => n + outposts[id].stock[0], 0);
  const sold = listed - remaining;
  assert.equal(p.credits - afterBuild, sold * ask);
  assert.ok(listed <= 3 * (1 + (days - 1) * 12));
  if (ask === 110) assert.equal(sold, 0);
  if (ask === 80) assert.ok(sold > 0);
  return {
    sectors: destinations.join(", "),
    ask,
    listed,
    sold,
    remaining,
    gross: sold * ask,
    netOfConstruction: p.credits - startingCredits,
  };
}

console.table(
  [posts, [13, 14, 15], deep].flatMap((ids) => [80, 95, 104, 110].map((ask) => npcSales(ids, ask))),
);
