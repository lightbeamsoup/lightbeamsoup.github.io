import test from "node:test";
import assert from "node:assert/strict";
import { buildGate, gateExit, gateView, gateCost, gateTurns } from "./gates.js";
import { settle } from "./colonies.js";

const build = { type: "buildGate", target: 8, planet: 1032, other: 1024 };
const outbound = { ...build, type: "transit", to: 1024 };
const inbound = { type: "transit", target: 1024, planet: 1024, other: 1032, to: 8 };

function system() {
  const p = { sector: 8, credits: 100000, wormholePairs: 2 };
  const planets = {};
  for (const key of [8, 1032, 1024, 5120, 140]) {
    planets[key] = { name: "Planet " + key, owner: "Nova", citadel: 3, at: 0 };
  }
  return { p, w: { planets } };
}

test("each installation consumes one pair and 50,000 credits, with independent slots in the same sector", () => {
  const { p, w } = system();
  assert.equal(gateCost, 50000);
  assert.equal(gateTurns, 3);
  assert.equal(buildGate(p, w, "Nova", build), 1024);
  assert.deepEqual(p, { sector: 8, credits: 50000, wormholePairs: 1 });
  assert.equal(w.planets[1032].gate, 1024);
  assert.equal(w.planets[1024].gate, 1032);
  assert.equal(w.planets[8].gate, undefined);
  assert.deepEqual(gateView(w, "Nova"), [
    { a: 1024, b: 1032, aName: "Planet 1024", bName: "Planet 1032", fromA: true, fromB: true },
  ]);
  for (const args of [build, { ...build, planet: 8 }, { ...build, other: 140 }]) {
    const before = structuredClone([p, w]);
    assert.throws(() => buildGate(p, w, "Nova", args), /one wormhole/);
    assert.deepEqual([p, w], before);
  }
  buildGate(p, w, "Nova", { ...build, planet: 8, other: 140 });
  assert.deepEqual(p, { sector: 8, credits: 0, wormholePairs: 0 });
  assert.equal(gateView(w, "Nova").length, 2);
  assert.equal(gateExit(p, w, "Nova", outbound), 1024);
  assert.equal(gateExit(p, w, "Nova", { ...outbound, planet: 8, other: 140, to: 140 }), 140);
  assert.throws(() => gateExit(p, w, "Nova", { ...outbound, planet: 8 }));
});

test("unqualified builds and malformed orders never consume credits or a captured pair", () => {
  for (const adjust of [
    (p) => delete p.wormholePairs,
    (p) => (p.wormholePairs = 0),
    (p) => (p.credits = 49999),
    (p, w) => (w.planets[1032].citadel = 2),
    (p, w) => (w.planets[1024].citadel = 2),
    (p, w) => (w.planets[1032].owner = "Vega"),
    (p, w) => (w.planets[1024].owner = "Vega"),
  ]) {
    const { p, w } = system();
    w.social = { corps: [{ id: 1, members: ["Nova", "Vega"], allies: [] }] };
    adjust(p, w);
    const before = structuredClone([p, w]);
    assert.throws(() => buildGate(p, w, "Nova", build));
    assert.deepEqual([p, w], before);
  }
  const { p, w } = system();
  const before = structuredClone([p, w]);
  for (const args of [
    { target: 9 },
    { target: undefined },
    { planet: undefined },
    { planet: "1032" },
    { planet: 140 },
    { other: 8 },
    { other: 1032 },
    { other: "1024" },
    { other: [1024] },
    { other: "__proto__" },
    { other: 5121 },
    { other: 60 },
  ]) {
    assert.throws(() => buildGate(p, w, "Nova", { ...build, ...args }));
    assert.throws(() => gateExit(p, w, "Nova", { ...outbound, ...args }));
  }
  assert.deepEqual([p, w], before);
});

test("transit rechecks the current corporation, direct alliances and both exact planet keys", () => {
  const { p, w } = system();
  const corps = [
    { id: 1, members: ["Nova", "Luna"], allies: [2] },
    { id: 2, members: ["Sol"], allies: [1, 3] },
    { id: 3, members: ["Vega"], allies: [2] },
  ];
  w.social = { corps };
  buildGate(p, w, "Nova", build);
  const before = structuredClone([p, w]);
  for (const pilot of ["Nova", "Luna", "Sol"]) {
    assert.equal(gateView(w, pilot).length, 1);
    assert.equal(gateExit(p, w, pilot, outbound), 1024);
    assert.equal(gateExit({ sector: 1024 }, w, pilot, inbound), 8);
  }
  for (const pilot of ["Vega", "Outsider"]) {
    assert.deepEqual(gateView(w, pilot), []);
    assert.throws(() => gateExit(p, w, pilot, { ...outbound, fromB: true, owner: pilot }));
  }
  assert.throws(() => gateExit(p, w, "Nova", { ...outbound, to: 140 }));
  assert.throws(() => gateExit(p, w, "Nova", { ...outbound, other: 5120 }));
  assert.throws(() => gateExit(p, w, "Nova", inbound));
  assert.deepEqual([p, w], before);
  corps[0].allies = [];
  corps[1].allies = [3];
  assert.deepEqual(gateView(w, "Sol"), []);
  assert.throws(() => gateExit(p, w, "Sol", outbound));
  delete w.planets[1024].gate;
  assert.deepEqual(gateView(w, "Nova"), []);
  assert.throws(() => gateExit(p, w, "Nova", outbound));
});

test("links survive settlement and transfer departure rights to the captor of each planet", () => {
  const { p, w } = system();
  buildGate(p, w, "Nova", build);
  w.planets[1032] = settle(w.planets[1032], 1000);
  w.planets[1032].owner = "Vega";
  const returnTrip = { sector: 1024 };
  assert.equal(gateExit(p, w, "Vega", outbound), 1024);
  assert.throws(() => gateExit(p, w, "Nova", outbound));
  assert.equal(gateExit(returnTrip, w, "Nova", inbound), 8);
  assert.throws(() => gateExit(returnTrip, w, "Vega", inbound));
  for (const pilot of ["Nova", "Vega"]) {
    const [link] = gateView(w, pilot);
    assert.equal(link.fromA, pilot === "Nova");
    assert.equal(link.fromB, pilot === "Vega");
  }
  w.planets[1024].owner = "Vega";
  assert.deepEqual(gateView(w, "Nova"), []);
  assert.equal(gateExit(returnTrip, w, "Vega", inbound), 8);
});
