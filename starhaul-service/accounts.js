import { newPlayer, newWorld } from "../starhaul/game.js";

const SESSION_MS = 30 * 86400000;
const encode = (text) => new TextEncoder().encode(text);
const base64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const random = (size) => base64(crypto.getRandomValues(new Uint8Array(size)));
export const digest = async (token) => base64(await crypto.subtle.digest("SHA-256", encode(token)));

export class GameError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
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

export function callsign(input) {
  const name = typeof input === "string" ? input.trim() : "";
  if (!/^[A-Za-z0-9_-]{3,16}$/.test(name))
    throw new GameError(400, "Use 3–16 letters, numbers, dashes or underscores for your callsign.");
  return name;
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 128)
    throw new GameError(400, "Use a password of 8–128 characters.");
}

async function credentials(password) {
  validatePassword(password);
  const salt = random(16);
  const key = await passwordKey(password, salt);
  const verifier = base64(await crypto.subtle.sign("HMAC", key, checkText));
  return { salt, verifier };
}

async function checkPassword(password, pilot) {
  validatePassword(password);
  const key = await passwordKey(password, pilot?.salt ?? random(16));
  const expected = Uint8Array.from(atob(pilot?.verifier ?? random(32)), (c) => c.charCodeAt(0));
  const valid = await crypto.subtle.verify("HMAC", key, expected, checkText);
  if (!valid || !pilot) throw new GameError(401, "Incorrect callsign or password.");
}

// 24 independent base32 characters (120 random bits), grouped for transcription.
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (n) => alphabet[n & 31])
    .join("")
    .match(/.{4}/g)
    .join("-");
}
const codeDigest = (code) => digest("starhaul-recovery-v1:" + code.replace(/[-\s]/g, "").toUpperCase());
async function backups() {
  const backupCodes = Array.from({ length: 5 }, makeCode);
  const hashes = JSON.stringify(await Promise.all(backupCodes.map(codeDigest)));
  return { backupCodes, hashes };
}

// All follow-up statements in a batch repeat the same authorization condition.
// Registration and recovery use the newly generated verifier as a transaction
// marker. It cannot match if the initial insert or update did not succeed.
function saveBackups(db, hashes, condition, ...bindings) {
  return db
    .prepare(
      `INSERT INTO recovery_codes(pilot,kind,digest)
    SELECT p.id,'backup',codes.value FROM players p, json_each(?) codes WHERE ${condition}`,
    )
    .bind(hashes, ...bindings);
}

const sameLogin = "p.name=? AND p.verifier=?";

export async function authenticate(db, name, password, register) {
  const statements = [];
  let verifier, codes;
  if (register) {
    const fresh = await credentials(password);
    verifier = fresh.verifier;
    codes = await backups();
    statements.push(
      db
        .prepare("INSERT INTO players(name,salt,verifier,ship) VALUES(?,?,?,?) ON CONFLICT(name) DO NOTHING")
        .bind(name, fresh.salt, verifier, JSON.stringify(newPlayer())),
      saveBackups(db, codes.hashes, sameLogin, name, verifier),
    );
  } else {
    const pilot = await db.prepare("SELECT salt,verifier FROM players WHERE name=?").bind(name).first();
    await checkPassword(password, pilot);
    verifier = pilot.verifier;
  }
  const token = random(32);
  const hash = await digest(token);
  const now = Date.now();
  const result = await db.batch([
    ...statements,
    db
      .prepare("INSERT OR IGNORE INTO world(id,data,revision) VALUES(1,?,?)")
      .bind(JSON.stringify(newWorld()), crypto.randomUUID()),
    db.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),
    // A login already checking the old password must not recreate a session after a reset.
    db
      .prepare(
        `INSERT INTO sessions(digest,pilot,expires,seen)
      SELECT ?,p.id,?,? FROM players p WHERE ${sameLogin}`,
      )
      .bind(hash, now + SESSION_MS, now, name, verifier),
  ]);
  if (register && !result[0].meta.changes) throw new GameError(409, "That callsign is taken.");
  if (!result.at(-1).meta.changes) throw new GameError(401, "Sign in again with your current password.");
  return register ? { token, hash, backupCodes: codes.backupCodes } : { token, hash };
}

