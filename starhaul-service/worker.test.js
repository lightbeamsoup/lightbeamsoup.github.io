import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { sectors, ships } from "../starhaul/game.js";
import { bombForecast } from "../starhaul/defenses.js";
import worker from "./worker.js";

const migration = readFileSync(new URL("./migrations/0001.sql", import.meta.url), "utf8");
const site = "https://www.joshcodes.ai";
const account = { name: "Nova_1", password: "quiet stars" };

// Run the real schema and SQL in memory. Hold two transactions after reading
// their snapshots when a test needs a deterministic concurrent action race.
function service(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(migration);
  db.exec(readFileSync(new URL("./migrations/0002.sql", import.meta.url), "utf8"));
  let blocked;
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      let args = [];
      return {
        bind(...values) {
          args = values;
          return this;
        },
        first: () => stmt.get(...args),
        run: () => (stmt.columns().length ? { results: stmt.all(...args) } : { meta: stmt.run(...args) }),
      };
    },
    async batch(statements) {
      if (blocked) await blocked();
      db.exec("BEGIN");
      try {
        const result = statements.map((s) => s.run());
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  function race() {
    let release;
    const barrier = new Promise((resolve) => {
      release = resolve;
    });
    let waiting = false;
    blocked = () => {
      if (waiting) {
        blocked = null;
        release();
      }
      waiting = true;
      return barrier;
    };
  }
  const allow = () => ({ success: true });
  const env = { DB, AUTH_LIMIT: { limit: allow }, WRITE_LIMIT: { limit: allow } };
  const send = async (path, body, token, origin = site) => {
    const method = path === "/state" || path === "/health" ? "GET" : "POST";
    const headers = { "Content-Type": "application/json" };
    if (origin) headers.Origin = origin;
    if (token) headers.Authorization = "Bearer " + token;
    const request = new Request("https://game.test" + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const response = await worker.fetch(request, env);
    return { status: response.status, headers: response.headers, body: await response.json() };
  };
  const ok = async (...args) => {
    const { status, body } = await send(...args);
    assert.equal(status, 200, body.error);
    return body;
  };
  return { db, env, send, ok, race };
}

test("restrict origins, reject malformed input and enforce rate limits", async (t) => {
  const { send, env, ok } = service(t);
  assert.deepEqual(await ok("/health", undefined, undefined, null), { ok: true });
  const blocked = await send("/register", account, null, "https://www.joshcodes.ai.attacker.test");
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get("Access-Control-Allow-Origin"), null);
  assert.equal((await send("/register", account, null, null)).status, 403);
  assert.equal((await send("/health", undefined, null, "http://localhost:3000")).status, 403);
  env.LOCAL = "true";
  assert.equal((await send("/health", undefined, null, "http://localhost:3000")).status, 200);
  const preflight = await worker.fetch(
    new Request("https://game.test/action", {
      method: "OPTIONS",
      headers: { Origin: site },
    }),
    env,
  );
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), site);
  assert.match(preflight.headers.get("Access-Control-Allow-Headers"), /Authorization/);
  assert.equal((await send("/state")).status, 401);
  assert.equal((await send("/register", { ...account, name: "<img/>" })).status, 400);
  assert.equal((await send("/register", { ...account, password: "short" })).status, 400);
  assert.equal((await send("/login", { ...account, password: "a".repeat(5000) })).status, 413);
  const { token } = await ok("/register", account);
  env.AUTH_LIMIT.limit = env.WRITE_LIMIT.limit = () => ({ success: false });
  assert.equal((await send("/login", account)).status, 429);
  assert.equal((await send("/action", {}, token)).status, 429);
});

test("case-insensitive unique callsigns, password checks, separate sessions and expiry", async (t) => {
  const { db, ok, send } = service(t);
  const a = await ok("/register", account);
  assert.equal(a.name, account.name);
  const alias = { ...account, name: "nova_1" };
  assert.equal((await send("/register", alias)).status, 409);
  assert.equal((await send("/login", { ...account, password: "wrong pass" })).status, 401);
  assert.equal((await send("/login", { ...account, name: "missing" })).status, 401);
  const b = await ok("/login", alias);
  assert.equal(b.name, a.name);
  assert.notEqual(a.token, b.token);
  assert.equal(b.online.length, 1);
  assert.notEqual(db.prepare("SELECT verifier FROM players").get().verifier, account.password);
  for (const { digest } of db.prepare("SELECT digest FROM sessions").all())
    assert.ok(digest !== a.token && digest !== b.token);
  await ok("/logout", undefined, a.token);
  assert.equal((await send("/state", undefined, a.token)).status, 401);
  const state = await ok("/state", undefined, b.token);
  assert.ok(!("token" in state || "verifier" in state || "salt" in state));
  db.exec("UPDATE sessions SET expires=0");
  assert.equal((await send("/state", undefined, b.token)).status, 401);
});

