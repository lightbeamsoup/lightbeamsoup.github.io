import assert from "node:assert/strict";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { sectors, ships, totalPrice } from "../starhaul/game.js";
import { conquestQuote } from "../starhaul/conquest.js";
import { bombForecast } from "../starhaul/defenses.js";
import worker from "./worker.js";

// Workers provides this operation on SubtleCrypto. Node exposes it separately.
crypto.subtle.timingSafeEqual ??= timingSafeEqual;
const site = "https://www.joshcodes.ai";
const account = { name: "Nova_1", password: "quiet stars" };

// Run the real schema and SQL in memory. Hold two transactions after reading
// their snapshots when a test needs a deterministic concurrent action race.
function service(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const file of ["0001.sql", "0002.sql", "0003.sql"]) {
    db.exec(readFileSync(new URL(`./migrations/${file}`, import.meta.url), "utf8"));
  }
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
    const method = path === "/state" || path === "/history" || path === "/health" ? "GET" : "POST";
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
    { name: b.name },
  );
  db.exec("UPDATE sessions SET seen=0");
  const online = await ok("/state", undefined, a.token);
  assert.deepEqual(online.online, [{ name: a.name, sector: 1 }]);
  assert.equal(online.version, 1);
  const invalid = await send("/action", { version: 1, action: { type: "jump", to: -1 } }, a.token);
  assert.equal(invalid.status, 400);
  assert.equal((await ok("/state", undefined, a.token)).version, 1);
});

