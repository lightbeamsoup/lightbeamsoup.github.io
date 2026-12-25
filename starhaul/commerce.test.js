import assert from "node:assert/strict";
import test from "node:test";
import { apply, contract, newPlayer, newWorld, sectors, totalPrice, view } from "./game.js";
import { exportsAt } from "./commerce.js";
import { stopMs, trafficView } from "./traffic.js";

const now = Date.UTC(2030, 0, 1);
test("each public market supplies two goods and requests an import, including NPC orders", () => {
  const w = newWorld(),
    p = newPlayer();
  const ids = sectors.slice(1).map((s) => s.id);
  for (const id of ids) {
    p.sector = id;
    const { markets, job } = view(p, w, now);
    const goods = exportsAt(sectors[id]);
    if (sectors[id].kind === "empty") {
      assert.equal(markets[id], undefined);
      assert.deepEqual(goods, []);
      assert.equal(job, null);
      continue;
    }
    if (sectors[id].kind === "belt") {
      assert.ok(!markets[id]);
      assert.ok([1, 2].includes(job.good));
      continue;
    }
    assert.equal(goods.length, 2);
    assert.equal(markets[id][job.good].buy, null);
    assert.deepEqual(
      markets[id].flatMap((item, i) => (item.buy === null ? [] : [i])),
      goods,
    );
  }
  for (let t = 0; t < 64; t++) {
    const traffic = trafficView({ mapped: ids }, w, now + t * stopMs, "Nova", sectors);
    for (const [id, list] of Object.entries(traffic))
      for (const { offer } of list) {
        assert.ok(!exportsAt(sectors[id]).includes(offer.good));
        if (sectors[id].kind === "belt") assert.ok([1, 2].includes(offer.good));
      }
  }
});
test("imports cannot be ordered at any price, even after a pilot sells some to the port", () => {
  const p = newPlayer(),
    w = newWorld();
  const act = (type, data = {}) => apply(p, w, { type, ...data }, now);
  const { good, qty, pay } = contract(1, w, now);
  const initial = p.credits;
  const quote = () => view(p, w, now).markets[p.sector][good];
  const before = quote();
  assert.equal(totalPrice(before, good, 1, true), Infinity);
  for (const price of [undefined, null, 0, before.sell, before.sell + 8])
    assert.throws(() => act("buy", { good, qty, price }), /deliveries/);
  assert.deepEqual(p, newPlayer());
  act("jump", { to: 3 });
  act("buy", { good, qty: qty + 1, price: quote().buy });
  act("jump", { to: 1 });
  act("sell", { good, qty: 1, price: quote().sell });
  assert.equal(quote().stock, before.stock + 1);
  assert.equal(quote().buy, null);
  assert.throws(() => act("buy", { good, qty: 1, price: null }), /deliveries/);
  const old = p.credits;
  act("job");
  assert.equal(p.credits, old + pay);
  assert.ok(p.credits > initial + 350);
  assert.equal(p.cargo[good], 0);
  assert.throws(() => act("job"), /filled/);
});
