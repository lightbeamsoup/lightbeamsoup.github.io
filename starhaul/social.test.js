import test from "node:test";
import assert from "node:assert/strict";
import { socialAction, socialView, friendly, updateChart } from "./social.js";

function galaxy() {
  const world = {};
  const pilots = new Map();
  let now = 1_800_000_000_000;
  function ship(name) {
    if (!pilots.has(name)) pilots.set(name, { mapped: [1, 2, 3], visited: [1], credits: 150 });
    return pilots.get(name);
  }
  const view = (name) => socialView(ship(name), world, now, name);
  function act(pilot, op, data = {}) {
    const action = { type: "social", op, corp: view(pilot).corp?.id, ...data };
    return socialAction(ship(pilot), world, action, now, pilot);
  }
  function fail(pilot, op, data) {
    const before = structuredClone([ship(pilot), world]);
    assert.throws(() => act(pilot, op, data));
    assert.deepEqual([ship(pilot), world], before);
  }
  function found(leader, member) {
    act(leader, "create", { name: leader + " Ventures" });
    const id = view(leader).corp.id;
    if (member) {
      act(leader, "invite", { target: member });
      act(member, "accept", { target: id });
    }
    return id;
  }
  function ally(a, b) {
    act(a, "ally", { target: view(b).corp.id });
    act(b, "approve", { target: view(a).corp.id });
  }
  function post(pilot, channel, text, extra = {}) {
    now += 3000;
    act(pilot, "post", { channel, text, ...extra });
    return view(pilot).messages[0];
  }
  return { world, ship, act, fail, view, found, ally, post };
}

test("joining requires a real invitation, one corporation per pilot and explicit leadership transfer", () => {
  const { act, view, fail, found } = galaxy();
  for (const name of ["Hi", "<script>", "-Stars", "A".repeat(25), {}]) fail("Nova", "create", { name });
  const id = found("Nova");
  fail("Comet", "create", { name: " nova  VENTURES " });
  const other = found("Sol");
  fail("Vega", "accept", { target: id });
  act("Nova", "invite", { target: "Vega" });
  act("Vega", "decline", { target: id });
  fail("Vega", "accept", { target: id });
  act("Nova", "invite", { target: "Vega" });
  act("Sol", "invite", { target: "Vega" });
  assert.deepEqual(view("Vega").invites, [id, other]);
  act("Vega", "accept", { target: id });
  assert.deepEqual(view("Sol").invited, []);
  fail("Vega", "accept", { target: other });
  fail("Vega", "create", { name: "Pretenders" });
  fail("Vega", "kick", { target: "Nova", leader: "Vega" });
  fail("Nova", "leave");
  fail("Nova", "transfer", { target: "Sol" });
  act("Nova", "transfer", { target: "Vega" });
  fail("Nova", "disband");
  act("Vega", "kick", { target: "Nova" });
  assert.equal(view("Nova").corp, null);
  act("Vega", "disband");
  const replacement = found("Vega");
  assert.notEqual(replacement, id);
  fail("Vega", "disband", { corp: id });
  fail("Vega", "post", { corp: id, channel: "corp", text: "Stale draft" });
});

test("alliances require both leaders, apply only to direct partners and end bilaterally", () => {
  const { world, act, view, fail, found, ally } = galaxy();
  const a = found("Sol", "Ray");
  const b = found("Luna", "Ash");
  const c = found("Star");
  assert.ok(!friendly(world, "Ray", "Ray"));
  assert.ok(friendly(world, "Ray", "Sol"));
  fail("Ray", "ally", { target: b });
  fail("Sol", "approve", { target: b });
  act("Sol", "ally", { target: b });
  assert.deepEqual(view("Luna").incoming, [a]);
  assert.deepEqual(view("Ash").incoming, []);
  assert.ok(!friendly(world, "Ray", "Ash"));
  fail("Ash", "approve", { target: a });
  fail("Luna", "ally", { target: a });
  act("Luna", "reject", { target: a });
  assert.deepEqual(view("Sol").outgoing, []);
  ally("Sol", "Luna");
  ally("Luna", "Star");
  assert.ok(friendly(world, "Ash", "Ray"));
  assert.ok(friendly(world, "Ray", "Ash"));
  assert.ok(!friendly(world, "Ray", "Star"));
  act("Sol", "revoke", { target: b });
  assert.ok(!friendly(world, "Ash", "Ray"));
  assert.deepEqual(view("Luna").corp.allies, [c]);
  act("Sol", "ally", { target: b });
  act("Luna", "disband");
  assert.deepEqual(view("Sol").outgoing, []);
  assert.deepEqual(view("Star").corp.allies, []);
  assert.equal(view("Ash").corp, null);
});