test("private trade history preserves partial-sale costs and ignores stale or rejected orders", async (t) => {
  const { ok, send } = service(t);
  const a = await ok("/register", account);
  const b = await ok("/register", { ...account, name: "Comet" });
  const quote = a.markets[1][0];
  const order = buy(a);
  order.action.qty = 4;
  const loaded = await ok("/action", order, a.token);
  const paid = a.player.credits - loaded.player.credits;
  const costs = Array.from(
    { length: 4 },
    (_, i) => totalPrice(quote, 0, i + 1, true) - totalPrice(quote, 0, i, true),
  );
  assert.deepEqual(loaded.player.cargoCosts[0], costs);
  const price = loaded.markets[1][0].sell;
  const sale = { version: loaded.version, action: { type: "sell", good: 0, qty: 2, price } };
  const sold = await ok("/action", sale, a.token);
  const revenue = sold.player.credits - loaded.player.credits;
  const cost = costs[0] + costs[1];
  assert.ok(revenue < cost);
  assert.deepEqual(sold.player.cargoCosts[0], costs.slice(2));
  assert.deepEqual(
    sold.player.trades.map(({ side, sector, good, qty, total }) => [side, sector, good, qty, total]),
    [
      ["sell", 1, 0, 2, revenue],
      ["buy", 1, 0, 4, paid],
    ],
  );
  assert.equal(sold.player.trades[0].cost, cost);
  assert.equal(sold.player.trades[0].profit, revenue - cost);
  assert.equal((await send("/action", sale, a.token)).status, 409);
  const invalid = { version: sold.version, action: { ...sale.action, price: -1 } };
  assert.equal((await send("/action", invalid, a.token)).status, 400);
  const reopened = await ok("/login", account);
  assert.deepEqual(reopened.player.trades, sold.player.trades);
  assert.deepEqual(reopened.player.cargoCosts, sold.player.cargoCosts);
  const other = await ok("/state", undefined, b.token);
  assert.deepEqual(other.player.trades ?? [], []);
  assert.deepEqual(other.player.cargoCosts?.[0] ?? [], []);
  assert.doesNotMatch(JSON.stringify(other), /"side":"(?:sell|buy)"/);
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
        assert.equal(state.player.trades?.length ?? 0, state.version);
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
  assert.equal(pirate.career.bounty, 750);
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
  assert.equal(hunter.player.credits, old + 750);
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
  const arrive = async (name, arm = false) => {
    const pilot = await ok("/register", { ...account, name });
    if (arm) await act(pilot, { type: "stock", unit: "bombs", qty: 1 });
    if (name === account.name) {
      await act(pilot, { type: "stock", unit: "fighters", qty: 2 });
      await act(pilot, { type: "stock", unit: "mines", qty: 1 });
    }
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
    ["fighters", 20],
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
  assert.equal(owner.player.credits, credits);
  assert.equal(owner.player.fighters, 3);
  assert.equal(owner.player.mines, 1);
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

test("two pilots fighting one boss can claim only one wormhole pair and bounty", async (t) => {
  t.mock.method(Date, "now", () => Date.UTC(2030, 0, 1));
  const { db, send, ok, race } = service(t);
  const hunters = [await ok("/register", account), await ok("/register", { ...account, name: "Comet" })];
  const { sector } = hunters[0].bossReports.find((r) => !r.stale);
  // Put both ships in the reported sector with a full fighter bay.
  db.prepare(
    "UPDATE players SET ship=json_set(ship,'$.sector',?,'$.mapped[#]',?,'$.visited[#]',?,'$.fighters',60)",
  ).run(sector, sector, sector);
  const state = (pilot) => ok("/state", undefined, pilot.token);
  const { boss, bounty, escort } = (await state(hunters[0])).hostile;
  assert.ok(boss);
  assert.equal((await state(hunters[1])).hostile.boss, boss);
  const submit = ({ token, version }) => send("/action", { version, action: { type: "fight", boss } }, token);
  const [winner, loser] = await compete(race, hunters, submit);
  const won = await state(winner);
  const missed = await state(loser);
  assert.equal(won.player.wormholePairs, 1);
  assert.equal(won.player.credits, winner.player.credits + bounty);
  assert.equal(won.player.fighters, 60 - escort.lost);
  assert.equal(won.career.kills, 1);
  assert.equal(won.bossReports.length, 4);
  assert.equal(missed.version, loser.version);
  assert.equal(missed.player.wormholePairs ?? 0, 0);
  assert.equal(missed.player.credits, loser.player.credits);
  assert.equal(missed.player.fighters, 60);
  assert.equal(missed.career.kills, 0);
  assert.equal(missed.hostile, null);
  assert.equal((await submit(loser)).status, 400);
  assert.equal((await submit(winner)).status, 409);
});

test("a gate installation charges once and three-turn transit checks the current alliance", async (t) => {
  t.mock.method(Date, "now", () => Date.UTC(2030, 0, 1));
  const { db, send, ok, race } = service(t);
  const owner = await ok("/register", account);
  const ally = await ok("/register", { ...account, name: "Comet" });
  db.prepare(
    "UPDATE players SET ship=json_set(ship,'$.credits',100000,'$.cargo',json('[0,0,12,6]'),'$.torpedoes',2,'$.wormholePairs',1) WHERE name=?",
  ).run(owner.name);
  const act = async (pilot, action) =>
    Object.assign(pilot, await ok("/action", { version: pilot.version, action }, pilot.token));
  const attempt = (pilot, action) => send("/action", { version: pilot.version, action }, pilot.token);
  for (const pilot of [owner, ally]) {
    for (const to of [4, 8]) await act(pilot, { type: "jump", to });
  }
  for (const id of [8, 10]) {
    if (id === 10) {
      await act(owner, { type: "jump", to: 9 });
      await act(owner, { type: "evade" });
      await act(owner, { type: "jump", to: 10 });
    }
    await act(owner, { type: "found", name: "Moon " + id });
    for (let level = 0; level < 3; level++) await act(owner, { type: "develop", part: "citadel", level });
  }
  const otherTab = await ok("/login", account);
  const install = { type: "buildGate", target: 10, planet: 10, other: 8 };
  const before = owner.player.credits;
  await compete(race, [owner, otherTab], (pilot) => attempt(pilot, install));
  Object.assign(owner, await ok("/state", undefined, owner.token));
  assert.equal(owner.player.wormholePairs, 0);
  assert.equal(owner.player.credits, before - 50000);
  assert.equal(owner.gates.length, 1);
  assert.equal((await attempt(owner, install)).status, 400);
  const outbound = { type: "transit", target: 8, planet: 8, other: 10, to: 10 };
  const inbound = { type: "transit", target: 10, planet: 10, other: 8, to: 8 };
  const ownerTurns = owner.turns;
  await act(owner, inbound);
  assert.equal(owner.turns, ownerTurns - 3);
  assert.equal(owner.player.sector, 8);
  await act(owner, { type: "social", op: "create", name: "Nova Fleet" });
  await act(ally, { type: "social", op: "create", name: "Comet Fleet" });
  const a = owner.social.corp.id,
    b = ally.social.corp.id;
  await act(owner, { type: "social", op: "ally", corp: a, target: b });
  assert.deepEqual(ally.gates, []);
  assert.equal((await attempt(ally, outbound)).status, 400);
  await act(ally, { type: "social", op: "approve", corp: b, target: a });
  const allyTurns = ally.turns;
  await act(ally, outbound);
  assert.equal(ally.player.sector, 10);
  assert.equal(ally.turns, allyTurns - 3);
  await act(owner, { type: "social", op: "revoke", corp: a, target: b });
  assert.equal((await attempt(ally, inbound)).status, 400);
  const blocked = await ok("/state", undefined, ally.token);
  assert.deepEqual(blocked.gates, []);
  assert.equal(blocked.turns, ally.turns);
  assert.equal(blocked.player.sector, 10);
});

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
  assert.deepEqual(purchase.player.cargoCosts[0], [order.price]);
  assert.equal(purchase.player.trades[0].total, order.price);
  assert.equal(purchase.outposts[8].cash, undefined);
  assert.equal(purchase.outposts[8].receipts, undefined);
  assert.equal(purchase.outposts[8].cargoCosts, undefined);
  assert.equal((await attempt(loser, order)).status, 400);
  assert.deepEqual((await state(loser)).player, loser.player);
  const settled = (await state(owner)).outposts[8];
  assert.equal(settled.stock[0], 0);
  assert.equal(settled.cash, order.price);
  assert.equal(settled.receipts[0].profit, order.price - owner.player.trades[0].total);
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
  const pilots = [await arrive("Blue-1", true), await arrive("Red-2", true)];
  const strike = (p) => ({
    type: "bombard",
    target: 8,
    quote: bombForecast(p.planets[8], ships[p.player.ship]),
  });
  const [winner, loser] = await compete(race, pilots, (p) => attempt(p, strike(p)));
  const { quote } = strike(winner);
  const charged = await state(winner);
  assert.equal(charged.player.credits, winner.player.credits);
  assert.equal(charged.player.bombs, 0);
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
    assert.equal(p.markets[1][good].buy, null);
    const hop = (pilot, action) => ok("/action", { version: pilot.version, action }, p.token);
    const supplier = await hop(p, { type: "jump", to: 3 });
    const action = { type: "buy", good, qty, price: supplier.markets[3][good].buy };
    const loaded = await hop(supplier, action);
    const arrived = await hop(loaded, { type: "jump", to: 1 });
    pilots.push({ ...arrived, token: p.token });
  }
  const { id, offer } = pilots[0].traffic[1][0];
  const sell = (p) => send("/action", { version: p.version, action: { type: "contact", id } }, p.token);
  const [winner, loser] = await compete(race, pilots, sell);
  const paid = await ok("/state", undefined, winner.token);
  assert.equal(paid.player.credits, winner.player.credits + offer.pay);
  assert.equal(paid.player.cargo[offer.good], 0);
  assert.equal(paid.player.trades[0].profit, offer.pay - winner.player.trades[0].total);
  assert.equal((await sell(loser)).status, 400);
  const remaining = await ok("/state", undefined, loser.token);
  assert.deepEqual(remaining.player, loser.player);
  assert.equal(remaining.traffic[1].find((ship) => ship.id === id).claimed, true);
});

