import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  daily,
  dayOf,
  probePath,
  hasPort,
  newPlayer,
  newWorld,
  scannerPrice,
  sectors,
  turnsLeft,
  view,
} from "./game.js";
import { checkService, port, deepDock, serviceAt, setChartDock } from "./ports.js?v=10";

const now = Date.UTC(2030, 1, 1);
const flight = (sector, fields = {}) => {
  const p = Object.assign(newPlayer(), { sector }, fields);
  const w = newWorld();
  const act = (type, data = {}) => apply(p, w, { type, ...data }, now);
  return { p, w, act };
};

test("specialists divide services, with repair and trade at every port", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(port), [
    "hub",
    "trade",
    "trade",
    "base",
    "trade",
    null,
    "trade",
  ]);
  for (const { id } of sectors.slice(1)) {
    const kind = port(id);
    assert.equal(!!kind, hasPort(id));
    for (const [type, allowed] of [
      ["repair", !!kind],
      ["ship", kind === "hub"],
      ["upgrade", kind === "hub"],
      ["torpedo", kind === "hub" || kind === "base"],
      ["stock", kind === "hub" || kind === "base"],
    ]) {
      if (allowed) checkService(id, type);
      else assert.throws(() => checkService(id, type));
    }
  }
  for (const id of [1, 2, 3, 4]) {
    const { p, w, act } = flight(id, { hull: 39 });
    act("repair");
    assert.equal(p.hull, 100);
    const market = view(p, w, now).markets[id];
    const good = market.findIndex((item) => item.buy !== null);
    const item = market[good];
    act("buy", { qty: 1, good, price: item.buy, stock: item.stock });
    assert.equal(p.cargo[good], 1);
  }
});

test("no ship transfers or scanner fittings outside a yard, no military orders outside a base", () => {
  for (const id of [2, 3, 4, 6, 14]) {
    const { p, w, act } = flight(id, { hull: 78, hangar: [0, 1] });
    const before = structuredClone([p, w]);
    assert.throws(() => act("ship", { index: 1 }), /shipyard/);
    assert.throws(() => act("upgrade", { part: "scanner" }), /shipyard/);
    assert.throws(() => act("upgrade", { part: "drive" }), /shipyard/);
    if (id !== 4) {
      assert.throws(() => act("torpedo"), /base/);
      assert.throws(() => act("stock", { unit: "probes", qty: 1 }), /base/);
    }
    if (!hasPort(id)) {
      assert.throws(() => act("repair"), /port/);
    }
    assert.deepEqual([p, w], before);
  }
  const { p, act } = flight(1, { credits: scannerPrice });
  act("upgrade", { part: "scanner" });
  assert.equal(p.scanner, true);
  assert.equal(p.credits, 0);
  assert.throws(() => act("upgrade", { part: "scanner" }));
});

test("military stock charges only the listed price and enforces each cargo limit", () => {
  for (const [unit, price, cap] of [
    ["fighters", 40, 60],
    ["mines", 40, 12],
    ["bombs", 6000, 3],
    ["probes", 250, 8],
  ]) {
    const { p, w, act } = flight(4, { credits: 30_000 });
    const qty = cap - p[unit];
    const before = structuredClone([p, w]);
    for (const q of [qty + 1, -1, 0, 2.5, "1", Number.MAX_SAFE_INTEGER])
      assert.throws(() => act("stock", { unit, qty: q }));
    for (const bad of ["credits", "__proto__", "constructor", [unit]])
      assert.throws(() => act("stock", { unit: bad, qty: 1 }));
    assert.deepEqual([p, w], before);
    act("stock", { unit, qty, price: 0 });
    assert.equal(p.credits, 30000 - qty * price);
    assert.equal(p[unit], cap);
    assert.throws(() => act("stock", { unit, qty: 1 }));
  }
  const { p, act } = flight(4, { credits: 5999 });
  assert.throws(() => act("stock", { unit: "bombs", qty: 1, price: 1 }));
  assert.equal(p.bombs, 0);
  assert.equal(p.credits, 5999);
});

test("a fresh galaxy has open dead ends and a sparse supply network", () => {
  const counts = {};
  for (const s of sectors.slice(1)) {
    const kind = port(s.id) ?? s.kind;
    counts[kind] = (counts[kind] ?? 0) + 1;
    if (s.links.length === 1) assert.equal(kind, "empty");
  }
  assert.deepEqual(counts, { hub: 2, base: 12, trade: 242, belt: 128, empty: 640 });
});

