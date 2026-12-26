import { versionRank } from "../starhaul/version.js";
import { control } from "./control.js";
import { apply, view } from "../starhaul/game.js";
import { GameError, digest, callsign, authenticate, recover, replaceCodes } from "./accounts.js";

const SITES = new Set(["https://www.joshcodes.ai", "https://joshcodes.ai"]);
const ONLINE_MS = 75000;
const MAX_BYTES = 4096;
async function readJson(request, maxBytes = MAX_BYTES) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json")
    throw new GameError(415, "Expected a JSON request.");
  const reader = request.body?.getReader();
  if (!reader) throw new GameError(400, "Missing request body.");
  const decoder = new TextDecoder();
  let size = 0,
    raw = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      void reader.cancel();
      throw new GameError(413, "Request too large.");
    }
    raw += decoder.decode(value, { stream: true });
  }
  try {
    const body = JSON.parse(raw + decoder.decode());
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {}
  throw new GameError(400, "Invalid JSON request.");
}

async function limit(binding, key) {
  const { success } = await binding.limit({ key });
  if (!success) throw new GameError(429, "Too many requests. Try again in a minute.");
}

const snapshot = (db, hash, now) =>
  db
    .prepare(
      `SELECT p.id,p.name,p.ship,p.version,w.data,w.revision,(SELECT season FROM control WHERE id=1) AS season
   FROM sessions s JOIN players p ON p.id=s.pilot JOIN world w ON w.id=1
   WHERE s.digest=? AND s.expires>?`,
    )
    .bind(hash, now);

function requirePilot(row) {
  if (!row) throw new GameError(401, "Sign in to play.");
  return row;
}

async function state(db, hash) {
  const now = Date.now();
  // Keep heartbeats separate from the save file and avoid a write on every poll.
  const [, current, online, ranks, directory] = await db.batch([
    db
      .prepare("UPDATE sessions SET seen=? WHERE digest=? AND expires>? AND seen<=?")
      .bind(now, hash, now, now - 20000),
    snapshot(db, hash, now),
    db
      .prepare(
        `SELECT DISTINCT p.name,p.sector FROM sessions s JOIN players p ON p.id=s.pilot
       WHERE s.seen>? AND s.expires>? ORDER BY p.name`,
      )
      .bind(now - ONLINE_MS, now),
    db.prepare("SELECT name,credits,mapped FROM players ORDER BY credits DESC,id LIMIT 25"),
    // Only local and active owner feeds expose current coordinates. Other
    // sectors rely on stored personal and shared reports.
    db.prepare("SELECT name,sector,json_extract(ship,'$.intel') AS intel FROM players ORDER BY name"),
  ]);
  const { ship, data, name, version, season } = requirePilot(current.results[0]);
  const player = JSON.parse(ship);
  const snapshotView = view(player, JSON.parse(data), now, name, directory.results);
  snapshotView.social.pilots = directory.results.slice(0, 200).map((r) => r.name);
  return {
    ...snapshotView,
    season,
    name,
    version,
    online: online.results.map((row) => (row.sector === player.sector ? row : { name: row.name })),
    ranks: ranks.results,
  };
}

async function act(db, hash, body) {
  const { version, action } = body;
  if (
    !Number.isSafeInteger(version) ||
    version < 0 ||
    !action ||
    typeof action !== "object" ||
    Array.isArray(action)
  )
    throw new GameError(400, "Invalid action.");
  const stale = new GameError(409, "The game changed. Refresh and try again.");
  const now = Date.now();
  const current = requirePilot(await snapshot(db, hash, now).first());
  if (version !== current.version) throw stale;
  const player = JSON.parse(current.ship);
  const world = JSON.parse(current.data);
  if (action.type === "found" && world.genesisSeed === undefined)
    world.genesisSeed = crypto.getRandomValues(new Uint32Array(1))[0];
  if (action.type === "social") {
    const field =
      action.op === "invite" ? "target" : action.op === "post" && action.channel === "mail" ? "to" : null;
    if (field) {
      const input = action[field];
      if (typeof input !== "string" || !/^[A-Za-z0-9_-]{3,16}$/.test(input.trim()))
        throw new GameError(400, "Enter a pilot callsign.");
      const recipient = await db.prepare("SELECT name FROM players WHERE name=?").bind(input.trim()).first();
      if (!recipient) throw new GameError(400, "No registered pilot has that callsign.");
      action[field] = recipient.name;
    }
  }
  const target = action.type === "hunt" ? action.target : null;
  if (action.type === "hunt" && (typeof target !== "string" || !/^[A-Za-z0-9_-]{3,16}$/.test(target)))
    throw new GameError(400, "Invalid target.");
  const pilots = await db
    .prepare("SELECT json_group_array(json_object('name',name,'sector',sector)) AS roster FROM players")
    .first();
  try {
    if (action.type === "acknowledge") {
      // Per-pilot confirmation, including during a hostile encounter. Keep the
      // ordinary revision check to serialize it with a concurrent reset.
      if (action.season !== current.season) throw Error("The season changed. Reload your ship.");
      // Legacy clients acknowledge only the season. A stale tab must
      // never undo a newer release already read on another device.
      if (action.update !== undefined) {
        const rank = versionRank(action.update);
        if (!rank) throw Error("Invalid update version.");
        if (rank > versionRank(player.updateSeen)) player.updateSeen = action.update;
      }
      player.briefed = current.season;
    } else apply(player, world, action, now, current.name, JSON.parse(pilots.roster));
  } catch (error) {
    throw new GameError(400, error.message);
  }

  // D1 batches are atomic. Only the transaction that won the world revision
  // check can write this pilot. A competing request changes neither row.
  const next = crypto.randomUUID();
  const [updated] = await db.batch([
    db
      .prepare(
        `UPDATE world SET data=?,revision=? WHERE id=1 AND revision=?
       AND EXISTS (SELECT 1 FROM players p JOIN sessions s ON p.id=s.pilot
                   WHERE p.id=? AND p.version=? AND s.digest=? AND s.expires>?)
       AND (? IS NULL OR EXISTS (SELECT 1 FROM players t
                   WHERE t.name=? COLLATE BINARY AND t.sector=?))`,
      )
      .bind(
        JSON.stringify(world),
        next,
        current.revision,
        current.id,
        version,
        hash,
        Date.now(),
        target,
        target,
        player.sector,
      ),
    db
      .prepare(
        `UPDATE players SET ship=?,version=version+1
       WHERE id=? AND EXISTS (SELECT 1 FROM world WHERE id=1 AND revision=?)`,
      )
      .bind(JSON.stringify(player), current.id, next),
  ]);
  if (!updated.meta.changes) throw stale;
  return state(db, hash);
}