test("mail and invitations resolve registered recipients, persist offline and stay private", async (t) => {
  const { ok, send } = service(t);
  const sender = await ok("/register", account);
  const recipient = await ok("/register", { ...account, name: "Blue-1" });
  const outsider = await ok("/register", { ...account, name: "Red-2" });
  await ok("/logout", undefined, recipient.token);
  const mail = {
    type: "social",
    op: "post",
    channel: "mail",
    subject: "Secret heading",
    text: "Private cargo manifest",
    to: "blue-1",
    author: outsider.name,
  };
  const attempt = (action) => send("/action", { version: sender.version, action }, sender.token);
  assert.equal((await attempt({ ...mail, to: "Unknown" })).status, 400);
  const sent = await attempt(mail);
  assert.equal(sent.status, 200);
  assert.equal(sent.body.social.messages[0].author, sender.name);
  assert.equal(sent.body.social.messages[0].to, recipient.name);
  assert.ok(!JSON.stringify(sent.body.player.log).includes(mail.text));
  sender.version = sent.body.version;
  const created = await attempt({ type: "social", op: "create", name: "Star Carriers" });
  sender.version = created.body.version;
  const corp = created.body.social.corp.id;
  const invite = { type: "social", op: "invite", corp, target: "BLUE-1" };
  assert.equal((await attempt({ ...invite, target: "Unknown" })).status, 400);
  assert.equal((await attempt(invite)).status, 200);
  const directory = await ok("/state", undefined, outsider.token);
  assert.ok(directory.social.pilots.includes(recipient.name));
  assert.deepEqual(directory.social.messages, []);
  assert.deepEqual(directory.social.invites, []);
  assert.doesNotMatch(JSON.stringify(directory), /Private cargo manifest|Secret heading/);
  const back = await ok("/login", { ...account, name: "blue-1" });
  assert.equal(back.social.messages[0].text, mail.text);
  assert.deepEqual(back.social.invites, [corp]);
  assert.equal(
    (
      await send(
        "/action",
        {
          version: outsider.version,
          action: {
            type: "social",
            op: "accept",
            target: corp,
            pilot: recipient.name,
          },
        },
        outsider.token,
      )
    ).status,
    400,
  );
});

test("chart sharing is live and revocable without granting survey credit until arrival", async (t) => {
  const { owner, ok, act, attempt, state } = await frontierColony(t);
  const scout = await ok("/register", { ...account, name: "Scout" });
  await act(owner, { type: "social", op: "create", name: "Pilots" });
  const corp = owner.social.corp.id;
  await act(owner, { type: "social", op: "invite", corp, target: scout.name });
  await act(scout, { type: "social", op: "accept", target: corp });
  assert.ok(!scout.chart.includes(8));
  const share = (enabled) => act(owner, { type: "social", op: "share", corp, enabled });
  await share(true);
  const shared = await state(scout);
  assert.deepEqual(shared.social.shared, [8]);
  assert.deepEqual(shared.player, scout.player);
  assert.equal(shared.planets[8].owner, owner.name);
  assert.equal(shared.ranks.find((r) => r.name === scout.name).mapped, scout.player.mapped.length);
  const to = sectors[8].links.find((id) => id > 8);
  await act(owner, { type: "jump", to });
  assert.ok((await state(scout)).social.shared.includes(to));
  await share(false);
  const hidden = await state(scout);
  assert.deepEqual(hidden.chart, scout.player.mapped);
  assert.equal(hidden.planets[8], undefined);
  assert.equal((await attempt(scout, { type: "travel", to: 8 })).status, 400);
  await share(true);
  const credits = scout.player.credits;
  await act(scout, { type: "travel", to: 8 });
  assert.deepEqual(scout.player.visited, [1, 4, 8]);
  assert.equal(scout.player.credits, credits + 300);
  assert.equal(scout.claims[8], owner.name);
  assert.ok(!scout.social.shared.includes(8));
  await act(owner, { type: "social", op: "kick", corp, target: scout.name });
  const kicked = await state(scout);
  assert.deepEqual(kicked.social.shared, []);
  assert.ok(kicked.chart.includes(8) && !kicked.chart.includes(to));
});

test("only active allies can reinforce a colony and they cannot raid or take its assets", async (t) => {
  const { owner, arrive, act, attempt, state } = await frontierColony(t);
  const ally = await arrive("Comet");
  await act(owner, { type: "social", op: "create", name: "Nova Fleet" });
  await act(ally, { type: "social", op: "create", name: "Comet Fleet" });
  const a = owner.social.corp.id,
    b = ally.social.corp.id;
  const deploy = { type: "deploy", unit: "fighters", qty: 1 };
  await act(owner, { type: "social", op: "ally", corp: a, target: b });
  assert.equal((await attempt(ally, deploy)).status, 400);
  await act(ally, { type: "social", op: "approve", corp: b, target: a });
  await act(ally, deploy);
  await act(ally, { type: "buy", good: 0, qty: 4, price: ally.markets[8][0].buy });
  await act(ally, { type: "develop", part: "factories" });
  const after = await state(owner);
  assert.equal(after.planets[8].defense.fighters, 1);
  assert.equal(after.planets[8].factories, 1);
  assert.ok(after.reports.some((r) => r.support?.includes(ally.name)));
  for (const denied of [
    { ...deploy, type: "recall" },
    { type: "collect" },
    raidPlanet,
    { type: "bombard", target: 8, quote: bombForecast(ally.planets[8], ships[ally.player.ship]) },
  ])
    assert.equal((await attempt(ally, denied)).status, 400);
  await act(owner, { type: "social", op: "revoke", corp: a, target: b });
  assert.equal((await attempt(ally, deploy)).status, 400);
  await act(ally, raidPlanet);
  assert.equal((await state(owner)).reports[0].attacker, ally.name);
});

test("a concurrent expulsion cannot be overwritten by a stale corporation post", async (t) => {
  const { owner, arrive, act, attempt, state, race, advance } = await frontierColony(t);
  const member = await arrive("Rook");
  await act(owner, { type: "social", op: "create", name: "Nova Fleet" });
  const corp = owner.social.corp.id;
  await act(owner, { type: "social", op: "invite", corp, target: member.name });
  await act(member, { type: "social", op: "accept", target: corp });
  const kick = { type: "social", op: "kick", corp, target: member.name };
  const post = { type: "social", op: "post", channel: "corp", corp, text: "Crew secret" };
  const [winner] = await compete(race, [owner, member], (p) => attempt(p, p === owner ? kick : post));
  if (winner === member) await act(owner, kick);
  advance(3000);
  const removed = await state(member);
  assert.equal(removed.social.corp, null);
  assert.deepEqual(removed.social.messages, []);
  assert.equal((await attempt({ ...removed, token: member.token }, post)).status, 400);
  assert.equal((await state(owner)).social.messages.length, winner === member ? 1 : 0);
});

