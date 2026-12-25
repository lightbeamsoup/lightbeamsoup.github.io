import assert from "node:assert/strict";
import test from "node:test";
import { capacity, newPlayer, newWorld, sectors } from "./game.js";
import { outpostAction, outpostView } from "./outposts.js";
import { contact, trafficView, stopMs } from "./traffic.js";
import { outpostCommand, outpostPanel, outpostPrice } from "./outpost-panel.js";

const start = 1_800_000_000_000;
const hour = 3600000;
const belt = sectors.find((s) => s?.id > 7 && s.kind === "belt").id;

function fixture() {
  const world = newWorld();
  let now = start;
  const advance = (ms) => {
    now += ms;
  };
  function pilot(name, id) {
    const p = newPlayer();
    function move(to) {
      p.sector = to;
      if (!p.mapped.includes(to)) p.mapped.push(to);
    }
    move(id);
    const state = () => ({
      player: p,
      serverTime: now,
      name,
      season: 1,
      outposts: outpostView(p, world, now, name, sectors),
    });
    const command = (verb) => outpostCommand("outpost-" + verb, state(), p.sector);
    const act = (a) =>
      outpostAction(p, world, typeof a === "string" ? command(a) : a, now, name, sectors, capacity(p));
    function reject(a) {
      const before = structuredClone([p, world]);
      assert.throws(() => act(a));
      assert.deepEqual([p, world], before);
    }
    return { p, move, act, reject, command, state, site: () => state().outposts[p.sector] };
  }
  return { world, advance, pilot };
}

test("outposts follow terrain and remain independent of colonies, ports and belt mining", () => {
  const { world, pilot } = fixture();
  const a = pilot("Nova", 6);
  const b = pilot("Vega", 8);
  a.reject("build");
  a.move(belt);
  world.planets[belt] = { name: "Gem", owner: "Vega" };
  world.mines[belt] = start + 60000;
  world.ports[8] = { 0: { stock: 17, at: start } };
  const old = structuredClone(world);
  const credits = a.p.credits;
  a.act({ ...a.command("build"), owner: "Vega", price: 1, kind: "post" });
  assert.equal(a.site().type, "mine");
  assert.equal(a.site().owner, "Nova");
  assert.equal(a.p.credits, credits - 3000);
  assert.equal(b.state().outposts[belt], undefined);
  b.reject({ ...b.command("build"), target: belt });
  a.move(8);
  a.act("build");
  assert.equal(a.site().type, "post");
  assert.equal(a.p.credits, credits - 5000);
  b.reject("build");
  for (const field of ["planets", "mines", "ports"]) assert.deepEqual(world[field], old[field]);
  a.move(10);
  a.act("build");
  a.move(11);
  a.act("build");
  b.move(12);
  b.p.credits = 0;
  b.reject("build");
});

test("mine loading preserves partial cycles, respects the ship hold and never banks surplus ore", () => {
  const { pilot, advance } = fixture();
  const a = pilot("Nova", belt),
    b = pilot("Vega", belt);
  a.act("build");
  b.reject("take-0-1");
  b.reject("buy-0-1");
  advance(hour);
  assert.equal(a.site().stock[0], 1);
  a.act("take-0-1");
  advance(hour - 1);
  assert.equal(a.site().stock[0], 0);
  advance(1);
  assert.equal(a.site().stock[0], 1);
  advance(1000 * hour);
  assert.equal(a.site().stock[0], 12);
  assert.equal(a.site().nextAt, null);
  a.p.cargo[2] = capacity(a.p) - 3;
  a.reject("take-0-3");
  a.act("take-0-2");
  assert.equal(a.site().stock[0], 10);
  a.p.cargo[2] = 0;
  a.act("take-0-10");
  assert.equal(a.site().stock[0], 0);
  assert.equal(a.p.cargo[0], 13);
  assert.equal(a.site().nextAt, start + 1004 * hour);
});

