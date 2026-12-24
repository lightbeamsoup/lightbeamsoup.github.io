import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { sectors } from "../starhaul/game.js";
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