function recoveryFixture(t) {
  const api = service(t);
  const { db } = api;
  const owner = randomBytes(32).toString("hex");
  db.prepare("UPDATE control SET digest=? WHERE id=1").run(createHash("sha256").update(owner).digest("hex"));
  const issue = { name: account.name, op: "issue", verified: true };
  const reset = (code, password = "distant stars") => ({ name: account.name, password, code });
  const snapshot = () => ({
    accounts: db.prepare("SELECT * FROM players ORDER BY id").all(),
    sessions: db.prepare("SELECT * FROM sessions ORDER BY digest").all(),
    codes: db.prepare("SELECT * FROM recovery_codes ORDER BY digest").all(),
    world: db.prepare("SELECT * FROM world").all(),
  });
  return { ...api, owner, issue, reset, snapshot };
}

function assertFreshCodes(result, old = []) {
  assert.equal(result.name, account.name);
  assert.equal(result.backupCodes.length, 5);
  assert.equal(new Set(result.backupCodes).size, 5);
  assert.ok(
    result.backupCodes.every((code) => typeof code === "string" && code.length && !old.includes(code)),
  );
}

test("backup codes appear once and rotation requires both a valid session and the current password", async (t) => {
  const { ok, send, reset, snapshot, issue, owner } = recoveryFixture(t);
  const created = await ok("/register", account);
  assertFreshCodes(created);
  const login = await ok("/login", account);
  const current = await ok("/state", undefined, created.token);
  assert.ok(!("backupCodes" in login || "backupCodes" in current));
  const before = snapshot();
  assert.equal(before.codes.length, 5);
  assert.ok(before.codes.every((c) => c.kind === "backup"));
  assert.ok(created.backupCodes.every((code) => !JSON.stringify(before).includes(code)));
  const request = { password: account.password };
  assert.equal((await send("/backup-codes", request)).status, 401);
  assert.equal((await send("/backup-codes", { password: "wrong pass" }, created.token)).status, 401);
  assert.deepEqual(snapshot(), before);
  const rotated = await ok("/backup-codes", request, created.token);
  assertFreshCodes(rotated, created.backupCodes);
  assert.equal(snapshot().codes.length, 5);
  assert.equal((await send("/recover", reset(created.backupCodes[0]))).status, 401);
  await ok("/logout", undefined, created.token);
  assert.equal((await send("/backup-codes", request, created.token)).status, 401);
  const temporary = await ok("/control/recovery", issue, owner);
  const recovered = await ok("/recover", reset(rotated.backupCodes[0]));
  assertFreshCodes(recovered, rotated.backupCodes);
  assert.equal((await send("/recover", reset(temporary.code))).status, 401);
  assert.equal((await send("/recover", reset(rotated.backupCodes[1]))).status, 401);
  assert.equal((await send("/state", undefined, login.token)).status, 401);
});

test("only the verified owner can issue or revoke a temporary code, and it expires after 15 minutes", async (t) => {
  let now = Date.UTC(2030, 0, 1);
  t.mock.method(Date, "now", () => now);
  const { ok, send, owner, issue, reset, snapshot } = recoveryFixture(t);
  const pilot = await ok("/register", account);
  const before = snapshot();
  for (const key of [null, pilot.token, randomBytes(32).toString("hex")])
    assert.equal((await send("/control/recovery", issue, key)).status, 401);
  for (const verified of [undefined, false, "true"])
    assert.equal((await send("/control/recovery", { ...issue, verified }, owner)).status, 400);
  assert.deepEqual(snapshot(), before);
  const first = await ok("/control/recovery", issue, owner);
  assert.equal(first.name, pilot.name);
  assert.equal(typeof first.code, "string");
  assert.equal(first.expires, now + 15 * 60000);
  assert.ok(!JSON.stringify(snapshot()).includes(first.code));
  const replacement = await ok("/control/recovery", issue, owner);
  assert.notEqual(replacement.code, first.code);
  assert.equal(snapshot().codes.filter((c) => c.kind === "owner").length, 1);
  assert.equal((await send("/recover", reset(first.code))).status, 401);
  const revoke = { ...issue, op: "revoke" };
  assert.equal((await send("/control/recovery", revoke, pilot.token)).status, 401);
  assert.deepEqual(await ok("/control/recovery", revoke, owner), { name: pilot.name, revoked: true });
  assert.equal((await send("/recover", reset(replacement.code))).status, 401);
  const last = await ok("/control/recovery", issue, owner);
  now = last.expires;
  assert.equal((await send("/recover", reset(last.code))).status, 401);
  assert.deepEqual(
    snapshot().codes.filter((c) => c.kind === "backup"),
    before.codes,
  );
  assert.equal((await ok("/state", undefined, pilot.token)).name, pilot.name);
});

