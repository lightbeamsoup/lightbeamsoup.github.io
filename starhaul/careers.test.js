import assert from "node:assert/strict";
import test from "node:test";
import { canFly, career, convoyWait, hunt, patrolWin, raid, wanted } from "./careers.js";

const ship = (sector = 8) => ({ sector, hull: 100, credits: 5000 });
const now = 1_800_000_000_000;

test("career reads are private copies and special callsigns cannot overwrite prototypes", () => {
  const w = {};
  assert.deepEqual(career(w, "Amos"), {
    track: "independent",
    rank: "Independent",
    standing: 0,
    infamy: 0,
    bounty: 0,
    kills: 0,
    raids: 0,
    hunts: 0,
    captures: 0,
    lastHunter: null,
  });
  assert.deepEqual(wanted(w), []);
  assert.deepEqual(w, {});
  raid(ship(), w, now, "__proto__");
  patrolWin(w, "constructor");
  assert.equal(career(w, "__proto__").infamy, 1);
  assert.equal(career(w, "constructor").standing, 2);
  assert.equal(Object.getPrototypeOf(w.careers), Object.prototype);
  assert.equal(w.careers["@__proto__"].bounty, 600);
  career(w, "__proto__").bounty = 0;
  assert.equal(wanted(w)[0].bounty, 600);
  assert.throws(() => patrolWin(w, "<img>"));
});

test("raids cost hull, pay immediately, and share a ten-minute cooldown in just one sector", () => {
  const w = { raids: { 8: now + 1800000 } };
  const p = ship();
  assert.match(raid(p, w, now, "Echo"), /600/);
  assert.deepEqual(p, { sector: 8, hull: 82, credits: 6200 });
  assert.equal(career(w, "Echo").rank, "Raider");
  assert.equal(convoyWait(w, 8, now), 600);
  assert.equal(convoyWait(w, 9, now), 0);
  assert.equal(convoyWait(w, 8, now + 599999), 1);
  assert.throws(() => raid(ship(), w, now + 599999, "Comet"));
  assert.equal(career(w, "Comet").raids, 0);
  raid(ship(9), w, now, "Echo");
  raid(ship(), w, now + 600000, "Comet");
  assert.deepEqual(wanted(w), [
    { name: "Echo", bounty: 1200, rank: "Raider" },
    { name: "Comet", bounty: 600, rank: "Raider" },
  ]);
  assert.deepEqual(w.raids, { 8: now + 1800000 });
});

test("only a valid frontier hunt pays a bounty and the same prize cannot be claimed twice", () => {
  const w = {},
    hunter = ship();
  raid(ship(), w, now, "Echo");
  raid(ship(9), w, now, "Echo");
  const before = structuredClone(w);
  for (const p of [ship(7), { ...ship(), hull: 24 }]) assert.throws(() => hunt(p, w, now, "Tess", "Echo"));
  for (const target of ["Tess", "__proto__", {}, 8, null])
    assert.throws(() => hunt(hunter, w, now, "Tess", target));
  assert.throws(() => hunt(hunter, w, now, "echo", "Echo"));
  assert.throws(() => raid(ship(1), w, now, "Tess"));
  assert.throws(() => raid({ ...ship(10), hull: 18 }, w, now, "Tess"));
  assert.deepEqual(w, before);
  assert.match(hunt(hunter, w, now, "Tess", "Echo"), /1200/);
  assert.throws(() => hunt(hunter, w, now, "Tess", "Echo"));
  assert.deepEqual(hunter, { sector: 8, hull: 76, credits: 6200 });
  assert.equal(career(w, "Tess").hunts, 1);
  assert.equal(career(w, "Tess").standing, 4);
  assert.equal(career(w, "Echo").infamy, 0);
  assert.equal(career(w, "Echo").lastHunter, "Tess");
  assert.equal(career(w, "Echo").captures, 1);
  assert.deepEqual(wanted(w), []);
});

test("opposing paths have distinct ranks and elite ships, with no amnesty for changing sides", () => {
  const w = {};
  for (const index of [0, 1, 2, 3]) assert.ok(canFly(w, "Pilot", index));
  for (const index of [-1, "0", 1.5, 4, 5, 6]) assert.ok(!canFly(w, "Pilot", index));
  for (let i = 1; i <= 50; i++) {
    patrolWin(w, "Pilot");
    assert.equal(career(w, "Pilot").rank, i < 25 ? "Ranger" : i < 50 ? "Captain" : "Marshal");
    assert.equal(canFly(w, "Pilot", 4), i === 50);
    assert.ok(!canFly(w, "Pilot", 5));
  }
  assert.equal(career(w, "Pilot").kills, 50);
  for (let i = 1; i <= 100; i++) {
    raid(ship(7 + i), w, now, "Pilot");
    assert.equal(career(w, "Pilot").standing, 100 - i);
    if (i === 50) assert.equal(career(w, "Pilot").rank, "Corsair");
    assert.ok(!canFly(w, "Pilot", 4));
    assert.equal(canFly(w, "Pilot", 5), i === 100);
  }
  assert.equal(career(w, "Pilot").rank, "Dreadlord");
  assert.equal(career(w, "Pilot").raids, 100);
  patrolWin(w, "Pilot");
  assert.equal(career(w, "Pilot").infamy, 98);
  assert.equal(career(w, "Pilot").bounty, 60000);
  assert.ok(!canFly(w, "Pilot", 5));
});
