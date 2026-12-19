import { test } from "node:test";
import assert from "node:assert/strict";
import { drive } from "../cab-franc/drive.js";
import worker from "./worker.js";

test("Worker restricts origins, methods and missing credentials", async () => {
  const send = (origin, method = "GET") =>
    worker.fetch(
      new Request("https://worker.test/save", { headers: { origin }, method }),
    );
  assert.equal((await send("https://invalid.example")).status, 403);
  const site = "https://www.joshcodes.ai";
  assert.equal((await send(site)).status, 401);
  const cors = await send(site, "OPTIONS");
  assert.equal(cors.status, 204);
  assert.equal(cors.headers.get("Access-Control-Allow-Origin"), site);
  assert.equal((await send(site, "DELETE")).status, 404);
});
const first = { iv: "YWJj", salt: "YWFh", cipher: "YmJi" };
const second = { ...first, cipher: "Y2Nj" };
function fixture() {
  const store = [];
  let conflict = false;
  const request = async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer dummy");
    const { pathname, searchParams } = new URL(url);
    const file = store.find((f) => pathname.endsWith("/" + f.id));
    if (pathname === "/drive/v3/files") {
      assert.equal(searchParams.get("spaces"), "appDataFolder");
      assert.equal(searchParams.get("orderBy"), "modifiedTime desc");
      return Response.json({
        files: store.map(({ id, version }) => ({ id, version })),
      });
    }
    if (pathname === "/upload/drive/v3/files") {
      assert.equal(options.method, "POST");
      assert.match(options.body, /appDataFolder/);
      const data = JSON.parse(options.body.split("\r\n")[7]);
      const id = "file" + store.length;
      store.unshift({ id, version: 1, data });
      return Response.json({ id });
    }
    assert.ok(file);
    if (options.method === "PATCH") {
      assert.equal(searchParams.get("uploadType"), "media");
      assert.equal(options.headers["If-Match"], '"abc"');
      if (conflict) return new Response(null, { status: 412 });
      file.version++;
      file.data = JSON.parse(options.body);
      return Response.json({ id: file.id });
    }
    return Response.json(file.data, { headers: { etag: '"abc"' } });
  };
  return {
    store,
    race: () => (conflict = true),
    run: (update) => drive("dummy", update, request),
  };
}
test("Version-only changes don't break updates or create duplicate files", async () => {
  const { run, store } = fixture();
  assert.equal((await run()).data, null);
  const { revision } = await run({ data: first, revision: "" });
  store[0].version++;
  await run({ revision, data: second });
  assert.deepEqual((await run()).data, second);
  assert.equal(store.length, 1);
});
test("Old tab with stale revision saves independently, then updates that copy", async () => {
  const { run, store } = fixture();
  await run({ revision: "", data: first });
  store[0].version = 3;
  const { revision, recovered } = await run({
    revision: "file0.1",
    data: second,
  });
  assert.ok(recovered);
  assert.equal(store.length, 2);
  const latest = await run();
  assert.deepEqual(latest.data, second);
  assert.deepEqual(latest.alternatives[0].data, first);
  await run({ revision, data: { ...first, cipher: "ZWVl" } });
  assert.deepEqual(store[1].data, first);
  assert.equal(store.length, 2);
});
test("Lost responses, mixed accounts, and simultaneous changes", async () => {
  const { run, store, race } = fixture();
  const { revision } = await run({ revision: "", data: first });
  assert.equal((await run({ revision: "", data: first })).revision, revision);
  await assert.rejects(run({ revision: "other.1", data: first }), {
    status: 409,
  });
  await assert.rejects(
    run({ revision: "", data: { ...first, salt: "Y2Nj" } }),
    { status: 409 },
  );
  assert.equal(store.length, 1);
  race();
  assert.ok((await run({ revision, data: second })).recovered);
  assert.equal(store.length, 2);
});