test("recovery preserves ships and other pilots while retiring all prior codes and sessions", async (t) => {
  const { ok, send, owner, issue, reset, snapshot } = recoveryFixture(t);
  const pilot = await ok("/register", account);
  const second = await ok("/login", account);
  const other = await ok("/register", { ...account, name: "Comet" });
  const moved = await ok("/action", jump, pilot.token);
  const { code } = await ok("/control/recovery", issue, owner);
  const before = snapshot();
  assert.equal((await send("/recover", reset(code, "short"))).status, 400);
  assert.equal((await send("/recover", { ...reset(code), name: other.name })).status, 401);
  assert.equal((await send("/recover", reset(other.backupCodes[0]))).status, 401);
  assert.deepEqual(snapshot(), before);
  const redemption = reset(code);
  const recovered = await ok("/recover", redemption);
  assertFreshCodes(recovered, pilot.backupCodes);
  assert.ok(!("token" in recovered));
  const after = snapshot();
  assert.deepEqual(after.world, before.world);
  assert.deepEqual(after.accounts[1], before.accounts[1]);
  const otherCodes = (snapshot) => snapshot.codes.filter((c) => c.pilot === before.accounts[1].id);
  assert.deepEqual(otherCodes(after), otherCodes(before));
  assert.equal(after.accounts[0].id, before.accounts[0].id);
  assert.equal(after.accounts[0].ship, before.accounts[0].ship);
  assert.notEqual(after.accounts[0].salt, before.accounts[0].salt);
  assert.notEqual(after.accounts[0].verifier, before.accounts[0].verifier);
  assert.equal(after.sessions.length, 1);
  assert.equal(after.sessions[0].pilot, after.accounts[1].id);
  for (const token of [pilot.token, second.token])
    assert.equal((await send("/state", undefined, token)).status, 401);
  assert.equal((await send("/login", account)).status, 401);
  for (const used of [code, ...pilot.backupCodes])
    assert.equal((await send("/recover", reset(used, "yet another password"))).status, 401);
  assert.deepEqual(snapshot(), after);
  assert.equal((await ok("/state", undefined, other.token)).name, other.name);
  const returned = await ok("/login", { name: pilot.name, password: redemption.password });
  assert.deepEqual(returned.player, moved.player);
  assert.ok(!("backupCodes" in returned));
});

test("concurrent recovery requests consume one code and only the winning password works", async (t) => {
  const { ok, send, reset, race } = recoveryFixture(t);
  const { backupCodes } = await ok("/register", account);
  const requests = ["one new password", "a different password"].map((password) =>
    reset(backupCodes[0], password),
  );
  race();
  const results = await Promise.all(requests.map((body) => send("/recover", body)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 401]);
  for (const [i, result] of results.entries()) {
    const login = await send("/login", { name: account.name, password: requests[i].password });
    assert.equal(login.status, result.status);
    if (result.status === 200) assertFreshCodes(result.body, backupCodes);
    else assert.ok(!("backupCodes" in result.body));
  }
});

test("a login verified before recovery cannot create a session after the password changes", async (t) => {
  const { env, ok, send, reset, snapshot } = recoveryFixture(t);
  const { backupCodes } = await ok("/register", account);
  // Hold the login's session insert until after the reset revokes all sessions.
  const ready = Promise.withResolvers(),
    resume = Promise.withResolvers();
  const commit = env.DB.batch.bind(env.DB);
  t.mock.method(
    env.DB,
    "batch",
    async (statements) => {
      ready.resolve();
      await resume.promise;
      return commit(statements);
    },
    { times: 1 },
  );
  const pending = send("/login", account);
  await ready.promise;
  try {
    await ok("/recover", reset(backupCodes[0]));
  } finally {
    resume.resolve();
  }
  const denied = await pending;
  assert.equal(denied.status, 401);
  assert.ok(!("token" in denied.body));
  assert.equal(snapshot().sessions.length, 0);
});

test("saved scan prices return after logout and after leaving a corporation with newer reports", async (t) => {
  const { owner, ok, act, state, advance } = await frontierColony(t);
  const scout = { ...account, name: "Scout" };
  let pilot = await ok("/register", scout);
  await act(pilot, { type: "upgrade", part: "scanner" });
  await act(pilot, { type: "scan" });
  const { markets, intel } = pilot;
  assert.equal(intel[4].method, "scan");
  await ok("/logout", undefined, pilot.token);

  advance(5000);
  const trader = await ok("/register", { ...account, name: "Trader" });
  await act(trader, { type: "jump", to: 4 });
  await act(trader, { type: "buy", good: 0, qty: 10, price: trader.markets[4][0].buy });
  assert.notEqual(trader.markets[4][0].buy, markets[4][0].buy);
  pilot = await ok("/login", scout);
  assert.deepEqual(pilot.markets[4], markets[4]);
  assert.deepEqual(pilot.intel[4], intel[4]);

  await act(owner, { type: "social", op: "create", name: "Pilots" });
  const corp = owner.social.corp.id;
  await act(owner, { type: "social", op: "invite", corp, target: pilot.name });
  await act(pilot, { type: "social", op: "accept", target: corp });
  assert.equal(owner.social.sharing, false);
  assert.deepEqual(pilot.markets[4], markets[4]);
  await act(owner, { type: "jump", to: 4 });
  advance(12000);
  const refreshed = await state(pilot);
  assert.deepEqual(refreshed.markets[4], trader.markets[4]);
  assert.equal(refreshed.intel[4].by, owner.name);
  assert.equal(refreshed.intel[4].method, "visit");
  assert.equal(refreshed.serverTime - refreshed.intel[4].at, 12000);
  assert.ok(!refreshed.chart.includes(8));
  assert.equal(refreshed.intel[8], undefined);
  await act(pilot, { type: "social", op: "leave", corp });
  assert.deepEqual(pilot.markets[4], markets[4]);
  assert.deepEqual(pilot.intel[4], intel[4]);
});

test("remote presence hides positions and wanted sectors follow the observer's last sighting", async (t) => {
  const { owner, ok, act, state, advance } = await frontierColony(t);
  const scout = await ok("/register", { ...account, name: "Scout" });
  await act(owner, { type: "raid" });
  const unseen = await state(scout);
  assert.deepEqual(
    unseen.online.find((r) => r.name === owner.name),
    { name: owner.name },
  );
  assert.equal(unseen.wanted[0].sector, undefined);
  await act(scout, { type: "probe", to: 8 });
  assert.deepEqual(scout.intel[8].pilots, [owner.name]);
  assert.equal(scout.wanted[0].sector, 8);
  advance(1000);
  await act(owner, { type: "jump", to: 4 });
  const stale = await state(scout);
  assert.equal(stale.wanted[0].sector, 8);
  assert.deepEqual(stale.intel[4].pilots, []);
  assert.deepEqual(
    stale.online.find((r) => r.name === owner.name),
    { name: owner.name },
  );
  await act(scout, { type: "upgrade", part: "scanner" });
  await act(scout, { type: "scan" });
  assert.equal(scout.wanted[0].sector, 4);
  assert.deepEqual(scout.intel[4].pilots, [owner.name]);
  assert.deepEqual(scout.intel[8].pilots, []);
  const outsider = await ok("/register", { ...account, name: "Outsider" });
  assert.equal(outsider.wanted[0].sector, undefined);
  assert.equal(outsider.intel[4], undefined);
});

