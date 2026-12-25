import test from "node:test";
import assert from "node:assert/strict";
import { findTopics } from "./manual.js";
import { topics } from "./manual-topics.js";
import { apply, goods, newPlayer, newWorld, totalPrice, view } from "./game.js?v=7";
import { routeLink, serviceDestination, stockPanel, surveyPanel } from "./services.js?v=8";

test("help covers each task once and finds common questions, ships and planet classes", () => {
  assert.deepEqual(findTopics(""), topics);
  assert.equal(new Set(topics.map((t) => t.id)).size, topics.length);
  for (const [q, id] of [
    ["How do I upgrade my ship?", "upgrades"],
    ["buy fighters", "supply"],
    ["Specter", "upgrades"],
    ["fighter production", "defenses"],
    ["forge", "planets"],
    ["ferry settlers", "planets"],
    ["Where can I find a shipyard?", "ports"],
    ["rescue", "fuel"],
    ["wormholes", "navigation"],
    ["contracts", "trade"],
    ["bounty", "combat"],
    ["cORP", "crew"],
    ["recovery codes", "account"],
    ["first flight", "start"],
  ])
    assert.equal(findTopics(q)[0]?.id, id, q);
  assert.deepEqual(findTopics("unknownxyz"), []);
});

test("service directions use only charted sectors and never move a pilot", () => {
  const p = newPlayer();
  const state = view(p, newWorld(), Date.UTC(2030, 0, 1));
  for (const kind of ["yard", "base", "fuel"]) {
    assert.equal(serviceDestination(state, kind).here, true);
    assert.equal(routeLink(state, kind), "");
  }
  state.player.sector = 6;
  const before = structuredClone(state);
  assert.deepEqual(serviceDestination(state, "yard"), { id: 2, here: false, label: "Cinder #2 · 1 jump" });
  assert.match(routeLink(state, "base"), /data-do="sector-1".*Haven #1 · 2 jumps/);
  assert.deepEqual(state, before);
  const isolated = { ...state, chart: [6] };
  assert.equal(serviceDestination(isolated, "yard"), null);
  assert.equal(routeLink(isolated, "fuel"), "");
});

test("sensor instructions lead to the right shop and supply previews respect port locks", () => {
  const state = view(newPlayer(), newWorld(), Date.UTC(2030, 0, 1));
  assert.match(surveyPanel(state), /data-do="ship-upgrades"/);
  assert.match(surveyPanel(state), /data-do="ship-supplies"/);
  state.player.scanner = true;
  assert.match(surveyPanel(state), /data-do="scan"/);
  state.player.sector = 4;
  assert.match(stockPanel(state), /data-do="stock-fighters-1"/);
  state.player.sector = 2;
  assert.doesNotMatch(stockPanel(state), /data-do="(stock-|torpedo)/);
  assert.match(stockPanel(state), /350 cr each/);
});

test("the first-flight example pays the advertised payout with normal market and delivery rules", () => {
  const p = newPlayer(),
    w = newWorld(),
    now = Date.UTC(2030, 0, 1);
  const act = (type, props) => apply(p, w, { type, ...props }, now);
  const mission = view(p, w, now).job;
  assert.deepEqual([mission.name, goods[mission.good], mission.qty], ["Nia Vale", "Nova crystals", 4]);
  act("jump", { to: 3 });
  const quote = view(p, w, now).markets[3][mission.good];
  assert.ok(totalPrice(quote, mission.good, mission.qty, true) < mission.pay);
  act("buy", { good: mission.good, qty: mission.qty, price: quote.buy, stock: quote.stock });
  act("jump", { to: 1 });
  const credits = p.credits;
  act("job");
  assert.equal(p.credits - credits, 1960);
  const guide = topics
    .find((t) => t.id === "start")
    .sections.flat()
    .join(" ");
  assert.match(guide, /Vesper/);
  assert.match(guide, /1,960 cr/);
});
