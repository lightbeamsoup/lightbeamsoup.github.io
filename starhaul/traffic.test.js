import assert from "node:assert/strict";
import test from "node:test";
import { newPlayer, newWorld, sectors } from "./game.js";
import { contact, stopMs, trafficView } from "./traffic.js";
import { trafficPanel } from "./traffic-panel.js";

const now = Date.UTC(2027, 1, 1, 8);
const see = (p, w, at = now) => trafficView(p, w, at, "Echo", sectors);
const deliver = (p, w, id, at = now) =>
  contact(p, w, { type: "contact", id, pay: 100000, qty: -1 }, at, "Echo", sectors);

test("shared traffic follows real links and keeps uncharted ships off each pilot’s chart", () => {
  const w = newWorld();
  const chart = { mapped: sectors.slice(1).map((s) => s.id) };
  const all = see(chart, w),
    after = see(chart, w, now + stopMs);
  const core = see(newPlayer(), w);
  assert.ok(core[1]?.length);
  const haven = see({ mapped: [1] }, w);
  assert.ok(haven[1].every((ship) => ship.destination === null));
  assert.deepEqual(core, Object.fromEntries(Object.entries(all).filter(([id]) => Number(id) <= 7)));
  const fleet = Object.values(all).flat();
  assert.equal(new Set(fleet.map((s) => s.name)).size, 84);
  for (const [id, ships] of Object.entries(all)) {
    for (const ship of ships) {
      assert.ok(sectors[id].links.includes(ship.destination));
      const next = after[ship.destination].find((s) => s.shipId === ship.shipId);
      assert.equal(next.name, ship.name);
      assert.notEqual(next.id, ship.id);
    }
  }
  assert.deepEqual(w, newWorld());
});

test("one fixed sale per shared stop, even if the pilot reconnects", () => {
  const w = newWorld(),
    p = newPlayer();
  const {
    id,
    shipId,
    offer: { good, qty, pay },
  } = see(p, w)[1][0];
  p.cargo[good] = qty;
  const second = structuredClone(p),
    before = p.credits;
  assert.match(
    trafficPanel({ player: p, traffic: see(p, w) }, 1),
    new RegExp('data-do="contact-' + id + '"'),
  );
  deliver(p, w, id);
  assert.equal(p.credits, before + pay);
  assert.equal(p.cargo[good], 0);
  const saved = JSON.parse(JSON.stringify(w));
  assert.deepEqual(saved.contacts, { [shipId]: id });
  assert.throws(() => deliver(second, saved, id), /filled/);
  assert.equal(second.credits, before);
  assert.equal(second.cargo[good], qty);
  assert.equal(see(second, saved)[1][0].claimed, true);
  assert.match(trafficPanel({ player: second, traffic: see(second, saved) }, 1), /Order filled/);
});

test("malformed, unaffordable, remote and stale orders leave the world untouched", () => {
  const w = newWorld(),
    p = newPlayer();
  const { id, offer, departAt, shipId } = see(p, w)[1][0];
  assert.throws(() => deliver(p, w, id), /Bring/);
  p.cargo[offer.good] = offer.qty;
  const before = structuredClone([p, w]);
  for (const invalid of [null, -1, NaN, String(id), {}, [id], 1.5])
    assert.throws(() => deliver(p, w, invalid));
  assert.throws(() => deliver({ ...p, sector: 2 }, w, id));
  assert.throws(() => deliver(p, w, id, departAt));
  const returnTime = now + 12 * stopMs;
  const next = see(p, w, returnTime)[1].find((s) => s.shipId === shipId);
  assert.throws(() => deliver(p, w, id, returnTime));
  assert.deepEqual([p, w], before);
  deliver(p, w, next.id, returnTime);
  assert.equal(w.contacts[shipId], next.id);
});