test("a second-orbit colony relays the whole sector while scouts retain dated observations", async (t) => {
  const { owner, arrive, act, advance, attempt, ok, state } = await frontierColony(t);
  const founder = await arrive("Orbiter");
  await act(founder, { type: "found", name: "Moon" });
  await act(founder, { type: "jump", to: 4 });
  const scout = await ok("/register", { ...account, name: "Lookout" });
  await act(scout, { type: "probe", to: 8 });
  advance(20 * 60 * 1000);
  await act(owner, { type: "deploy", unit: "fighters", qty: 1 });
  await act(owner, { type: "buy", good: 0, qty: 4, price: owner.markets[8][0].buy });
  await act(owner, { type: "jump", to: 4 });
  const live = await state(founder);
  assert.equal(live.intel[8].method, "relay");
  assert.equal(live.intel[8].by, founder.name);
  assert.equal(live.intel[8].at, live.serverTime);
  assert.deepEqual(live.intel[8].pilots, []);
  assert.deepEqual(live.intel[4].pilots, [owner.name]);
  assert.equal(live.markets[8][0].stock, scout.markets[8][0].stock - 4);
  assert.equal(live.planets[8].defense.fighters, 1);
  assert.ok(live.planets[1032].cash > 0);
  assert.equal((await attempt(founder, { type: "collect", target: 8, planet: 1032 })).status, 400);
  assert.deepEqual(live.player, founder.player);
  assert.equal(live.version, founder.version);
  const stale = await state(scout);
  assert.deepEqual(stale.intel[8], scout.intel[8]);
  assert.deepEqual(stale.markets[8], scout.markets[8]);
  assert.deepEqual(stale.planets[8], scout.planets[8]);
  assert.equal(stale.planets[1032].cash, 0);
});

test("a trading post relays private sales to its operator without republishing them to the crew", async (t) => {
  const { owner, arrive, act, advance, attempt, ok, state } = await frontierColony(t);
  const trader = await arrive("Trader");
  const crew = await ok("/register", { ...account, name: "Mate" });
  const post = { type: "outpost", target: 8 };
  await act(trader, { type: "buy", good: 0, qty: 1, price: trader.markets[8][0].buy });
  await act(trader, { ...post, op: "build" });
  await act(trader, { ...post, op: "list", revision: trader.outposts[8].revision, good: 0, qty: 1 });
  await act(trader, { type: "social", op: "create", name: "Couriers" });
  const corp = trader.social.corp.id;
  await act(trader, { type: "social", op: "invite", corp, target: crew.name });
  await act(crew, { type: "social", op: "accept", target: corp });
  await act(trader, { type: "social", op: "share", corp, enabled: true });
  const { revision, prices } = trader.outposts[8];
  await act(trader, { type: "jump", to: 4 });
  const snapshot = await state(crew);
  assert.equal(snapshot.intel[8].method, "visit");
  assert.equal(snapshot.outposts[8].stock[0], 1);
  advance(12000);
  await act(owner, { ...post, op: "buy", revision, good: 0, qty: 1, price: prices[0] });
  const live = await state(trader);
  assert.equal(live.intel[8].method, "relay");
  assert.deepEqual(live.intel[8].pilots, [owner.name]);
  assert.equal(live.outposts[8].stock[0], 0);
  assert.equal(live.outposts[8].cash, prices[0]);
  const collect = { ...post, op: "collect", revision: live.outposts[8].revision };
  assert.equal((await attempt(trader, collect)).status, 400);
  assert.equal(owner.outposts[8].cash, undefined);
  await act(owner, { type: "jump", to: 4 });
  assert.equal(owner.intel[8].method, "relay");
  assert.equal(owner.outposts[8].stock[0], 0);
  assert.equal(owner.outposts[8].cash, undefined);
  assert.deepEqual((await state(trader)).intel[8].pilots, []);
  const dated = await state(crew);
  assert.deepEqual(dated.intel[8], snapshot.intel[8]);
  assert.deepEqual(dated.outposts[8], snapshot.outposts[8]);
  assert.equal(dated.outposts[8].cash, undefined);
  await act(trader, { type: "jump", to: 8 });
  assert.equal(trader.intel[8].method, "local");
  await act(trader, collect);
  assert.equal(trader.player.credits, live.player.credits + prices[0]);
});

test("an asteroid mine relays ore production and returning raiders without enabling remote loading", async (t) => {
  const { owner, act, advance, attempt, state } = await frontierColony(t);
  await act(owner, { type: "jump", to: 4 });
  await act(owner, { type: "jump", to: 9 });
  await act(owner, { type: "fight" });
  const mine = { type: "outpost", target: 9 };
  await act(owner, { ...mine, op: "build" });
  await act(owner, { type: "jump", to: 4 });
  assert.equal(owner.outposts[9].stock[0], 1);
  assert.equal(owner.intel[9].enemy, null);
  advance(2 * 60 * 60 * 1000);
  const live = await state(owner);
  assert.equal(live.intel[9].method, "relay");
  assert.ok(live.intel[9].enemy);
  assert.ok(live.threats.includes(9));
  assert.equal(live.outposts[9].stock[0], 2);
  const take = { ...mine, op: "take", revision: live.outposts[9].revision, good: 0, qty: 1 };
  assert.equal((await attempt(owner, take)).status, 400);
  assert.deepEqual((await state(owner)).player, owner.player);
});

