import test from "node:test";
import assert from "node:assert/strict";
import { bossAt, bossReports, cachePortReports, leadApproach, winRaider } from "./bosses.js";
import { apply, hasPort, newPlayer, newWorld, sectors, view } from "./game.js";
import { hasRaider, region } from "./regions.js";

const now = Date.UTC(2027, 0, 3);
const hour = 3_600_000;
const active = (w, at) => {
  const list = new Map();
  for (const { id } of sectors.slice(1)) {
    const ship = bossAt(w, id, at);
    if (ship) list.set(ship.name, { ...ship, sector: id });
  }
  return list;
};

test("five distinct bosses travel along ordinary hot raider lanes on the same schedule for every pilot", () => {
  for (const dockSeed of [0, 0x7fffffff, 93265]) {
    const world = { ...newWorld(), dockSeed };
    let last;
    for (let i = 0; i < 16; i++) {
      const at = now + 4 * hour * i;
      const roster = active(world, at);
      assert.equal(roster.size, 5);
      assert.equal(new Set([...roster.values()].map(({ boss }) => boss)).size, 5);
      assert.deepEqual(roster, active(structuredClone(world), at + 10));
      for (const { name, sector, strike, bounty } of roster.values()) {
        assert.equal(region(sector).danger, "hot");
        assert.ok(hasRaider(sector) && !hasPort(sector));
        assert.ok(strike >= 48 * 3 && bounty >= 2400);
        if (last) assert.ok(sectors[last.get(name).sector].links.includes(sector));
      }
      last = roster;
    }
  }
});

test("port leads are one hour old and persist on departure without revealing fresh positions", () => {
  const w = newWorld(),
    p = newPlayer();
  assert.deepEqual(bossReports(p, w, now, false), []);
  const leads = bossReports(p, w, now, true);
  assert.equal(p.bossIntel, undefined);
  assert.equal(leads.length, 5);
  const old = active(w, now - hour),
    current = active(w, now);
  for (const { source, at, sector, stale, name } of leads) {
    assert.equal(source, "port");
    assert.equal(at, now - hour);
    assert.equal(sector, old.get(name).sector);
    assert.equal(stale, sector !== current.get(name).sector);
  }
  assert.ok(leads.some((r) => r.stale));
  cachePortReports(p, w, now);
  const later = bossReports(p, w, now + 4 * hour, false);
  assert.deepEqual(
    later,
    leads.map((r) => ({ ...r, stale: true })),
  );
  assert.deepEqual(p.mapped, newPlayer().mapped);
});

test("defeats are global, only pay once and leave historically accurate delayed reports on a quick second kill", () => {
  const w = newWorld(),
    p = newPlayer();
  const roster = active(w, now);
  for (const { boss, sector } of roster.values()) {
    winRaider(p, w, sector, now, boss);
    assert.throws(() => winRaider(p, w, sector, now, boss));
  }
  assert.equal(p.wormholePairs, 5);
  assert.equal(active(w, now).size, 0);
  assert.deepEqual(bossReports(p, w, now, true), []);
  assert.equal(bossReports(newPlayer(), w, now, true).length, 5);
  assert.deepEqual(bossReports(newPlayer(), w, now + hour, true), []);
  const respawn = now + 6 * hour;
  assert.equal(active(w, respawn - 1).size, 0);
  const returned = active(w, respawn);
  assert.equal(returned.size, 5);
  const other = newPlayer();
  for (const [name, { boss, sector }] of returned) {
    assert.throws(() => winRaider(other, w, sector, respawn, roster.get(name).boss));
    winRaider(other, w, sector, respawn, boss);
  }
  assert.equal(other.wormholePairs, 5);
  assert.deepEqual(bossReports(newPlayer(), w, respawn + 1, true), []);
});

test("a hunt points to visible frontier neighbors and does not inspect unexplored lanes", () => {
  const p = newPlayer();
  const chart = p.mapped;
  const target = 146;
  const masked = sectors.map((s) => {
    if (!s || chart.includes(s.id)) return s;
    return {
      x: s.x,
      y: s.y,
      get links() {
        throw Error("Unmapped lane read");
      },
    };
  });
  const frontier = chart.flatMap((id) => sectors[id].links).filter((next) => !chart.includes(next));
  const distance = (id) => Math.hypot(masked[id].x - masked[target].x, masked[id].y - masked[target].y);
  const approach = leadApproach(masked, 1, chart, target);
  assert.ok(frontier.includes(approach));
  assert.equal(distance(approach), Math.min(...frontier.map(distance)));
  assert.equal(leadApproach(sectors, 1, chart, 5), null);
  assert.equal(leadApproach(sectors, 1, chart, 8), 8);
  assert.equal(leadApproach(sectors, 1, chart, 9999), null);
});

