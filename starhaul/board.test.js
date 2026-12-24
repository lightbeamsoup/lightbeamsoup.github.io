import test from "node:test";
import assert from "node:assert/strict";
import { boardCommand, boardCommit, boardPanel, boardReset, boardSubmit, boardUnread } from "./board.js";
import { socialAction, socialView } from "./social.js";

function session() {
  boardReset();
  const world = {};
  let now = 100_000;
  function pilot(name) {
    const player = { mapped: name === "Nova" ? [1, 2] : [1] };
    const state = () => ({ name, version: 0, season: 1, social: socialView(player, world, now, name) });
    function render(action) {
      if (action) {
        socialAction(player, world, action, (now += 5000), name);
        boardCommit();
      }
      return boardPanel(state());
    }
    return {
      state,
      click: (cmd) => render(boardCommand("bbs-" + cmd, state())),
      submit: (id, values) =>
        render(
          boardSubmit(
            {
              id: "bbs-" + id,
              elements: { namedItem: (key) => ({ value: String(values[key] ?? "") }) },
            },
            state(),
          ),
        ),
    };
  }
  return [pilot("Nova"), pilot("Alex-5"), pilot("Sky")];
}

test("public threads, unread activity and a private reply to a hyphenated callsign", () => {
  const [nova, alex, sky] = session();
  alex.click("compose");
  alex.submit("post", { subject: "Scout report", text: "Sector 82 is clear." });
  assert.ok(boardUnread(nova.state()));
  assert.match(nova.click("open-1"), /Sector 82 is clear/);
  assert.ok(!boardUnread(nova.state()));
  assert.match(nova.click("mail-Alex-5"), /value="Alex-5"/);
  nova.submit("post", { target: "Alex-5", text: "Meet here." });
  assert.doesNotMatch(sky.click("tab-mail"), /Meet here/);
  assert.match(alex.click("tab-mail"), /From Nova/);
  alex.click("open-2");
  alex.click("reply-2");
  alex.submit("post", { text: "On my way." });
  assert.match(nova.click("tab-mail"), /1 reply/);
  assert.match(nova.click("open-2"), /On my way/);
  nova.click("reply-2");
  nova.submit("post", { text: "See you there." });
  assert.equal(alex.state().social.messages[0].to, "Alex-5");
  assert.doesNotMatch(boardPanel({}), /See you|Meet here|Scout report/);
});

test("leader tools, invitation, shared chart, bilateral board and confirmed revocation", () => {
  const [nova, alex, sky] = session();
  nova.click("tab-manage");
  nova.submit("create", { name: "Nova Freight" });
  nova.submit("invite", { corp: 1, target: "Alex-5" });
  assert.ok(boardUnread(alex.state()));
  alex.click("tab-manage");
  assert.doesNotMatch(alex.click("accept-1"), /Disband/);
  assert.ok(!boardUnread(alex.state()));
  nova.click("tab-manage");
  nova.click("share-on");
  assert.deepEqual(alex.state().social.shared, [2]);
  sky.click("tab-manage");
  sky.submit("create", { name: "Sky Patrol" });
  sky.click("ally-1");
  assert.match(nova.click("tab-manage"), /Request received/);
  nova.click("approve-2");
  nova.click("tab-alliance");
  assert.match(nova.click("compose"), /Sky Patrol/);
  nova.submit("post", { target: 2, text: "Flying east." });
  assert.match(sky.click("tab-alliance"), /Nova Freight/);
  sky.click("open-1");
  sky.click("reply-1");
  sky.submit("post", { text: "Copy." });
  assert.match(alex.click("tab-alliance"), /1 reply/);
  nova.click("tab-manage");
  assert.match(nova.click("revoke-2"), /Confirm/);
  assert.deepEqual(sky.state().social.shared, [2]);
  nova.click("confirm");
  assert.deepEqual(sky.state().social.shared, []);
  assert.equal(alex.state().social.messages.length, 0);
});

test("a form on screen cannot act on a newly joined corporation after a poll", () => {
  const [nova] = session();
  nova.click("tab-manage");
  nova.submit("create", { name: "First Team" });
  const state = nova.state();
  state.social.corp.id = 2;
  assert.equal(boardCommand("bbs-share-on", state).corp, 1);
  boardCommand("bbs-disband", state);
  assert.match(boardPanel(state), /Corporation changed/);
});

test("escape stale or malformed data in board text, callsign attributes and mail inputs", () => {
  const [nova] = session();
  const state = nova.state();
  const unsafe = '"><img src=x onerror=alert(1)>';
  state.social.messages.push({
    channel: "public",
    author: unsafe,
    id: 1,
    at: 0,
    subject: unsafe,
    text: unsafe,
  });
  state.social.pilots = [unsafe];
  for (const command of ["bbs-tab-public", "bbs-open-1", "bbs-mail-" + unsafe]) {
    boardCommand(command, state);
    const html = boardPanel(state);
    assert.doesNotMatch(html, /<img src=x/);
    assert.match(html, /&quot;&gt;&lt;img/);
  }
});