test("opted-in charts share 1,024 sectors without rewards, transitive copies or permanent access", () => {
  const { world, act, view, ship, found, ally } = galaxy();
  found("Sol", "__proto__");
  found("Luna");
  found("Star");
  ally("Sol", "Luna");
  ally("Luna", "Star");
  const pilot = ship("__proto__");
  pilot.mapped = Array.from({ length: 1023 }, (_, i) => i + 1);
  const old = structuredClone(ship("Luna"));
  updateChart(pilot, world, "__proto__");
  assert.deepEqual(view("Luna").shared, []);
  act("__proto__", "share", { enabled: true, mapped: [1024] });
  assert.equal(view("Luna").shared.length, 1020);
  assert.ok(!view("Sol").shared.includes(1024));
  pilot.mapped.push(1024);
  updateChart(pilot, world, "__proto__");
  assert.equal(view("Luna").shared.at(-1), 1024);
  assert.equal(view("Sol").shared.length, 1021);
  assert.deepEqual(ship("Luna"), old);
  act("Luna", "share", { enabled: true });
  assert.deepEqual(view("Star").shared, []);
  assert.deepEqual(view("__proto__").shared, []);
  act("__proto__", "share", { enabled: false });
  assert.deepEqual(view("Luna").shared, []);
  act("__proto__", "share", { enabled: true });
  act("Sol", "kick", { target: "__proto__" });
  assert.equal(view("__proto__").sharing, false);
  assert.deepEqual(view("Sol").shared, []);
});

test("corporate and bilateral boards, mail and replies stay within their actual audiences", () => {
  const { act, fail, view, found, ally, post } = galaxy();
  const a = found("Sol", "Ray"),
    b = found("Luna"),
    c = found("Star");
  ally("Sol", "Luna");
  ally("Sol", "Star");
  post("Sol", "public", "Open market");
  post("Ray", "corp", "Roster", { author: "Luna" });
  const alliance = post("Sol", "alliance", "Cargo", { to: b });
  assert.equal(view("Luna").messages[0].to, a);
  post("Luna", "alliance", "Got it", { to: a, reply: alliance.id });
  fail("Sol", "post", { channel: "alliance", text: "Forward", to: c, reply: alliance.id });
  const mail = post("Sol", "mail", "Orbit", { to: "Star", subject: "Private" });
  post("Sol", "mail", "Correction", { to: "Star", reply: mail.id });
  post("Star", "mail", "Copied", { to: "Sol", reply: mail.id });
  const messages = (name) => view(name).messages.map((m) => m.text);
  assert.deepEqual(messages("Star"), ["Copied", "Correction", "Orbit", "Open market"]);
  assert.deepEqual(messages("Luna"), ["Got it", "Cargo", "Open market"]);
  assert.deepEqual(messages("Ray"), ["Got it", "Cargo", "Roster", "Open market"]);
  assert.equal(view("Sol").messages.find((m) => m.text === "Roster").author, "Ray");
  assert.deepEqual(messages("Guest"), ["Open market"]);
  fail("Ray", "post", { channel: "mail", text: "Leaked", to: "Star", reply: mail.id });
  fail("Sol", "post", { channel: "mail", text: "Leaked", to: "Ray", reply: mail.id });
  fail("Sol", "post", { channel: "public", text: "Leaked", reply: mail.id });
  act("Ray", "leave");
  assert.deepEqual(messages("Ray"), ["Open market"]);
  act("Sol", "revoke", { target: b });
  assert.deepEqual(messages("Luna"), ["Open market"]);
  fail("Luna", "post", { channel: "alliance", text: "Stale", to: a });
  ally("Sol", "Luna");
  assert.deepEqual(messages("Luna"), ["Open market"]);
  act("Sol", "disband");
  assert.deepEqual(messages("Sol"), messages("Star"));
});

test("board text and rate limits are enforced without logging message content", () => {
  const { act, fail, post, view } = galaxy();
  for (const text of ["", "  ", {}, "<img>", "a\u0000b", "x".repeat(2001)])
    fail("Nova", "post", { channel: "public", text });
  fail("Nova", "post", { channel: "public", text: "Hi", subject: "a".repeat(101) });
  fail("Nova", "post", { channel: "public", text: "Hi", to: "Vega" });
  fail("Nova", "post", { channel: "mail", text: "Hi", to: "nova" });
  const log = act("Nova", "post", {
    channel: "mail",
    to: "Vega",
    text: "distinct message",
    subject: "hidden subject",
  });
  assert.doesNotMatch(log, /distinct|hidden|Vega/);
  fail("Nova", "post", { channel: "public", text: "Too fast" });
  for (let i = 1; i <= 201; i++) post("Nova", "public", "Log " + i);
  const board = view("Nova").messages;
  assert.equal(board.length, 200);
  assert.equal(board[0].text, "Log 201");
  assert.equal(board.at(-1).text, "Log 2");
});

test("invitations and membership stop at the group limit", () => {
  const { act, fail, view, found } = galaxy();
  const id = found("Nova");
  for (let i = 0; i < 16; i++) act("Nova", "invite", { target: "Crew-" + i });
  fail("Nova", "invite", { target: "Spare" });
  act("Nova", "uninvite", { target: "Crew-15" });
  act("Nova", "invite", { target: "Spare" });
  for (let i = 0; i < 15; i++) act("Crew-" + i, "accept", { target: id });
  fail("Spare", "accept", { target: id });
  assert.equal(view("Nova").corp.members.length, 16);
});
