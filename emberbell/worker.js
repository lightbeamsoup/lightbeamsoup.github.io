// Emberbell's private API. Deploy as a module Worker with its own DB binding.
import { create, settle, act } from "./game.js";

const sites = new Set(["https://www.joshcodes.ai", "https://joshcodes.ai"]);
const utf8 = new TextEncoder();
const day = 86400000;
const expired = "Sign in again to continue.";
const conflict = "Your shop changed in another tab or a new day began. Refresh and try again.";

class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => encode(await crypto.subtle.digest("SHA-256", utf8.encode(value)));

// D1 has a 2 MB row limit. Keep ordinary saves readable and compress larger
// chronicles so the active state and both recovery points can coexist.
async function pack(state) {
  const json = JSON.stringify(state);
  if (json.length < 128000) return json;
  const stream = new Response(json).body.pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let save = "gzip:";
  // Keep intermediate strings small and split on base64 block boundaries.
  for (let i = 0; i < bytes.length; i += 24576) save += encode(bytes.subarray(i, i + 24576));
  return save;
}

async function unpack(save) {
  if (!save.startsWith("gzip:")) return JSON.parse(save);
  const bytes = Uint8Array.from(atob(save.slice(5)), c => c.charCodeAt(0));
  const stream = new Response(bytes).body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json();
}

async function verifier(password, salt, expected) {
  // Workers caps PBKDF2 at 100,000 iterations per call. Use a unique random
  // salt per credential and WebCrypto verification for constant-time comparison.
  const key = await crypto.subtle.importKey("raw", utf8.encode(password), "PBKDF2", false, ["deriveKey"]);
  const derived = await crypto.subtle.deriveKey(
    {name: "PBKDF2", salt: utf8.encode(salt), iterations: 100000, hash: "SHA-256"},
    key, {name: "HMAC", hash: "SHA-256", length: 256}, false, ["sign", "verify"]
  );
  const label = utf8.encode("Emberbell account v1");
  if (!expected) return encode(await crypto.subtle.sign("HMAC", derived, label));
  const bytes = Uint8Array.from(atob(expected), c => c.charCodeAt(0));
  return crypto.subtle.verify("HMAC", derived, bytes, label);
}

async function bodyOf(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type") || "")) {
    throw new Problem(415, "Send a JSON request.");
  }
  const buffer = new Uint8Array(8192);
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body) {
      if (size + chunk.length > buffer.length) throw new Problem(413, "Request too large.");
      buffer.set(chunk, size);
      size += chunk.length;
    }
  }
  try {
    const body = JSON.parse(new TextDecoder().decode(buffer.subarray(0, size)), (k,v) => {
      if (["__proto__", "constructor", "prototype"].includes(k)) throw new Error();
      return v;
    });
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {}
  throw new Problem(400, "Invalid request.");
}

async function limit(db, key, max, now) {
  const row = await db.prepare(`
    INSERT INTO limits (bucket,attempts,expires) VALUES (?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET
      attempts=CASE WHEN limits.expires <= ? THEN 1 ELSE limits.attempts+1 END,
      expires=CASE WHEN limits.expires <= ? THEN excluded.expires ELSE limits.expires END
    RETURNING attempts
  `).bind(await digest(key), now + 600000, now, now).first();
  if (row.attempts > max) throw new Problem(429, "Too many attempts. Try again in ten minutes.");
}

const fields = "p.id,p.name,p.save,p.revision,p.last_request,p.last_message";
async function session(db, hash, now) {
  const player = await db.prepare(`SELECT ${fields} FROM sessions s JOIN players p ON p.id=s.player
    WHERE s.digest=? AND s.expires>?`).bind(hash, now).first();
  if (!player) throw new Problem(401, expired);
  return player;
}

async function play(db, player, now, input, sessionHash) {
  const state = await unpack(player.save);
  const dawn = settle(state, now);
  let message = null;
  if (input && !dawn) {
    const {requestId, action, revision} = input;
    if (typeof requestId !== "string" || !/^[\w-]{8,80}$/.test(requestId) ||
        !Number.isSafeInteger(revision) || typeof action?.type !== "string") {
      throw new Problem(400, "Invalid action.");
    }
    if (player.last_request === requestId && revision + 1 === player.revision) {
      return {state, revision: player.revision, name: player.name, now, message: player.last_message};
    }
    if (revision !== player.revision || player.last_request === requestId) throw new Problem(409, conflict);
    try {
      message = act(state, action, now) || "";
    } catch (error) {
      throw new Problem(400, error instanceof TypeError ? "Invalid action." : error.message);
    }
  }
  if (dawn || input) {
    // Atomic compare-and-swap; also retain two recovery points for the operator.
    const result = await db.prepare(`
      UPDATE players SET previous_save=save, last_dawn_save=CASE WHEN ? THEN save ELSE last_dawn_save END,
        save=?, revision=revision+1, updated=?, last_request=?, last_message=?
      WHERE id=? AND revision=? AND (? IS NULL OR EXISTS
        (SELECT 1 FROM sessions WHERE digest=? AND player=players.id AND expires>?))
    `).bind(dawn ? 1 : 0, await pack(state), now, dawn ? null : input.requestId, message,
      player.id, player.revision, sessionHash, sessionHash, now).run();
    if (result.meta.changes !== 1 || (dawn && input)) throw new Problem(409, conflict);
    player.revision++;
  }
  return {state, revision: player.revision, name: player.name, now, message};
}