// A session alone is insufficient to create new recovery credentials.
export async function replaceCodes(db, session, password, rateLimit) {
  const pilot = await db
    .prepare(
      `SELECT p.id,p.name,p.salt,p.verifier FROM players p
    JOIN sessions s ON s.pilot=p.id WHERE s.digest=? AND s.expires>?`,
    )
    .bind(session, Date.now())
    .first();
  if (!pilot) throw new GameError(401, "Sign in to play.");
  await rateLimit(pilot.name);
  await checkPassword(password, pilot);
  const { backupCodes, hashes } = await backups();
  const valid = `p.id=? AND p.verifier=? AND EXISTS (SELECT 1 FROM sessions
    WHERE pilot=p.id AND digest=? AND expires>?)`;
  const args = [pilot.id, pilot.verifier, session, Date.now()];
  const [, saved] = await db.batch([
    db
      .prepare(
        `DELETE FROM recovery_codes WHERE kind='backup' AND pilot IN
      (SELECT p.id FROM players p WHERE ${valid})`,
      )
      .bind(...args),
    saveBackups(db, hashes, valid, ...args),
  ]);
  if (!saved.meta.changes) throw new GameError(401, "Please log in again.");
  return { name: pilot.name, backupCodes };
}

export async function ownerRecovery(db, ownerDigest, body) {
  const name = callsign(body?.name);
  if (body.verified !== true || !["issue", "revoke"].includes(body.op))
    throw new GameError(400, "Verify the pilot before managing recovery.");
  const owner = "SELECT p.id,p.name FROM players p,control c WHERE p.name=? AND c.id=1 AND c.digest=?";
  const issue = body.op === "issue";
  const code = issue ? makeCode() : null;
  const expires = Date.now() + 15 * 60_000;
  const commands = [
    db.prepare(owner).bind(name, ownerDigest),
    db
      .prepare(`DELETE FROM recovery_codes WHERE kind='owner' AND pilot IN (SELECT id FROM (${owner}))`)
      .bind(name, ownerDigest),
  ];
  if (issue)
    commands.push(
      db
        .prepare(
          `INSERT INTO recovery_codes(pilot,kind,digest,expires)
    SELECT id,'owner',?,? FROM (${owner})`,
        )
        .bind(await codeDigest(code), expires, name, ownerDigest),
    );
  const [lookup] = await db.batch(commands);
  const pilot = lookup.results[0];
  if (!pilot) throw new GameError(404, "Check the callsign and owner access.");
  return issue ? { name: pilot.name, code, expires } : { name: pilot.name, revoked: true };
}

export async function recover(db, name, { code, password }) {
  if (typeof code !== "string" || !code.trim() || code.length > 80)
    throw new GameError(400, "Enter a recovery code.");
  const hash = await codeDigest(code);
  const { salt, verifier } = await credentials(password);
  const { backupCodes, hashes } = await backups();
  const activePilot = `SELECT p.id FROM players p WHERE ${sameLogin}`;
  const [updated, , , , lookup] = await db.batch([
    db
      .prepare(
        `UPDATE players SET salt=?,verifier=? WHERE name=? AND EXISTS (
      SELECT 1 FROM recovery_codes WHERE pilot=players.id AND digest=? AND (expires IS NULL OR expires>?)
    )`,
      )
      .bind(salt, verifier, name, hash, Date.now()),
    db.prepare(`DELETE FROM sessions WHERE pilot IN (${activePilot})`).bind(name, verifier),
    db.prepare(`DELETE FROM recovery_codes WHERE pilot IN (${activePilot})`).bind(name, verifier),
    saveBackups(db, hashes, sameLogin, name, verifier),
    db.prepare(`SELECT p.name FROM players p WHERE ${sameLogin}`).bind(name, verifier),
  ]);
  if (!updated.meta.changes)
    throw new GameError(401, "Incorrect callsign or invalid or expired recovery code.");
  return { name: lookup.results[0].name, backupCodes };
}
