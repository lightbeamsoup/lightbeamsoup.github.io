import assert from "node:assert/strict";
import test from "node:test";
import { currentVersion, releaseNotes, releases, unreadReleases } from "./updates.js";
import { versionRank } from "./version.js";
import { brief } from "./bridge.js";
import { findTopics } from "./manual.js";

test("the update log lists valid versions newest first and Help finds the current release", () => {
  assert.equal(currentVersion, releases[0].version);
  let previous = Infinity;
  for (const entry of releases) {
    const rank = versionRank(entry.version);
    assert.ok(rank > 0 && rank < previous);
    previous = rank;
    assert.ok(entry.changes.length);
  }
  for (const q of ["updates", "update log", "what's new", "v" + currentVersion]) {
    assert.equal(findTopics(q)[0]?.id, "updates");
  }
  assert.ok(findTopics("update log")[0].summary.includes(currentVersion));
});

test("season-only acknowledgements skip the frontier and catch up in one popup", () => {
  const pending = unreadReleases(true, undefined);
  assert.deepEqual(
    pending,
    releases.filter((r) => versionRank(r.version) > versionRank("2.0.0")),
  );
  const html = brief({ season: 2 }, false, pending, false, false);
  assert.ok(html.includes("Starhaul v" + currentVersion));
  assert.ok(html.includes(releaseNotes(pending)));
  assert.doesNotMatch(html, /The open frontier|new season starts/);
  assert.match(html, /data-do="clearBrief"/);
  assert.match(html, /data-do="updates"/);
  assert.deepEqual(unreadReleases(false, undefined), releases);
});

test("dismissing a release stays quiet until a higher version is available", () => {
  assert.deepEqual(unreadReleases(true, currentVersion), []);
  assert.deepEqual(unreadReleases(true, "9999.0.0"), []);
  assert.deepEqual(unreadReleases(true, releases[1].version), releases.slice(0, 1));
  assert.ok(versionRank("2.10.0") > versionRank("2.9.99"));
  for (const input of [undefined, null, 3, "2.2", "02.2.0", "2.02.0", "v2.2.0", "2.2.0-beta", "2.0.10000"])
    assert.equal(versionRank(input), 0);
});