const buy = (state) => ({
  version: state.version,
  action: { type: "buy", good: 0, qty: 1, price: state.markets[1][0].buy },
});
const jump = { version: 0, action: { type: "jump", to: 2 } };

test("changes to stock are shared, saves persist separately, and presence expires", async (t) => {
  const { db, ok, send } = service(t);
  const a = await ok("/register", account);
  const b = await ok("/register", { ...account, name: "Comet" });
  const order = buy(a);
  const filled = await ok("/action", order, a.token);
  assert.equal(filled.player.credits, a.player.credits - order.action.price);
  assert.equal(filled.version, 1);
  assert.equal((await send("/action", order, a.token)).status, 409);
  const other = await ok("/state", undefined, b.token);
  assert.equal(other.markets[1][0].stock, a.markets[1][0].stock - 1);
  assert.equal(other.player.cargo[0], b.player.cargo[0]);
  assert.equal(other.player.credits, b.player.credits);
  assert.equal(other.version, 0);
  assert.equal(other.ranks[0].name, b.name);
  const moved = await ok("/action", jump, b.token);
  assert.equal(moved.player.sector, 2);
  const aAgain = await ok("/login", account);
  assert.equal(aAgain.player.sector, 1);
  assert.equal(aAgain.player.cargo[0], a.player.cargo[0] + 1);
  assert.deepEqual(
    aAgain.online.find((p) => p.name === b.name),
    { name: b.name, sector: 2 },
  );
  db.exec("UPDATE sessions SET seen=0");
  const online = await ok("/state", undefined, a.token);
  assert.deepEqual(online.online, [{ name: a.name, sector: 1 }]);
  assert.equal(online.version, 1);
  const invalid = await send("/action", { version: 1, action: { type: "jump", to: -1 } }, a.token);
  assert.equal(invalid.status, 400);
  assert.equal((await ok("/state", undefined, a.token)).version, 1);
});

for (const same of [true, false]) {
  test(
    "atomic competing trades by " + (same ? "one pilot in two sessions" : "different pilots"),
    async (t) => {
      const { race, send, ok } = service(t);
      const a = await ok("/register", account);
      const b = same ? await ok("/login", account) : await ok("/register", { ...account, name: "Echo" });
      race();
      const results = await Promise.all([a, b].map((p) => send("/action", buy(p), p.token)));
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
      const states = await Promise.all([a, b].map((p) => ok("/state", undefined, p.token)));
      for (const state of states) {
        assert.equal(state.markets[1][0].stock, a.markets[1][0].stock - 1);
        assert.equal(state.player.cargo[0], a.player.cargo[0] + state.version);
      }
      assert.equal(states[0].version + states[1].version, same ? 2 : 1);
    },
  );
}

test("exploration belongs to each pilot, with one shared first discovery reward", async (t) => {
  const { ok } = service(t);
  const a = await ok("/register", account);
  const b = await ok("/register", { ...account, name: "Vega" });
  const target = sectors[2].links.find((id) => !a.player.mapped.includes(id));
  assert.ok(target);
  const explore = async (pilot) => {
    const start = await ok("/action", jump, pilot.token);
    const finish = await ok(
      "/action",
      {
        version: start.version,
        action: { type: "jump", to: target, pilot: "Impostor" },
      },
      pilot.token,
    );
    assert.equal(finish.claims[target], a.name);
    assert.ok(finish.player.mapped.includes(target));
    return finish.player.credits - start.player.credits;
  };
  const first = await explore(a);
  const other = await ok("/state", undefined, b.token);
  assert.equal(other.claims[target], undefined);
  assert.ok(!other.player.mapped.includes(target));
  assert.ok(first > (await explore(b)));
});