test("only the actual second dock unlocks services regardless of remote charts or client state", () => {
  const w1 = { ...newWorld(), dockSeed: 1 },
    w2 = { ...newWorld(), dockSeed: 2 };
  const first = deepDock(w1),
    second = deepDock(w2);
  assert.notEqual(first, second);
  assert.equal(view(newPlayer(), w1, now).deepDock, null);
  const p = { ...newPlayer(), sector: first, mapped: [1, first] };
  assert.equal(view(p, w1, now).deepDock, first);
  assert.equal(view(p, w2, now).deepDock, null);
  const action = { type: "upgrade", part: "drive", deepDock: first };
  try {
    setChartDock(first);
    assert.equal(port(first), "hub");
    assert.equal(port(second), "trade");
    assert.throws(() => apply(p, w2, action, now), /shipyard/);
    setChartDock(null);
    assert.equal(port(first), "trade");
    apply(p, w1, action, now);
    assert.equal(p.drive, 1);
  } finally {
    setChartDock(deepDock({}));
  }
  for (let dockSeed = 0; dockSeed < 128; dockSeed++) {
    const dock = deepDock({ dockSeed });
    assert.ok(dock >= 600);
    assert.equal(serviceAt(dock, null), "trade");
    assert.equal(view({ ...p, sector: dock }, w1, now).hostile, null);
  }
});

test("broke pilots can travel at midnight with no tank, including when charting open space", () => {
  for (const id of [1, 6, 9, 14]) {
    const { p, w, act } = flight(id, { credits: 0, day: dayOf(now), spent: daily });
    assert.equal("fuel" in p, false);
    for (const type of ["refuel", "rescue"]) assert.throws(() => act(type));
    const to = sectors[id].links[0];
    assert.throws(() => act("jump", { to }), /turns/);
    const tomorrow = now + 86400000;
    apply(p, w, { type: "jump", to }, tomorrow);
    assert.equal(p.sector, to);
    assert.equal(turnsLeft(p, tomorrow), daily - 2);
  }
});

test("each probe drive upgrade extends the launch limit by one ordinary jump", () => {
  const { p, act } = flight(1, { credits: 28000, probes: 3 });
  for (let i = 1; i <= 3; i++) {
    const target = sectors.find((s) => s && probePath({ ...p, drive: i }, s.id).length === 5 + i).id;
    assert.throws(() => act("probe", { to: target }), /jumps/);
    act("upgrade", { part: "drive" });
    act("probe", { to: target });
    assert.ok(p.scouted.includes(target));
    assert.equal(p.spent, i);
    assert.equal(p.probes, 3 - i);
  }
});

test("hull plating on an older ship reduces raider damage and caps at three levels", () => {
  const { p, w, act } = flight(1, { credits: 28000, escort: false });
  delete p.plating;
  const damage = () => view({ ...p, sector: 9 }, w, now).hostile.damage;
  const original = damage();
  for (let level = 1; level <= 3; level++) {
    act("upgrade", { part: "plating" });
    assert.equal(damage(), original - 2 * level);
  }
  assert.throws(() => act("upgrade", { part: "plating" }), /maximum/);
  assert.equal(p.credits, 0);
  act("jump", { to: 4 });
  act("jump", { to: 9 });
  act("fight");
  assert.equal(p.hull, 100 - original + 6);
});

test("older pilots get live coverage from existing installations without scouting", () => {
  const { p, w, act } = flight(4);
  act("jump", { to: 8 });
  act("found", { name: "Antares" });
  act("outpost", { op: "build", target: 8 });
  act("jump", { to: 4 });
  delete p.relays;
  delete p.intel;
  delete p.scouted;
  const state = view(p, w, now);
  assert.deepEqual(state.unreportedSites, []);
  assert.deepEqual(state.player.colonies, [8]);
  assert.deepEqual(state.coverage.active, [8]);
  assert.equal(state.intel[8].method, "relay");
  assert.deepEqual(state.intel[8].sources, { colony: true, post: true });
  assert.equal(state.planets[8].name, "Antares");
  assert.equal(state.outposts[8].cash, 0);
  assert.ok(state.markets[8]);
  assert.equal(p.intel, undefined);
  assert.equal(state.intel[9], undefined);
});