test("a port broadcast stays with the ship and a regular victory replaces it with a newer private snapshot", () => {
  const p = newPlayer(),
    w = newWorld();
  const departure = view(p, w, now).bossReports;
  apply(p, w, { type: "jump", to: 4 }, now);
  apply(p, w, { type: "jump", to: 9 }, now);
  assert.deepEqual(view(p, w, now).bossReports, departure);
  const before = structuredClone([p, w]);
  assert.throws(() => apply(p, w, { type: "fight", boss: "forged" }, now));
  assert.deepEqual([p, w], before);
  apply(p, w, { type: "fight" }, now);
  const fresh = view(p, w, now);
  assert.equal(fresh.player.bossIntel, undefined);
  assert.equal(fresh.player.wormholePairs ?? 0, 0);
  assert.equal(fresh.bossReports.length, 5);
  for (const { name, source, at, sector, stale } of fresh.bossReports) {
    assert.equal(source, "raider");
    assert.equal(at, now);
    assert.equal(stale, false);
    assert.equal(name, bossAt(w, sector, now).name);
    assert.ok(!fresh.chart.includes(sector));
    assert.equal(fresh.intel[sector], undefined);
  }
  apply(p, w, { type: "jump", to: 4 }, now + 15 * 60_000);
  assert.deepEqual(view(p, w, now + 15 * 60_000).bossReports, fresh.bossReports);
  assert.deepEqual(view(newPlayer(), w, now).bossReports, departure);
});

test("only a confirmed win against the current boss awards a pair, bounty and a single patrol kill", () => {
  const w = newWorld();
  const { sector, boss, bounty } = active(w, now).values().next().value;
  const p = { ...newPlayer(), sector, fighters: 60, mapped: [sector] };
  const other = structuredClone(p);
  const foe = view(p, w, now).hostile;
  assert.equal(foe.boss, boss);
  const before = structuredClone([p, w]);
  for (const requested of [undefined, "old", null, [boss]]) {
    assert.throws(() => apply(p, w, { type: "fight", boss: requested }, now));
    assert.deepEqual([p, w], before);
  }
  assert.throws(() => apply(p, w, { type: "fight", boss }, now + 4 * hour));
  assert.deepEqual([p, w], before);
  apply(p, w, { type: "fight", boss }, now);
  const after = view(p, w, now);
  assert.equal(after.career.kills, 1);
  assert.equal(p.credits, 12500 + bounty);
  assert.equal(p.fighters, 60 - foe.escort.lost);
  assert.equal(p.wormholePairs, 1);
  assert.equal(after.hostile, null);
  assert.equal(after.bossReports.length, 4);
  assert.equal(active(w, now).size, 4);
  assert.throws(() => apply(other, w, { type: "fight", boss }, now, "Other"));
  assert.equal(other.wormholePairs ?? 0, 0);
  assert.equal(other.credits, 12500);
});

test("evasion and a lost last stand leave a boss on patrol for other pilots", (t) => {
  const w = newWorld();
  const { sector, boss } = active(w, now).values().next().value;
  const p = { ...newPlayer(), sector, hull: 1, mapped: [sector] };
  const other = structuredClone(p);
  apply(p, w, { type: "evade" }, now);
  assert.equal(view(p, w, now).hostile, null);
  assert.equal(p.wormholePairs ?? 0, 0);
  assert.equal(view(other, w, now, "Other").hostile.boss, boss);
  t.mock.method(crypto, "getRandomValues", (array) => array.fill(0));
  apply(other, w, { type: "fight", boss, lastStand: true, sector, hull: 1, ship: 0 }, now, "Other");
  assert.equal(other.sector, 1);
  assert.equal(other.wormholePairs ?? 0, 0);
  assert.equal(bossAt(w, sector, now).boss, boss);
});