test("pilots exchange finite inventory for credits, even with the post owner away", () => {
  const { pilot, advance } = fixture();
  const a = pilot("Nova", 8),
    b = pilot("Vega", 8);
  a.act("build");
  a.p.cargo[3] = 7;
  a.act("list-3-5");
  a.act("take-3-1");
  assert.equal(a.p.cargo[3], 3);
  const balance = a.p.credits + b.p.credits;
  const early = a.command("take-3-1");
  a.move(1);
  advance(100 * hour);
  assert.equal(a.state().outposts[8].cash, 0);
  const quote = b.command("buy-3-2");
  b.act(quote);
  b.reject(quote);
  assert.equal(b.p.cargo[3], 2);
  assert.equal(b.site().stock[3], 2);
  assert.equal("cash" in b.site(), false);
  a.reject(early);
  a.move(8);
  a.reject(early);
  assert.equal(a.site().cash, 2 * quote.price);
  a.act("collect");
  a.reject("collect");
  assert.equal(a.p.credits + b.p.credits, balance);
  assert.equal(a.p.cargo[3] + b.p.cargo[3] + a.site().stock[3], 7);
});

test("forged orders, overselling, self-purchases and overfilled stores leave all balances unchanged", () => {
  const { pilot } = fixture();
  const a = pilot("Nova", 8),
    b = pilot("Vega", 8);
  a.act("build");
  a.p.cargo[0] = 30;
  a.act("list-0-30");
  a.reject("list-0-1");
  a.p.cargo[2] = 11;
  a.reject("list-2-11");
  a.act("list-2-10");
  a.reject("buy-2-1");
  b.reject("list-2-1");
  b.reject("take-0-1");
  b.reject("buy-2-11");
  const order = b.command("buy-2-1");
  for (const patch of [
    { good: "2" },
    { good: -1 },
    { qty: 0 },
    { qty: 1.5 },
    { qty: -1 },
    { price: 1 },
    { op: "take", owner: "Nova" },
    { op: "constructor" },
  ]) {
    b.reject({ ...order, ...patch });
  }
  b.p.credits = 0;
  b.reject(order);
  b.p.credits = 1000;
  b.p.cargo[0] = capacity(b.p);
  b.reject(order);
  b.p.cargo[0]--;
  b.act(order);
  b.reject("collect");
});

