import test from "node:test";
import assert from "node:assert/strict";
import { apply, newPlayer, newWorld, ships, view } from "./game.js";
import { buyCargo, saleFigures, sellCargo, tradeLimit } from "./ledger.js";
import { tradeHistory, salePreview } from "./ledger-panel.js";
import { shipLoss } from "./recovery-yard.js";

const now = Date.UTC(2027, 1, 1);
test("legacy cargo is unpriced, even mixed with purchases, until all older units leave the hold", () => {
  const p = newPlayer();
  delete p.trades;
  p.cargo[0] = 1;
  buyCargo(p, now, "Port", 0, [40, 41]);
  assert.deepEqual(p.cargoCosts[0], [null, 40, 41]);
  assert.match(salePreview(p, 0, 2, 150), /Cost unknown/);
  sellCargo(p, now, "Port", 0, 2, 150);
  assert.equal(p.trades[0].profit, null);
  assert.equal(p.trades[0].total, 150);
  sellCargo(p, now, "Port", 0, 1, 50);
  assert.equal(p.trades[0].profit, 9);
  const html = tradeHistory({ player: p });
  assert.match(html, /Profit \+9 cr/);
  assert.match(html, /1 of 2 recent sales/);
  assert.doesNotMatch(html, /NaN|undefined/);
});

test("FIFO survives a full history, multiple lots and partial sales, then resets on ship loss", () => {
  const p = newPlayer();
  buyCargo(p, now, "Port", 0, [51, 52]);
  buyCargo(p, now, "Trading post", 0, [65, 65]);
  for (let i = 0; i < tradeLimit; i++) {
    buyCargo(p, now, "Port", 1, [50]);
    sellCargo(p, now, "Port", 1, 1, 50);
  }
  assert.equal(p.trades.length, tradeLimit);
  assert.match(tradeHistory({ player: p }), /Break-even/);
  const preview = saleFigures(p, 0, 3, 200);
  sellCargo(p, now, "Contract", 0, 3, 200);
  assert.deepEqual(preview, { cost: 168, profit: 32 });
  assert.equal(p.trades[0].profit, preview.profit);
  assert.deepEqual(p.cargoCosts[0], [65]);
  shipLoss(p, ships);
  assert.equal(p.trades[0].profit, 32);
  buyCargo(p, now, "Port", 0, [10]);
  assert.deepEqual(p.cargoCosts[0], [10]);
});

test("free ore, colony construction, and a contract use the same costs as their previews", () => {
  const p = newPlayer(),
    w = newWorld();
  const act = (type, details) => apply(p, w, { type, ...details }, now);
  const buy = (good, qty) => act("buy", { good, qty, price: view(p, w, now).markets[p.sector][good].buy });
  buy(0, 4);
  p.sector = 6;
  act("mine");
  assert.deepEqual(p.cargoCosts[0].slice(4), [0, 0, 0, 0]);
  p.sector = 8;
  act("found", { name: "Nova" });
  act("develop", { part: "factories", target: 8 });
  assert.deepEqual(p.cargoCosts[0], [0, 0, 0, 0]);
  p.sector = 3;
  buy(3, 3);
  p.sector = 1;
  const { good, qty, pay } = view(p, w, now).job;
  const preview = saleFigures(p, good, qty, pay);
  assert.equal(preview.cost, p.trades[0].cost);
  act("job");
  assert.equal(p.trades[0].profit, preview.profit);
  assert.match(p.log[0], /Profit/);
});
