import assert from "node:assert/strict";
import test from "node:test";
import { capacity, newPlayer, newWorld, sectors } from "./game.js";
import { outpostAction, outpostView } from "./outposts.js";
import { outpostCommand, outpostPanel } from "./outpost-panel.js";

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