test("hunters must find the wanted ship in the same frontier sector, even if parked offline", async (t) => {
  const { ok, send } = service(t);
  let pirate = await ok("/register", { ...account, name: "Blue-1" });
  let hunter = await ok("/register", { ...account, name: "Green-2" });
  const act = async (who, action) =>
    Object.assign(who, await ok("/action", { version: who.version, action }, who.token));
  const attempt = async (who, action) => send("/action", { version: who.version, action }, who.token);
  const hunt = { type: "hunt", target: pirate.name };
  assert.equal((await attempt(pirate, { type: "raid" })).status, 400);
  for (const pilot of [pirate, hunter]) {
    for (const to of [4, 8]) await act(pilot, { type: "jump", to });
  }
  await act(pirate, { type: "raid" });
  assert.equal(pirate.career.bounty, 600);
  assert.equal((await attempt(pirate, hunt)).status, 400);
  await act(pirate, { type: "jump", to: 4 });
  assert.equal((await attempt(hunter, hunt)).status, 409);
  await act(pirate, { type: "jump", to: 8 });
  await ok("/logout", undefined, pirate.token);
  const board = await ok("/state", undefined, hunter.token);
  assert.equal(board.wanted[0].sector, 8);
  assert.equal(board.online.length, 1);
  const old = hunter.player.credits;
  await act(hunter, hunt);
  assert.equal(hunter.career.standing, 4);
  assert.equal(hunter.player.credits, old + 600);
  assert.equal((await attempt(hunter, hunt)).status, 400);
  const state = await ok("/login", { ...account, name: "Blue-1" });
  assert.equal(state.career.bounty, 0);
  assert.equal(state.career.lastHunter, hunter.name);
});

const raidPlanet = { type: "raidPlanet", target: 8 };
const protection = 6 * 60 * 60 * 1000;

async function frontierColony(t) {
  const { ok, send, race } = service(t);
  let now = Date.UTC(2030, 0, 1);
  t.mock.method(Date, "now", () => now);
  const advance = (ms) => {
    now += ms;
  };
  const state = (pilot) => ok("/state", undefined, pilot.token);
  const attempt = (pilot, action) => send("/action", { version: pilot.version, action }, pilot.token);
  const act = async (pilot, action) =>
    Object.assign(pilot, await ok("/action", { version: pilot.version, action }, pilot.token));
  const arrive = async (name) => {
    const pilot = await ok("/register", { ...account, name });
    for (const to of [4, 8]) await act(pilot, { type: "jump", to });
    return pilot;
  };
  const owner = await arrive(account.name);
  await act(owner, { type: "found", name: "Shore" });
  // Fill the treasury through normal production without changing saved data.
  const fill = async () => {
    advance(72 * 60 * 60 * 1000);
    const { cash, treasury } = (await state(owner)).planets[8];
    assert.equal(cash, treasury);
    assert.ok(cash > 0);
    return cash;
  };
  const cash = await fill();
  return { owner, cash, arrive, advance, fill, act, attempt, state, ok, race };
}

test("only the authenticated founder can deploy and recall defenses within the colony limits", async (t) => {
  const { owner, arrive, act, attempt, state } = await frontierColony(t);
  const visitor = await arrive("Blue-1");
  const credits = owner.player.credits;
  assert.equal((await attempt(owner, raidPlanet)).status, 400);
  for (const [unit, limit] of [
    ["fighters", 4],
    ["mines", 3],
  ]) {
    const deploy = { type: "deploy", unit, qty: 1 };
    await act(owner, deploy);
    assert.equal(owner.planets[8].defense[unit], 1);
    for (const type of ["deploy", "recall"]) {
      const forged = { ...deploy, type, owner: owner.name, pilot: owner.name, target: 8 };
      assert.equal((await attempt(visitor, forged)).status, 400);
    }
    assert.equal((await state(owner)).planets[8].defense[unit], 1);
    for (let i = 1; i < limit; i++) await act(owner, deploy);
    assert.equal((await attempt(owner, deploy)).status, 400);
    assert.equal((await state(owner)).planets[8].defense[unit], limit);
    await act(owner, { ...deploy, type: "recall" });
    assert.equal(owner.planets[8].defense[unit], limit - 1);
  }
  assert.ok(owner.player.credits < credits);
  const unchanged = await state(visitor);
  assert.equal(unchanged.version, visitor.version);
  assert.equal(unchanged.player.credits, visitor.player.credits);
});