async function route(request, env, path) {
  const { method, headers } = request;
  const ip = headers.get("CF-Connecting-IP") || "local";
  if (["/control", "/control/reset", "/control/recovery"].includes(path)) {
    await limit(env.AUTH_LIMIT, "owner:" + ip);
    const body = method === "POST" ? await readJson(request) : null;
    try {
      return await control(request, env, path, body);
    } catch (e) {
      if ([400, 401, 404, 409].includes(e.status)) throw new GameError(e.status, e.message);
      throw e;
    }
  }
  if (method === "GET" && path === "/health") {
    await env.DB.prepare("SELECT id FROM world LIMIT 1").first();
    return { ok: true };
  }
  // Old pages use different sector and combat rules. Pause gameplay while
  // deploying the new universe, leaving the owner console available.
  if (env.CLIENT_RELEASE && ["/state", "/action", "/login", "/register"].includes(path)) {
    if (new URL(request.url).searchParams.get("release") !== env.CLIENT_RELEASE)
      throw new GameError(409, "Starhaul has changed. Reload this page to join the new season.");
    if (
      env.LOCAL !== "true" &&
      (await env.DB.prepare("SELECT season FROM control WHERE id=1").first()).season < 2
    )
      throw new GameError(503, "Preparing the new galaxy. Try again in a moment.");
  }
  if (method === "POST" && ["/register", "/login", "/recover"].includes(path)) {
    await limit(env.AUTH_LIMIT, "ip:" + ip);
    const body = await readJson(request);
    const name = callsign(body.name);
    if (path !== "/register") await limit(env.AUTH_LIMIT, "name:" + name.toLowerCase());
    if (path === "/recover") return recover(env.DB, name, body);
    const { hash, ...login } = await authenticate(env.DB, name, body.password, path === "/register");
    return { ...login, ...(await state(env.DB, hash)) };
  }
  if (
    ["/state", "/history"].includes(path)
      ? method !== "GET"
      : method !== "POST" || !["/action", "/logout", "/backup-codes"].includes(path)
  )
    throw new GameError(404, "Unknown route.");

  const token = headers.get("Authorization")?.match(/^Bearer ([A-Za-z0-9+/]{43}=)$/)?.[1];
  if (!token) throw new GameError(401, "Sign in to play.");
  const hash = await digest(token);
  if (path === "/state") return state(env.DB, hash);
  if (path === "/history") {
    const db = env.DB;
    // Never serialize archived saves, charts, inventories, credentials or BBS mail.
    const [pilot, seasons, results] = await db.batch([
      db.prepare("SELECT pilot FROM sessions WHERE digest=? AND expires>?").bind(hash, Date.now()),
      db.prepare(`SELECT season, started, ended, pilots,
      (SELECT count(*) FROM json_each(a.world, '$.planets')) AS colonies,
      (SELECT count(*) FROM json_each(a.world, '$.outposts')) AS outposts
      FROM season_archive a ORDER BY season DESC LIMIT 12`),
      db.prepare(`SELECT season,name,json_extract(ship,'$.credits') AS credits,
      json_array_length(ship,'$.mapped') AS mapped FROM pilot_archive
      WHERE season IN (SELECT season FROM season_archive ORDER BY season DESC LIMIT 12)
      ORDER BY season DESC, credits DESC, name`),
    ]);
    requirePilot(pilot.results[0]);
    return {
      seasons: seasons.results.map((s) => ({
        ...s,
        standings: results.results.filter((p) => p.season === s.season),
      })),
    };
  }
  if (path === "/backup-codes") {
    await limit(env.AUTH_LIMIT, "ip:" + ip);
    const { password } = await readJson(request);
    return replaceCodes(env.DB, hash, password, (name) =>
      limit(env.AUTH_LIMIT, "name:" + name.toLowerCase()),
    );
  }
  await limit(env.WRITE_LIMIT, "ip:" + ip);
  if (path === "/logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE digest=?").bind(hash).run();
    return {};
  }
  return act(env.DB, hash, await readJson(request, 16384));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const path = new URL(request.url).pathname;
    const local = env.LOCAL === "true" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const headers = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
    };
    if (SITES.has(origin) || local) {
      headers["Access-Control-Allow-Origin"] = origin;
      headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
      headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
      headers["Access-Control-Max-Age"] = "3600";
    } else if (origin || path !== "/health" || request.method !== "GET") {
      return Response.json({ error: "Origin not permitted." }, { status: 403, headers });
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    try {
      return Response.json(await route(request, env, path), { headers });
    } catch (error) {
      if (error instanceof GameError)
        return Response.json({ error: error.message }, { status: error.status, headers });
      console.error("Starhaul service failure", path, error.name);
      return Response.json({ error: "Game service unavailable." }, { status: 500, headers });
    }
  },
};
