import test from "node:test";
import assert from "node:assert/strict";
import { hasPort, sectors, total } from "./game.js?v=7";
import { trafficView } from "./traffic.js";
import { configureRegions, region, hasRaider, wormhole } from "./regions.js";

const ids = sectors.slice(1).map((s) => s.id);
configureRegions(sectors);

test("regional overlays preserve sector positions, ordinary links, dead ends and civilian routes", () => {
  const snapshot = structuredClone(sectors);
  const contacts = (map) => trafficView({ mapped: ids }, {}, Date.UTC(2031, 0, 1), "Sky", map);
  configureRegions(sectors);
  assert.deepEqual(sectors, snapshot);
  assert.equal(
    ids.reduce((n, id) => n + sectors[id].links.length, 0),
    3600,
  );
  assert.deepEqual(
    ids.filter((id) => sectors[id].links.length === 1),
    [261, 821, 948, 1002, 1007, 1015],
  );
  assert.deepEqual(contacts(sectors), contacts(snapshot));
  for (const [id, list] of Object.entries(contacts(sectors))) {
    for (const npc of list) assert.ok(sectors[id].links.includes(npc.destination));
  }
});

test("core and inner frontier retain the original spawn pattern", () => {
  for (let id = 1; id <= 37; id++) {
    assert.equal(region(id).danger, id <= 7 ? "safe" : "frontier");
    assert.equal(hasRaider(id), id > 7 && id % 4 === 1);
  }
  for (const id of [0, -1, total + 1, "8", 8.5, null]) {
    assert.equal(region(id), null);
    assert.equal(wormhole(id), null);
    assert.equal(hasRaider(id), false);
  }
});

test("each region is connected by ordinary links, with distinct raider densities", () => {
  const regions = Map.groupBy(ids, (id) => region(id).name);
  assert.equal(regions.size, 10);
  for (const [name, members] of regions) {
    const connected = new Set([members[0]]);
    for (const id of connected)
      for (const n of sectors[id].links) if (region(n).name === name) connected.add(n);
    assert.equal(connected.size, members.length, name);
    const danger = region(members[0]).danger;
    if (danger === "safe" || danger === "frontier") continue;
    const density = members.filter(hasRaider).length / members.length;
    assert.ok(members.length >= 110 && members.length <= 140);
    assert.ok(members.filter(wormhole).length >= 2);
    if (danger === "calm") assert.ok(density >= 0.1 && density <= 0.15, name);
    else {
      assert.equal(danger, "hot");
      assert.ok(density >= 0.4 && density <= 0.5, name);
    }
  }
  const sites = ids.filter(hasRaider);
  assert.ok(sites.length >= total * 0.24 && sites.length <= total * 0.26);
  configureRegions(structuredClone(sectors));
  assert.deepEqual(ids.filter(hasRaider), sites);
});

test("all wormholes pair distinct safe ports without adding a normal jump", () => {
  assert.equal(wormhole(8), 588);
  const endpoints = ids.filter(wormhole);
  assert.equal(endpoints.length, 32);
  for (const id of endpoints) {
    const other = wormhole(id);
    assert.equal(wormhole(other), id);
    assert.notEqual(region(id).name, region(other).name);
    assert.ok(id > 7 && hasPort(id) && !hasRaider(id));
    const links = sectors[id].links;
    assert.ok(links.length >= 4 && !links.includes(other));
    assert.ok(links.filter((n) => !hasRaider(n)).length >= 2);
  }
});
