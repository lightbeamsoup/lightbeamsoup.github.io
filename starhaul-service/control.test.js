import assert from "node:assert/strict";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { newPlayer, newWorld } from "../starhaul/game.js";
import { control } from "./control.js";

// Workers exposes this operation on SubtleCrypto. Node exposes it separately.
crypto.subtle.timingSafeEqual ??= timingSafeEqual;
const confirm = (season) => ({ season, confirm: "RESET " + season });

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const file of ["0001.sql", "0002.sql"]) {
    db.exec(readFileSync(new URL("./migrations/" + file, import.meta.url), "utf8"));
  }
  const DB = {
    prepare(sql) {
      const statement = db.prepare(sql);
      let args = [];
      return {
        bind(...values) {
          args = values;
          return this;
        },
        first: () => statement.get(...args),
        run: () =>
          statement.columns().length ? { results: statement.all(...args) } : { meta: statement.run(...args) },
      };
    },
    batch(statements) {
      db.exec("BEGIN");
      try {
        const result = statements.map((s) => s.run());
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
  const key = randomBytes(32).toString("hex");
  const digest = createHash("sha256").update(key).digest("hex");
  db.prepare("UPDATE control SET digest=? WHERE id=1").run(digest);
  const send = (body, token = key) => {
    const path = body === undefined ? "/control" : "/control/reset";
    const request = new Request("https://game.test" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: token ? { Authorization: "Bearer " + token } : {},
    });
    return control(request, { DB }, path, body);
  };
  return { db, send, key, digest };
}

function populate(db) {
  const now = Date.now();
  const ship = (sector) =>
    JSON.stringify({
      ...newPlayer(),
      sector,
      mapped: [1, 2, sector],
      credits: 4700,
    });
  db.prepare(
    `INSERT INTO players(id,name,salt,verifier,ship,version) VALUES
     (1,'Nova','salt1','secret1',?,15),(2,'Juno','salt2','secret2',?,3)`,
  ).run(ship(8), ship(12));
  const session = db.prepare("INSERT INTO sessions(digest,pilot,expires,seen) VALUES(?,?,?,?)");
  session.run("active1", 1, now + 1000000, now);
  session.run("active2", 1, now + 1000000, now);
  session.run("idle", 2, now + 1000000, now - 80000);
  session.run("expired", 2, now - 1, now);
  db.prepare("INSERT INTO world(id,data,revision) VALUES(1,?,'revision-1')").run(
    JSON.stringify({ ...newWorld(), planets: { 8: { name: "Eden", owner: "Nova" } } }),
  );
}

test("owner access fails closed and requires a precise season confirmation", async (t) => {
  const { db, send, key, digest } = fixture(t);
  for (const token of [null, "short", key.toUpperCase(), digest, randomBytes(32).toString("hex")]) {
    await assert.rejects(send(undefined, token), { status: 401 });
    await assert.rejects(send(confirm(1), token), { status: 401 });
  }
  for (const body of [null, {}, { ...confirm(1), season: "1" }, { season: 1, confirm: "RESET 2" }])
    await assert.rejects(send(body), { status: 400 });
  await assert.rejects(send(confirm(2)), { status: 409 });
  const empty = await send();
  assert.deepEqual(empty, {
    season: 1,
    started: empty.started,
    pilots: 0,
    online: 0,
    planets: 0,
    mapped: 0,
    archives: [],
  });
  assert.ok(empty.started > 0);
  db.exec("UPDATE control SET digest=NULL");
  await assert.rejects(send(), { status: 401 });
});

test("reset archives only game data, keeps credentials and sessions, and advances all versions", async (t) => {
  const { db, send, digest } = fixture(t);
  populate(db);
  const old = await send();
  assert.deepEqual(old, {
    season: 1,
    started: old.started,
    pilots: 2,
    online: 1,
    planets: 1,
    mapped: 4,
    archives: [],
  });
  const all = (sql) => db.prepare(sql).all();
  const credentials = () => all("SELECT id,name,salt,verifier FROM players ORDER BY id");
  const logins = () => all("SELECT * FROM sessions ORDER BY digest");
  const before = [credentials(), logins()];
  const oldShips = all("SELECT 1 AS season,id AS pilot,name,ship,version FROM players ORDER BY id");
  const oldWorld = db.prepare("SELECT data FROM world").get().data;
  const fresh = await send(confirm(1));
  assert.deepEqual(fresh, {
    season: 2,
    started: fresh.started,
    pilots: 2,
    online: 1,
    planets: 0,
    mapped: newPlayer().mapped.length,
    archives: [{ season: 1, ended: fresh.started, pilots: 2 }],
  });
  assert.deepEqual(await send(), fresh);
  assert.deepEqual(all("SELECT * FROM pilot_archive ORDER BY pilot"), oldShips);
  assert.equal(db.prepare("SELECT world FROM season_archive").get().world, oldWorld);
  assert.deepEqual([credentials(), logins()], before);
  assert.equal(db.prepare("SELECT digest FROM control").get().digest, digest);
  const current = db.prepare("SELECT data,revision FROM world").get();
  assert.notEqual(current.revision, "revision-1");
  const { dockSeed, ...clean } = JSON.parse(current.data);
  assert.ok(Number.isInteger(dockSeed));
  assert.deepEqual(clean, newWorld());
  const pilots = all("SELECT version,ship FROM players ORDER BY id");
  assert.deepEqual(
    pilots.map((p) => p.version),
    [16, 4],
  );
  for (const p of pilots) assert.deepEqual(JSON.parse(p.ship), newPlayer());
  await assert.rejects(send(confirm(1)), { status: 409 });
  assert.deepEqual(all("SELECT version,ship FROM players ORDER BY id"), pilots);
  assert.equal(db.prepare("SELECT revision FROM world").get().revision, current.revision);
  const next = await send(confirm(2));
  assert.deepEqual(
    next.archives.map((a) => a.season),
    [2, 1],
  );
  assert.equal(all("SELECT * FROM pilot_archive").length, 4);
});

test("simultaneous confirmations advance once, even before the first pilot registers", async (t) => {
  const { db, send } = fixture(t);
  const attempts = await Promise.allSettled([send(confirm(1)), send(confirm(1))]);
  assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(attempts.find((r) => r.status === "rejected").reason.status, 409);
  assert.equal((await send()).season, 2);
  const { dockSeed, ...clean } = JSON.parse(db.prepare("SELECT data FROM world").get().data);
  assert.ok(Number.isInteger(dockSeed));
  assert.deepEqual(clean, newWorld());
  assert.equal(db.prepare("SELECT count(*) n FROM season_archive").get().n, 1);
});

test("a failed batch rolls back the archives, player saves and world", async (t) => {
  const { db, send } = fixture(t);
  populate(db);
  const old = await send();
  db.exec(`CREATE TRIGGER block_change BEFORE UPDATE OF season ON control
           BEGIN SELECT RAISE(ABORT,'injected test failure'); END;`);
  await assert.rejects(send(confirm(1)), /injected test failure/);
  assert.deepEqual(await send(), old);
  assert.equal(db.prepare("SELECT count(*) n FROM pilot_archive").get().n, 0);
  assert.equal(db.prepare("SELECT version FROM players WHERE id=1").get().version, 15);
  assert.equal(db.prepare("SELECT revision FROM world").get().revision, "revision-1");
});