test("offline defenses fire automatically, persist through login, and report privately to the founder", async (t) => {
  const { owner, cash, arrive, advance, fill, act, attempt, state, ok } = await frontierColony(t);
  const first = await arrive("Blue-1");
  const initial = first.player.credits;
  await act(first, raidPlanet);
  const openLoot = first.player.credits - initial;
  assert.ok(openLoot > 0 && openLoot <= cash / 2);

  // Compare the same colony at the same cash balance with fresh defenses.
  assert.equal(await fill(), cash);
  for (let i = 0; i < 4; i++) await act(owner, { type: "deploy", unit: "fighters", qty: 1 });
  await act(owner, { type: "deploy", unit: "mines", qty: 1 });
  const ownerCredits = owner.player.credits;
  await ok("/logout", undefined, owner.token);
  const next = await arrive("Red-2");
  assert.ok(!next.online.some((p) => p.name === owner.name));
  const { player, turns } = next;
  const at = Date.now();
  await act(next, raidPlanet);
  const loot = next.player.credits - player.credits;
  assert.ok(loot >= 0 && loot < openLoot);
  assert.equal(next.turns, turns - 4);
  assert.ok(next.player.hull < player.hull);
  assert.ok(next.career.infamy > 0 && next.career.bounty > 0);
  assert.deepEqual(next.reports, []);
  assert.deepEqual((await state(first)).reports, []);

  const returned = await ok("/login", account);
  const planet = returned.planets[8];
  assert.equal(planet.owner, owner.name);
  assert.equal(returned.player.credits, ownerCredits);
  assert.equal(planet.cash, cash - loot);
  assert.equal(planet.defense.fighters, 4);
  assert.equal(planet.defense.mines, 0);
  assert.equal(planet.defense.protectedUntil, at + protection);
  assert.deepEqual(
    returned.reports.map(({ sector, attacker, loot }) => ({ sector, attacker, loot })),
    [
      { sector: 8, attacker: next.name, loot },
      { sector: 8, attacker: first.name, loot: openLoot },
    ],
  );
  assert.equal(returned.reports[0].at, at);
  assert.ok(returned.reports[1].at < at);

  const third = await arrive("Gold-3");
  advance(protection - 1);
  assert.equal((await attempt(third, raidPlanet)).status, 400);
  assert.equal((await state(third)).version, third.version);
  assert.equal((await state(returned)).reports.length, 2);
  advance(1);
  await act(third, raidPlanet);
  assert.equal((await state(returned)).reports[0].attacker, third.name);
});