test("panel actions reflect ownership, remote access, stock and available cargo space", () => {
  const { pilot } = fixture();
  const a = pilot("Nova", 8),
    b = pilot("Vega", 8);
  assert.match(outpostPanel(a.state(), 8), /data-do="outpost-build"/);
  a.act("build");
  a.p.cargo[0] = 5;
  assert.match(outpostPanel(a.state(), 8), /data-do="outpost-list-0-5"/);
  a.act("list-0-5");
  const panel = outpostPanel(b.state(), 8);
  assert.match(panel, /data-do="outpost-buy-0-5"/);
  assert.doesNotMatch(panel, /outpost-collect|outpost-list/);
  b.move(1);
  assert.doesNotMatch(outpostPanel(b.state(), 8), /data-do="outpost-/);
  b.move(belt);
  b.act("build");
  assert.match(outpostPanel(b.state(), belt), /data-do="outpost-take-0-1"/);
});

test("each operator can build three mines and three trading posts in separate sectors", () => {
  const { world, pilot } = fixture();
  const ids = (mine) => sectors.filter((s) => s?.id > 7 && (s.kind === "belt") === mine).map((s) => s.id);
  const mines = ids(true),
    posts = ids(false);
  const a = pilot("Nova", mines[0]),
    b = pilot("Jet", posts[3]);
  a.p.credits = 50000;
  for (const id of [...mines.slice(0, 3), ...posts.slice(0, 3)]) {
    a.move(id);
    assert.doesNotMatch(outpostPanel(a.state(), id), /outpost-build[^>]*disabled/);
    a.act("build");
  }
  assert.equal(a.p.credits, 35000);
  assert.equal(Object.keys(world.outposts).length, 6);
  for (const [id, kind] of [
    [mines[3], "post"],
    [posts[3], "mine"],
  ]) {
    a.move(id);
    const panel = outpostPanel(a.state(), id);
    assert.match(panel, /3 of 3/);
    assert.match(panel, /outpost-build[^>]*disabled/);
    a.reject({ ...a.command("build"), owner: "Jet", kind });
    b.move(id);
    b.act("build");
    assert.equal(b.site().owner, "Jet");
  }
});

test("only the local operator may set all four asks and a quote cannot survive repricing", () => {
  const { pilot } = fixture();
  const seller = pilot("Nova", 13),
    buyer = pilot("Vega", 13);
  seller.act("build");
  assert.equal(sectors[13].kind, "empty");
  assert.ok(seller.site().bids.every((bid) => bid > 0));
  seller.p.cargo[0] = 3;
  seller.act("list-0-3");
  const oldOrder = buyer.command("buy-0-2");
  const asks = [95, 1, 9999, 340];
  const priceAction = outpostPrice(
    {
      dataset: { revision: String(oldOrder.revision) },
      elements: { namedItem: (field) => ({ value: String(asks[Number(field.at(-1))]) }) },
    },
    13,
  );
  assert.deepEqual(priceAction, {
    type: "outpost",
    op: "prices",
    target: 13,
    revision: oldOrder.revision,
    prices: asks,
  });
  buyer.reject(priceAction);
  for (const prices of [
    null,
    [],
    {},
    new Array(4),
    [1, 2, 3],
    [1, 2, 3, 4, 5],
    ...[NaN, "1", null, 0, -1, 10000, 1.1].map((n) => [1, 2, n, 4]),
  ]) {
    seller.reject({ ...priceAction, prices });
  }
  seller.move(1);
  seller.reject(priceAction);
  seller.move(13);
  seller.act(priceAction);
  const quote = buyer.command("buy-0-2");
  assert.equal(quote.price, 95);
  assert.match(outpostPanel(seller.state(), 13), /id="post-prices"/);
  assert.match(outpostPanel(seller.state(), 13), /Pilots only/);
  assert.doesNotMatch(outpostPanel(buyer.state(), 13), /post-prices|Recent sales/);
  buyer.reject(oldOrder);
  buyer.reject({ ...quote, price: 80 });
  const before = buyer.p.credits;
  buyer.act(quote);
  assert.equal(buyer.p.credits, before - 190);
  assert.equal(seller.site().cash, 190);
  assert.deepEqual(seller.site().receipts, [
    { buyer: "Vega", npc: false, good: 0, qty: 2, price: 95, at: start, cost: null, profit: null },
  ]);
  assert.equal(buyer.site().receipts, undefined);
  assert.equal(buyer.site().bids, undefined);
  seller.move(belt);
  seller.act("build");
  seller.reject({ ...priceAction, target: belt, revision: 0 });
});

test("arriving crews buy at the posted ask once per visit, including when the owner is offline", () => {
  const { pilot, world, advance } = fixture();
  const seller = pilot("Nova", 13),
    buyer = pilot("Vega", 13);
  seller.act("build");
  seller.p.cargo[0] = 12;
  seller.act("list-0-12");
  const quote = buyer.command("buy-0-1");
  const original = structuredClone(world);
  const future = outpostView(buyer.p, world, start + 24 * hour, "Nova", sectors)[13];
  const first = future.receipts.at(-1);
  assert.equal(first.npc, true);
  assert.equal(first.good, 0);
  assert.equal(first.qty, 3);
  seller.move(1);
  advance(first.at - start - 1);
  assert.equal(buyer.site().stock[0], 12);
  advance(1);
  assert.equal(seller.state().outposts[13].cash, 240);
  assert.equal(buyer.site().stock[0], 9);
  assert.deepEqual(world, original);
  const [crew] = trafficView(buyer.p, world, first.at, "Vega", sectors)[13].filter(
    (s) => s.name === first.buyer,
  );
  assert.equal(crew.claimed, true);
  assert.equal(crew.filledAtPost, true);
  assert.equal(crew.departAt, first.at + stopMs);
  buyer.p.cargo[0] = 3;
  assert.throws(() => contact(buyer.p, world, { id: crew.id }, first.at, "Vega", sectors), /filled/);
  buyer.reject(quote);
  seller.move(13);
  const collect = seller.command("collect");
  const prior = seller.p.credits;
  seller.act(collect);
  assert.equal(seller.p.credits, prior + 240);
  assert.equal(seller.site().cash, 0);
  assert.equal(
    trafficView(buyer.p, world, first.at, "Vega", sectors)[13].find((s) => s.name === first.buyer).claimed,
    true,
  );
  seller.reject(collect);
  advance(2 * hour - 1);
  assert.equal(seller.site().stock[0], 9);
  advance(4 * 24 * hour);
  assert.equal(seller.site().cash, 720);
  assert.equal(seller.site().stock[0], 0);
  seller.act("collect");
  assert.equal(seller.p.credits, prior + 960);
});

test("prices and stock at the time of arrival decide the sale, with no time bank or retroactive buyers", () => {
  const { pilot, world, advance } = fixture();
  const seller = pilot("Nova", 13),
    buyer = pilot("Vega", 13);
  seller.act("build");
  seller.p.cargo[3] = 12;
  const max = seller.site().bids[3];
  const reprice = (ask) => seller.act({ ...seller.command("prices"), prices: [80, 56, 168, ask] });
  reprice(max + 1);
  seller.act("list-3-12");
  advance(21 * 24 * hour);
  assert.equal(seller.site().cash, 0);
  buyer.act("buy-3-1");
  assert.equal(seller.site().cash, max + 1);
  reprice(max);
  assert.equal(seller.site().stock[3], 11);
  const at = start + 21 * 24 * hour;
  advance(1000 * 24 * hour);
  const projected = seller.site();
  assert.equal(projected.receipts.length, 8);
  assert.ok(
    projected.receipts.every(({ price, buyer, at: t, npc }) => price === max && buyer && t > at && npc),
  );
  for (let i = 1; i < projected.receipts.length; i++)
    assert.ok(projected.receipts[i - 1].at - projected.receipts[i].at >= 2 * hour);
  assert.equal(projected.cash, max * 12 + 1);
  assert.equal(projected.stock[3], 0);
  reprice(1);
  assert.equal(world.outposts[13].cash, projected.cash);
  seller.p.cargo[3] = 2;
  seller.act("list-3-2");
  assert.equal(seller.site().stock[3], 2);
  advance(24 * hour);
  assert.equal(seller.site().cash, projected.cash + 2);
});

test("unfilled stops can still be filled in person but repricing mid-stop never replays an arrival", () => {
  const { pilot, world, advance } = fixture();
  const seller = pilot("Nova", 13),
    buyer = pilot("Vega", 13);
  seller.act("build");
  const at = start + hour;
  let crew,
    time = at;
  for (; !crew && time < at + hour; time += 1000) {
    crew = trafficView(buyer.p, world, time, "Vega", sectors)[13]?.[0];
    if (crew) break;
  }
  assert.ok(crew);
  advance(time - start);
  const { good, qty } = crew.offer;
  buyer.p.cargo[good] = qty;
  contact(buyer.p, world, { id: crew.id }, time, "Vega", sectors);
  seller.p.cargo[good] = qty;
  seller.act("list-" + good + "-" + qty);
  seller.act({ ...seller.command("prices"), prices: [1, 1, 1, 1] });
  assert.equal(seller.site().cash, 0);
  assert.equal(seller.site().stock[good], qty);
  const inPort = trafficView(buyer.p, world, time, "Vega", sectors)[13].find((s) => s.id === crew.id);
  assert.equal(inPort.claimed, true);
  assert.equal(inPort.filledAtPost, false);
});

test("listing and withdrawing retain costs, and offline sales do not mutate the saved lots", () => {
  const { pilot, world, advance } = fixture();
  const seller = pilot("Nova", 13);
  seller.act("build");
  seller.p.cargo[0] = 5;
  seller.p.cargoCosts = [[50, 51, 52, 53, 54], [], [], []];
  seller.act("list-0-5");
  seller.act("take-0-1");
  assert.deepEqual(seller.p.cargoCosts[0], [50]);
  const before = structuredClone(world);
  advance(24 * hour);
  const receipt = seller.site().receipts.at(-1);
  assert.equal(receipt.cost, 51 + 52 + 53);
  assert.equal(receipt.profit, 240 - receipt.cost);
  assert.deepEqual(world, before);
  seller.act("collect");
  assert.deepEqual(seller.site().receipts.at(-1), receipt);
  assert.deepEqual(seller.p.trades, []);
});
