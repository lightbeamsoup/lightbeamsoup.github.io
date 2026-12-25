import { ownerRecovery } from "./accounts.js";
import { newPlayer, newWorld } from "../starhaul/game.js";

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

async function authorize(request, db) {
  const key = request.headers.get("Authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (!key) fail(401, "Owner key required.");
  const row = await db.prepare("SELECT digest FROM control WHERE id=1").first();
  const actual = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  if (!row?.digest) fail(401, "Owner key required.");
  const expected = Uint8Array.from(row.digest.match(/../g), (byte) => parseInt(byte, 16));
  if (!crypto.subtle.timingSafeEqual(actual, expected)) fail(401, "Owner key required.");
  return row.digest;
}

function summary(db, now) {
  return db
    .prepare(
      `SELECT season,started,
       (SELECT count(*) FROM players) AS pilots,
       (SELECT count(DISTINCT pilot) FROM sessions WHERE seen>? AND expires>?) AS online,
       (SELECT count(*) FROM world w, json_each(w.data,'$.planets')) AS planets,
       (SELECT count(DISTINCT sector.value) FROM players p, json_each(p.ship,'$.mapped') sector) AS mapped,
       (SELECT json_group_array(json_object('season',season,'ended',ended,'pilots',pilots))
          FROM (SELECT season,ended,pilots FROM season_archive ORDER BY season DESC)) AS archives
     FROM control WHERE id=1`,
    )
    .bind(now - 75000, now);
}

async function reset(db, digest, body, now) {
  const season = body?.season;
  if (!Number.isSafeInteger(season) || season < 1 || body.confirm !== "RESET " + season)
    fail(400, "Enter RESET followed by the current season number.");

  // A D1 batch is one transaction. The insert is conditional on both the
  // season and the authorized digest still being current. All later writes
  // require this particular request's archive marker, so a replay is a no-op.
  const marker = crypto.randomUUID();
  const owns = "EXISTS (SELECT 1 FROM season_archive WHERE season=? AND reset_id=?)";
  const fresh = JSON.stringify({ ...newWorld(), dockSeed: crypto.getRandomValues(new Uint32Array(1))[0] });
  const result = await db.batch([
    db
      .prepare(
        `INSERT INTO season_archive(season,started,ended,pilots,world,reset_id)
       SELECT season,started,?,(SELECT count(*) FROM players),
              coalesce((SELECT data FROM world WHERE id=1),?),?
       FROM control WHERE id=1 AND season=? AND digest=?`,
      )
      .bind(now, fresh, marker, season, digest),
    db
      .prepare(
        `INSERT INTO pilot_archive(season,pilot,name,ship,version)
       SELECT ?,id,name,ship,version FROM players WHERE ${owns}`,
      )
      .bind(season, season, marker),
    db
      .prepare(`UPDATE players SET ship=?,version=version+1 WHERE ${owns}`)
      .bind(JSON.stringify(newPlayer()), season, marker),
    db
      .prepare(
        `INSERT INTO world(id,data,revision) SELECT 1,?,? WHERE ${owns}
       ON CONFLICT(id) DO UPDATE SET data=excluded.data, revision=excluded.revision`,
      )
      .bind(fresh, crypto.randomUUID(), season, marker),
    db
      .prepare(`UPDATE control SET season=season+1,started=? WHERE id=1 AND ${owns}`)
      .bind(now, season, marker),
    summary(db, now),
  ]);
  if (!result[0].meta.changes) fail(409, "The season changed. Refresh before resetting.");
  return result.at(-1).results[0];
}

export async function control(request, env, path, body) {
  const db = env.DB;
  const digest = await authorize(request, db);
  const now = Date.now();
  if (request.method === "POST" && path === "/control/recovery") return ownerRecovery(db, digest, body);
  let row;
  if (request.method === "GET" && path === "/control") {
    row = await summary(db, now).first();
  } else if (request.method === "POST" && path === "/control/reset") {
    row = await reset(db, digest, body, now);
  } else {
    fail(404, "Unknown control route.");
  }
  return { ...row, archives: JSON.parse(row.archives) };
}