async function handle(request, db) {
  if (request.method !== "POST") throw new Problem(405, "POST required.");
  const path = new URL(request.url).pathname;
  const now = Date.now();
  const body = await bodyOf(request);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const issue = async (token, player, expires) => db.prepare(
    "INSERT INTO sessions (digest,player,expires) VALUES (?,?,?)"
  ).bind(await digest(token), player, expires);

  if (path === "/guest") {
    await limit(db, "guest:" + ip, 18, now);
    const token = random(), id = crypto.randomUUID(), state = create(now);
    await db.batch([
      db.prepare("INSERT INTO players (id,save,updated) VALUES (?,?,?)").bind(id, JSON.stringify(state), now),
      await issue(token, id, now + 3650 * day),
      db.prepare("DELETE FROM limits WHERE expires<=?").bind(now),
      db.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),
    ]);
    return {token, state, name: null, revision: 0, now};
  }

  let hash = null, player;
  if (path !== "/login") {
    const raw = request.headers.get("Authorization")?.match(/^Bearer (\S{44})$/i)?.[1];
    if (!raw) throw new Problem(401, expired);
    hash = await digest(raw);
    if (path === "/logout") {
      await db.prepare("DELETE FROM sessions WHERE digest=?").bind(hash).run();
      return {ok: true};
    }
    player = await session(db, hash, now);
    if (path === "/state") return play(db, player, now, null, hash);
    if (path === "/act") return play(db, player, now, body, hash);
    if (path !== "/register") throw new Problem(404, "Unknown route.");
    if (player.name) throw new Problem(409, "Your shop already has an account.");
  }

  const {name, password} = body;
  if (typeof name !== "string" || !/^[A-Za-z0-9_-]{3,20}$/.test(name))
    throw new Problem(400, "Use 3–20 letters, digits, underscores or hyphens.");
  if (typeof password !== "string" || password.length < 10 || password.length > 128)
    throw new Problem(400, "Use a password of 10–128 characters.");
  await limit(db, "auth:" + ip, 30, now);
  const token = random();
  if (path === "/register") {
    const salt = random(), proof = await verifier(password, salt);
    // Rotate the guest token in the same transaction as claiming this shop.
    const result = await db.batch([
      db.prepare(`UPDATE OR IGNORE players SET name=?,salt=?,verifier=?
        WHERE id=? AND name IS NULL AND EXISTS
          (SELECT 1 FROM sessions WHERE digest=? AND player=players.id AND expires>?)`)
        .bind(name, salt, proof, player.id, hash, now),
      db.prepare(`UPDATE sessions SET digest=?,expires=?
        WHERE digest=? AND player=? AND EXISTS (SELECT 1 FROM players WHERE id=? AND salt=?)`)
        .bind(await digest(token), now + 120 * day, hash, player.id, player.id, salt),
    ]);
    if (result[0].meta.changes !== 1) throw new Problem(409, "Name unavailable or shop already linked.");
    player = await session(db, await digest(token), now);
  } else {
    await limit(db, "name:" + name.toLowerCase(), 12, now);
    player = await db.prepare(`SELECT ${fields},p.salt,p.verifier FROM players p WHERE name=?`).bind(name).first();
    const valid = await verifier(password, player?.salt || random(), player?.verifier || random());
    if (!valid || !player) throw new Problem(401, "Incorrect shop name or password.");
    await (await issue(token, player.id, now + 120 * day)).run();
  }
  return {...await play(db, player, now, null, await digest(token)), token};
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const headers = {"Cache-Control":"no-store", Vary:"Origin", "X-Content-Type-Options":"nosniff"};
    if (origin && !sites.has(origin)) return Response.json({error:"Origin refused."}, {status:403, headers});
    if (origin) headers["Access-Control-Allow-Origin"] = origin;
    if (request.method === "OPTIONS") {
      return new Response(null, {status:204, headers:{
        ...headers, "Access-Control-Allow-Headers":"Authorization, Content-Type",
        "Access-Control-Allow-Methods":"POST, OPTIONS", "Access-Control-Max-Age":"86400",
      }});
    }
    try {
      return Response.json(await handle(request, env.DB), {headers});
    } catch (error) {
      const known = error instanceof Problem;
      if (!known) console.error({event:"emberbell-api-error", type:error.name});
      return Response.json({error:known ? error.message : "Could not sync your shop. Try again."},
        {status:known ? error.status : 500, headers});
    }
  }
};
