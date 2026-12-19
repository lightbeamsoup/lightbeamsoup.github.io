import test from "node:test";
import assert from "node:assert/strict";
import { start, status, advance, perform } from "./simulation.js";

test("Two growing seasons, maturation, cellar limits and weekly balance sheet", () => {
  const s = start();
  assert.equal(perform(s, "pick"), false);
  const before = status(s).fruit;
  assert.ok(perform(s, "plant"));
  assert.equal(status(s).fruit, before);
  assert.equal(perform(s, "plant"), false);
  for (let i = 0; i < 104; i++) {
    const { w, rain, heat } = status(s);
    if (w === 1) assert.ok(perform(s, "prune"));
    if (rain || heat) perform(s, "tend");
    if (w === 30) {
      assert.ok(perform(s, "pick"));
      assert.equal(perform(s, "pick"), false);
      assert.equal(s.batch.size, i < 52 ? 2900 : 3000);
    }
    if (s.batch?.left === 0) {
      assert.equal(perform(s, "bottle"), false);
      s.staff[2] = 2;
      assert.ok(perform(s, "bottle"));
    }
    advance(s);
    s.staff[2] = -1;
    assert.equal(s.cash, 25000 + s.sales - s.spent);
    assert.equal(s.stock, 1500 + s.produced - s.sold);
  }
  assert.equal(s.years.length, 2);
  assert.equal(s.produced, 5900);
  const snapshot = structuredClone(s);
  advance(s);
  assert.deepEqual(s, snapshot);
  assert.equal(perform(s, "event"), false);
});
test("Orders, employee requirements, private production and missed fruit", () => {
  const s = start();
  assert.equal(perform(s, "build"), false);
  s.staff[2] = 2;
  assert.ok(perform(s, "build"));
  assert.equal(status(s).capacity, 5400);
  while (s.turn < 5) advance(s);
  assert.ok(perform(s, "trade"));
  assert.equal(perform(s, "trade"), false);
  while (s.turn < 33) advance(s);
  assert.equal(s.cash, 25000 + s.log.reduce((n, l) => n + l.net, 0));
  assert.match(s.log[0].note, /lost/);
  assert.equal(perform(s, "pick"), false);
});
