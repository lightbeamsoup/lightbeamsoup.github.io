import { control } from "./control.js";
import { apply, newPlayer, newWorld, view } from "../starhaul/game.js";

const SITES = new Set(["https://www.joshcodes.ai", "https://joshcodes.ai"]);
const SESSION_MS = 30 * 86400000;
const ONLINE_MS = 75000;
const MAX_BYTES = 4096;
const encode = (text) => new TextEncoder().encode(text);
const base64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const random = (size) => base64(crypto.getRandomValues(new Uint8Array(size)));
const digest = async (token) => base64(await crypto.subtle.digest("SHA-256", encode(token)));

class GameError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJson(request) {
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
    if (size > MAX_BYTES) {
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

// Use native HMAC verification with a non-extractable, password-derived key.
// 100,000 iterations is the per-call PBKDF2 limit in Workers.
const checkText = encode("starhaul-v1");
async function passwordKey(password, salt) {
  const key = await crypto.subtle.importKey("raw", encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 100000, salt: encode(salt) },
    key,
    { name: "HMAC", hash: "SHA-256", length: 256 },
    false,
    ["sign", "verify"],
  );
}

async function authenticate(env, request, register) {
  const { DB } = env;
  const body = await readJson(request);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!/^[A-Za-z0-9_-]{3,16}$/.test(name))
    throw new GameError(400, "Use 3–16 letters, numbers, dashes or underscores for your callsign.");
  const { password } = body;
  if (typeof password !== "string" || password.length < 8 || password.length > 128)
    throw new GameError(400, "Use a password of 8–128 characters.");

  let pilot;
  if (register) {
    const salt = random(16);
    const key = await passwordKey(password, salt);
    const verifier = base64(await crypto.subtle.sign("HMAC", key, checkText));
    pilot = await DB.prepare(
      "INSERT INTO players(name,salt,verifier,ship) VALUES(?,?,?,?) ON CONFLICT(name) DO NOTHING RETURNING id",
    )
      .bind(name, salt, verifier, JSON.stringify(newPlayer()))
      .first();
    if (!pilot) throw new GameError(409, "That callsign is taken.");
  } else {
    await limit(env.AUTH_LIMIT, "name:" + name.toLowerCase());
    pilot = await DB.prepare("SELECT id,salt,verifier FROM players WHERE name=?").bind(name).first();
    const key = await passwordKey(password, pilot?.salt ?? random(16));
    const expected = Uint8Array.from(atob(pilot?.verifier ?? random(32)), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify("HMAC", key, expected, checkText);
    if (!valid || !pilot) throw new GameError(401, "Incorrect callsign or password.");
  }

  const now = Date.now();
  const token = random(32);
  const hash = await digest(token);
  await DB.batch([
    DB.prepare("INSERT OR IGNORE INTO world(id,data,revision) VALUES(1,?,?)").bind(
      JSON.stringify(newWorld()),
      crypto.randomUUID(),
    ),
    DB.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),
    DB.prepare("INSERT INTO sessions(digest,pilot,expires,seen) VALUES(?,?,?,?)").bind(
      hash,
      pilot.id,
      now + SESSION_MS,
      now,
    ),
  ]);
  return { token, ...(await state(DB, hash)) };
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
  const [, current, online, ranks, parked, roster] = await db.batch([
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
    db.prepare(`SELECT p.name,p.sector FROM world w, json_each(w.data,'$.careers') c
      JOIN players p ON p.name=substr(c.key,2) WHERE w.id=1 AND json_extract(c.value,'$.bounty')>0`),
    db.prepare("SELECT name FROM players ORDER BY name LIMIT 200"),
  ]);
  const { ship, data, name, version, season } = requirePilot(current.results[0]);
  const snapshotView = view(JSON.parse(ship), JSON.parse(data), now, name);
  snapshotView.social.pilots = roster.results.map((r) => r.name);
  const locations = new Map(parked.results.map((p) => [p.name, p.sector]));
  for (const entry of snapshotView.wanted) entry.sector = locations.get(entry.name);
  return {
    ...snapshotView,
    season,
    name,
    version,
    online: online.results,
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
  try {
    apply(player, world, action, now, current.name);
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
  if (path === "/control" || path === "/control/reset") {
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
  if (method === "POST" && (path === "/register" || path === "/login")) {
    await limit(env.AUTH_LIMIT, "ip:" + ip);
    return authenticate(env, request, path === "/register");
  }
  if (path === "/state" ? method !== "GET" : method !== "POST" || !["/action", "/logout"].includes(path))
    throw new GameError(404, "Unknown route.");

  const token = headers.get("Authorization")?.match(/^Bearer ([A-Za-z0-9+/]{43}=)$/)?.[1];
  if (!token) throw new GameError(401, "Sign in to play.");
  const hash = await digest(token);
  if (path === "/state") return state(env.DB, hash);
  await limit(env.WRITE_LIMIT, "ip:" + ip);
  if (path === "/logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE digest=?").bind(hash).run();
    return {};
  }
  return act(env.DB, hash, await readJson(request));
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