test("two simultaneous attackers can claim only a single payout", async (t) => {
  const { owner, cash, arrive, race, attempt, state } = await frontierColony(t);
  const attackers = [await arrive("Blue-1"), await arrive("Red-2")];
  race();
  const results = await Promise.all(attackers.map((pilot) => attempt(pilot, raidPlanet)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const colony = await state(owner);
  assert.equal(colony.reports.length, 1);
  const { attacker, loot } = colony.reports[0];
  assert.ok(loot > 0 && loot <= cash / 2);
  assert.equal(colony.planets[8].cash, cash - loot);
  for (const [i, pilot] of attackers.entries()) {
    const current = await state(pilot);
    const won = results[i].status === 200;
    assert.equal(attacker === pilot.name, won);
    assert.equal(current.version, pilot.version + (won ? 1 : 0));
    assert.equal(current.player.credits, pilot.player.credits + (won ? loot : 0));
    assert.equal(current.turns, pilot.turns - (won ? 4 : 0));
    assert.equal(current.career.bounty > 0, won);
    if (!won) assert.equal(current.player.hull, pilot.player.hull);
  }
});

test("concurrent collection and attack cannot spend the same colony funds", async (t) => {
  const { owner, cash, arrive, race, attempt, state } = await frontierColony(t);
  const attacker = await arrive("Blue-1");
  race();
  const [collection, raid] = await Promise.all([
    attempt(owner, { type: "collect" }),
    attempt(attacker, raidPlanet),
  ]);
  assert.deepEqual([collection.status, raid.status].sort(), [200, 409]);
  const after = await state(owner);
  const pirate = await state(attacker);
  const collected = after.player.credits - owner.player.credits;
  const stolen = pirate.player.credits - attacker.player.credits;
  assert.equal(collected + stolen + after.planets[8].cash, cash);
  assert.equal(collected, collection.status === 200 ? cash : 0);
  assert.equal(after.reports.length, raid.status === 200 ? 1 : 0);
  assert.equal(stolen, after.reports[0]?.loot ?? 0);
});

// Both requests reach their conditional write with the same world revision.
async function compete(race, pilots, submit) {
  race();
  const results = await Promise.all(pilots.map(submit));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const winner = results.findIndex((r) => r.status === 200);
  return [pilots[winner], pilots[1 - winner]];
}

test("only one buyer receives the last unit listed at a player trading post", async (t) => {
  const { owner, arrive, act, attempt, state, race } = await frontierColony(t);
  await act(owner, { type: "buy", good: 0, qty: 1, price: owner.markets[8][0].buy });
  const post = { type: "outpost", target: 8 };
  await act(owner, { ...post, op: "build" });
  await act(owner, { ...post, op: "list", revision: owner.outposts[8].revision, good: 0, qty: 1 });
  const buyers = [await arrive("Blue-1"), await arrive("Red-2")];
  const { revision, prices } = buyers[0].outposts[8];
  const order = { ...post, op: "buy", revision, good: 0, qty: 1, price: prices[0] };
  const [winner, loser] = await compete(race, buyers, (p) => attempt(p, order));
  const purchase = await state(winner);
  assert.equal(purchase.player.cargo[0], 1);
  assert.equal(purchase.player.credits, winner.player.credits - order.price);
  assert.equal(purchase.outposts[8].cash, undefined);
  assert.equal((await attempt(loser, order)).status, 400);
  assert.deepEqual((await state(loser)).player, loser.player);
  const settled = (await state(owner)).outposts[8];
  assert.equal(settled.stock[0], 0);
  assert.equal(settled.cash, order.price);
  const balance = owner.player.credits;
  await act(owner, { ...post, op: "collect", revision: settled.revision });
  assert.equal(owner.player.credits, balance + order.price);
  assert.equal(owner.outposts[8].cash, 0);
});

test("simultaneous bombardments commit one strike and protect the colony for 72 hours", async (t) => {
  const { owner, arrive, advance, act, attempt, state, race } = await frontierColony(t);
  await act(owner, { type: "buy", good: 0, qty: 4, price: owner.markets[8][0].buy });
  await act(owner, { type: "develop", part: "factories" });
  await act(owner, { type: "deploy", unit: "mines", qty: 1 });
  const pilots = [await arrive("Blue-1"), await arrive("Red-2")];
  const strike = (p) => ({
    type: "bombard",
    target: 8,
    quote: bombForecast(p.planets[8], ships[p.player.ship]),
  });
  const [winner, loser] = await compete(race, pilots, (p) => attempt(p, strike(p)));
  const { quote } = strike(winner);
  const charged = await state(winner);
  assert.equal(charged.player.credits, winner.player.credits - 6000);
  assert.equal(charged.turns, winner.turns - 8);
  assert.equal(charged.player.hull, winner.player.hull - quote.damage);
  assert.equal(charged.career.bounty, quote.bounty);
  const unchanged = await state(loser);
  assert.deepEqual(unchanged.player, loser.player);
  assert.equal(unchanged.career.bounty, 0);
  const after = await state(owner);
  const planet = after.planets[8];
  assert.equal(after.reports.length, 1);
  assert.equal(after.reports[0].attacker, winner.name);
  assert.equal(planet.population, owner.planets[8].population - quote.displaced);
  assert.equal(planet.disruption, quote.cycles);
  assert.equal(planet.defense.mines, 0);
  const delay = 72 * 60 * 60 * 1000;
  assert.equal(planet.bombShield, Date.now() + delay);
  // A fresh quote and a recovered population must not bypass the longer shield.
  advance(delay - 1);
  const ready = await state(loser);
  assert.equal(ready.planets[8].population, 250);
  const retry = await attempt(loser, strike(ready));
  assert.equal(retry.status, 400);
  assert.match(retry.body.error, /protected/i);
  assert.deepEqual((await state(loser)).player, loser.player);
  advance(1);
  await act(loser, strike(await state(loser)));
  assert.equal((await state(owner)).reports.length, 2);
});

test("a passing ship pays just one pilot when two sellers race to fill its order", async (t) => {
  const { race, send, ok } = service(t);
  t.mock.method(Date, "now", () => Date.UTC(2030, 0, 1));
  const pilots = [];
  for (const name of ["Blue-1", "Red-2"]) {
    const p = await ok("/register", { ...account, name });
    const { good, qty } = p.traffic[1][0].offer;
    const action = { type: "buy", good, qty, price: p.markets[1][good].buy };
    const loaded = await ok("/action", { version: p.version, action }, p.token);
    pilots.push({ ...loaded, token: p.token });
  }
  const { id, offer } = pilots[0].traffic[1][0];
  const sell = (p) => send("/action", { version: p.version, action: { type: "contact", id } }, p.token);
  const [winner, loser] = await compete(race, pilots, sell);
  const paid = await ok("/state", undefined, winner.token);
  assert.equal(paid.player.credits, winner.player.credits + offer.pay);
  assert.equal(paid.player.cargo[offer.good], 0);
  assert.equal((await sell(loser)).status, 400);
  const remaining = await ok("/state", undefined, loser.token);
  assert.deepEqual(remaining.player, loser.player);
  assert.equal(remaining.traffic[1].find((ship) => ship.id === id).claimed, true);
});