test("two tabs competing for a tenth sector commit one free relay handoff", async (t) => {
  const { db, ok, send, race } = service(t);
  const first = await ok("/register", account);
  db.prepare("UPDATE players SET ship=json_set(ship,'$.torpedoes',10) WHERE name=?").run(first.name);
  const act = async (action) =>
    Object.assign(first, await ok("/action", { version: first.version, action }, first.token));
  for (const to of [4, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) {
    await act({ type: "jump", to });
    if (first.hostile) await act({ type: "evade" });
    if (to >= 8) await act({ type: "found", name: "Moon " + to });
  }
  const second = await ok("/login", account);
  assert.deepEqual(second.coverage.active, [8, 9, 10, 11, 12, 13, 14, 15, 16]);
  const replace = (tab) => (tab === first ? 8 : 9);
  const submit = (tab) => {
    const action = { type: "relay", target: 17, replace: replace(tab) };
    return send("/action", { version: tab.version, action }, tab.token);
  };
  const [winner, loser] = await compete(race, [first, second], submit);
  assert.equal((await submit(loser)).status, 409);
  const saved = await ok("/state", undefined, loser.token);
  assert.equal(saved.version, first.version + 1);
  assert.deepEqual(
    saved.coverage.active,
    first.coverage.active.map((id) => (id === replace(winner) ? 17 : id)),
  );
  assert.equal(saved.intel[replace(winner)].method, "archive");
  assert.equal(saved.intel[replace(loser)].method, "relay");
  assert.equal(saved.turns, first.turns);
  assert.deepEqual({ ...saved.player, log: first.player.log, logTimes: first.player.logTimes }, first.player);
});

test("only one competing fifth planet commits and its garrison stays separate", async (t) => {
  const { owner, arrive, act, attempt, state, race } = await frontierColony(t);
  const found = (name) => ({ type: "found", name });
  for (const name of ["Beta", "Gamma", "Delta"]) await act(await arrive(name), found(name));
  const pilots = [await arrive("East"), await arrive("West")];
  race();
  const results = await Promise.all(pilots.map((p) => attempt(p, found(p.name))));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const [winner, loser] = results[0].status === 200 ? pilots : pilots.reverse();
  Object.assign(winner, await state(winner));
  assert.deepEqual(winner.player.colonies, [4104]);
  assert.equal((await attempt(loser, found(loser.name))).status, 400);
  assert.equal((await state(loser)).player.torpedoes, 1);
  const deploy = { type: "deploy", target: 8, planet: 4104, unit: "fighters", qty: 1 };
  assert.equal((await attempt(loser, deploy)).status, 400);
  await act(winner, deploy);
  const { planets } = await state(owner);
  assert.equal(Object.keys(planets).length, 5);
  assert.equal(planets[4104].owner, winner.name);
  assert.equal(planets[4104].defense.fighters, 1);
  assert.equal(planets[8].defense.fighters, 0);
});

test("a last stand cannot be forced or replayed and the yard charges for a lost ship exactly once", async (t) => {
  const { ok, db, send } = service(t);
  const pilot = await ok("/register", account);
  const { token } = pilot;
  const act = async (action) =>
    Object.assign(pilot, await ok("/action", { action, version: pilot.version }, token));
  const attempt = async (action) => send("/action", { action, version: pilot.version }, token);
  await act({ type: "ship", index: 1 });
  await act({ type: "jump", to: 4 });
  await act({ type: "jump", to: 9 });
  db.prepare("UPDATE players SET ship=json_set(ship,'$.hull',1,'$.fighters',0) WHERE name=?").run(
    account.name,
  );
  assert.equal((await attempt({ type: "fight" })).status, 400);
  const original = crypto.getRandomValues.bind(crypto);
  t.mock.method(crypto, "getRandomValues", (bytes) => (bytes.length === 1 ? bytes.fill(0) : original(bytes)));
  const payload = { type: "fight", lastStand: true, hull: 1, ship: 1, sector: 9 };
  const version = pilot.version;
  await act(payload);
  assert.equal(pilot.turns, 91);
  assert.deepEqual(pilot.player.wrecks, [1]);
  assert.equal(pilot.player.sector, 1);
  assert.equal((await send("/action", { version, action: payload }, token)).status, 409);
  assert.equal((await attempt({ type: "ship", index: 1 })).status, 400);
  const credits = pilot.player.credits;
  await act({ type: "reclaim", index: 1 });
  assert.equal((await attempt({ type: "reclaim", index: 1 })).status, 400);
  await act({ type: "ship", index: 1 });
  const saved = await ok("/state", undefined, token);
  assert.equal(saved.player.ship, 1);
  assert.equal(saved.player.credits, credits - 1050);
  assert.deepEqual(saved.player.wrecks, []);
});

test("update acknowledgements stay private, persist across devices and never roll back a pilot", async (t) => {
  const { ok, send } = service(t);
  const pilot = await ok("/register", account);
  const other = await ok("/register", { ...account, name: "Orion" });
  const loaded = await ok("/action", buy(pilot), pilot.token);
  const receipt = (state, update) => ({
    version: state.version,
    action: { type: "acknowledge", season: state.season, update },
  });
  const legacy = await ok("/action", receipt(loaded), pilot.token);
  assert.equal(legacy.player.updateSeen, undefined);
  for (const invalid of [null, true, 2, {}, ["2.2.0"], "", "2.2", "2.-1.0", "2.2.0 extra"]) {
    assert.equal((await send("/action", receipt(legacy, invalid), pilot.token)).status, 400);
  }
  const first = receipt(legacy, "2.2.0");
  const noted = await ok("/action", first, pilot.token);
  assert.deepEqual(noted.player, { ...loaded.player, briefed: loaded.season, updateSeen: "2.2.0" });
  assert.equal(noted.turns, loaded.turns);
  assert.equal((await send("/action", first, pilot.token)).status, 409);
  const secondDevice = await ok("/login", account);
  assert.deepEqual(secondDevice.player, noted.player);
  const privateView = await ok("/state", undefined, other.token);
  assert.doesNotMatch(JSON.stringify(privateView), /"updateSeen"/);

  const newer = await ok("/action", receipt(secondDevice, "2.3.0"), secondDevice.token);
  assert.equal(newer.player.updateSeen, "2.3.0");
  const older = await ok("/action", receipt(newer, "2.2.0"), pilot.token);
  const seasonOnly = await ok("/action", receipt(older), pilot.token);
  assert.deepEqual(older.player, newer.player);
  assert.deepEqual(seasonOnly.player, newer.player);
  assert.equal(seasonOnly.turns, loaded.turns);
  const minorTen = await ok("/action", receipt(seasonOnly, "2.10.0"), pilot.token);
  assert.equal(minorTen.player.updateSeen, "2.10.0");
});

test("season change archives results privately, preserves login and codes, requires each pilot to explicitly acknowledge once", async (t) => {
  const { db, ok, send, env } = service(t);
  const a = await ok("/register", account),
    b = await ok("/register", { ...account, name: "Orion" });
  const old = await ok("/action", { version: 0, action: { type: "jump", to: 4 } }, a.token);
  const secret = "Test mail stays private.";
  await ok(
    "/action",
    {
      version: 0,
      action: { type: "social", op: "post", channel: "mail", to: a.name, text: secret + "宇".repeat(3900) },
    },
    b.token,
  );
  const digest = randomBytes(32).toString("hex");
  db.prepare("UPDATE control SET digest=?").run(createHash("sha256").update(digest).digest("hex"));
  const accounts = () => db.prepare("SELECT id,name,salt,verifier FROM players ORDER BY id").all();
  const codes = () => db.prepare("SELECT * FROM recovery_codes ORDER BY pilot,digest").all();
  const before = [accounts(), codes()];
  const next = await ok("/control/reset", { season: 1, confirm: "RESET 1" }, digest);
  assert.equal(next.season, 2);
  assert.equal(next.pilots, 2);
  assert.deepEqual([accounts(), codes()], before);
  assert.ok(db.prepare("SELECT world FROM season_archive WHERE season=1").get().world.includes(secret));
  assert.equal(db.prepare("SELECT count(*) n FROM pilot_archive WHERE season=1").get().n, 2);
  assert.equal((await send("/history")).status, 401);
  const { seasons } = await ok("/history", undefined, a.token);
  assert.equal(seasons.length, 1);
  assert.deepEqual(Object.keys(seasons[0]).sort(), [
    "colonies",
    "ended",
    "outposts",
    "pilots",
    "season",
    "standings",
    "started",
  ]);
  assert.deepEqual(seasons[0].standings[0], {
    season: 1,
    name: a.name,
    credits: old.player.credits,
    mapped: old.player.mapped.length,
  });
  assert.ok(!JSON.stringify(seasons).includes(secret));
  const fresh = await ok("/state", undefined, a.token);
  assert.equal(fresh.season, 2);
  assert.equal(fresh.player.sector, 1);
  assert.equal(fresh.player.briefed, undefined);
  assert.deepEqual(fresh.social.messages, []);
  assert.equal(
    (await send("/action", { version: old.version, action: { type: "jump", to: 8 } }, a.token)).status,
    409,
  );
  const ack = { version: fresh.version, action: { type: "acknowledge", season: 2 } };
  assert.equal(
    (await send("/action", { ...ack, action: { ...ack.action, season: 1 } }, a.token)).status,
    400,
  );
  const noted = await ok("/action", ack, a.token);
  assert.equal(noted.turns, 96);
  assert.deepEqual(noted.player, { ...fresh.player, briefed: 2 });
  assert.equal((await ok("/login", account)).player.briefed, 2);
  assert.equal((await ok("/state", undefined, b.token)).player.briefed, undefined);
  assert.equal((await send("/control/reset", { season: 1, confirm: "RESET 1" }, digest)).status, 409);
  env.CLIENT_RELEASE = "2";
  assert.equal((await send("/action", ack, a.token)).status, 409);
  const req = new Request("https://game.test/state?release=2", {
    headers: { Origin: site, Authorization: "Bearer " + a.token },
  });
  assert.equal((await worker.fetch(req, env)).status, 200);
});

test("a defender relieving a siege and a captor claiming its endpoint cannot both commit", async (t) => {
  let now = Date.UTC(2030, 0, 1);
  t.mock.method(Date, "now", () => now);
  const { db, ok, send, race } = service(t);
  const owner = await ok("/register", account);
  const rival = await ok("/register", { ...account, name: "Comet" });
  const outsider = await ok("/register", { ...account, name: "Orion" });
  const read = (pilot) => ok("/state", undefined, pilot.token);
  const issue = (pilot, action) => send("/action", { version: pilot.version, action }, pilot.token);
  db.prepare(
    "UPDATE players SET ship=json_set(ship,'$.sector',8,'$.mapped[#]',8,'$.ship',3,'$.fighters',100) WHERE name<>?",
  ).run(outsider.name);
  db.prepare("UPDATE players SET ship=json_set(ship,'$.colonies',json('[8,808]')) WHERE name=?").run(
    owner.name,
  );
  const planet = { owner: owner.name, at: now, farms: 0, factories: 0, citadel: 3, population: 100, cash: 0 };
  const planets = {
    8: { ...planet, name: "Drift", gate: 808 },
    808: { ...planet, name: "Starfall", gate: 8 },
  };
  db.prepare("UPDATE world SET data=json_set(data,'$.planets',json(?))").run(JSON.stringify(planets));
  const attack = (state, type) => ({ type, planet: 8, target: 8, quote: conquestQuote(state.planets[8]) });
  const initial = await read(rival);
  const breached = await ok(
    "/action",
    { version: rival.version, action: attack(initial, "breach") },
    rival.token,
  );
  assert.equal(breached.sieges[0].attacker, rival.name);
  assert.equal((await read(owner)).sieges[0].name, "Drift");
  assert.deepEqual((await read(outsider)).sieges, []);
  now += 86400000;
  Object.assign(rival, await read(rival));
  const capture = attack(rival, "conquer");
  const relief = { type: "deploy", planet: 8, target: 8, unit: "fighters", qty: 1 };
  const [winner, loser] = await compete(race, [rival, owner], (pilot) =>
    issue(pilot, pilot === rival ? capture : relief),
  );
  const result = await read(winner);
  const failed = await read(loser);
  assert.equal(result.planets[8].owner, winner.name);
  assert.equal(result.gates[0].fromA, true);
  assert.equal(result.gates[0].fromB, winner === owner);
  assert.equal(result.planets[8].defense.fighters, winner === owner ? 1 : 20);
  assert.deepEqual(result.sieges, []);
  assert.equal(failed.version, loser.version);
  assert.equal(failed.player.fighters, loser === rival ? 50 : 100);
  assert.equal((await issue(loser, loser === rival ? capture : relief)).status, 400);
});
