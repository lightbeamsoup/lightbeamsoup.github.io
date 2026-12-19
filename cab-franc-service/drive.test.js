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
test("Drive app data creation, update, conflict and load", async () => {
  let version = 0,
    current;
  const request = async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer dummy");
    const { pathname, searchParams } = new URL(url);
    if (pathname === "/drive/v3/files") {
      assert.equal(searchParams.get("spaces"), "appDataFolder");
      return Response.json({
        files: version ? [{ id: "ABC", version: String(version) }] : [],
      });
    }
    if (pathname === "/drive/v3/files/ABC") return Response.json(current);
    assert.equal(options.method, version ? "PATCH" : "POST");
    assert.equal(pathname, "/upload/drive/v3/files" + (version ? "/ABC" : ""));
    if (!version) assert.match(options.body, /appDataFolder/);
    current = JSON.parse(options.body.split("\r\n")[7] || "null");
    return Response.json({ id: "ABC", version: String(++version) });
  };
  const data = { iv: "YWJj", salt: "YWFh", cipher: "YmJi" };
  assert.equal((await drive("dummy", undefined, request)).data, null);
  let { revision } = await drive("dummy", { data, revision: "" }, request);
  assert.equal(revision, "ABC.1");
  await assert.rejects(drive("dummy", { data, revision: "" }, request), {
    status: 409,
  });
  await drive("dummy", { data, revision }, request);
  assert.deepEqual(await drive("dummy", undefined, request), {
    data,
    revision: "ABC.2",
  });
});
