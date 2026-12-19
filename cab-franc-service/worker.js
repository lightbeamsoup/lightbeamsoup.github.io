import { drive } from "../cab-franc/drive.js";
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin");
    if (
      origin !== "https://www.joshcodes.ai" &&
      origin !== "https://joshcodes.ai"
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Authorization,Content-Type",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    const reply = (data, status = 200) =>
      Response.json(data, { headers, status });
    if (req.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (
      new URL(req.url).pathname !== "/save" ||
      !["GET", "POST"].includes(req.method)
    )
      return reply({}, 404);
    const token = req.headers
      .get("Authorization")
      ?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) return reply({}, 401);
    let update;
    if (req.method === "POST") {
      if (
        !req.headers.get("Content-Type")?.startsWith("application/json") ||
        Number(req.headers.get("Content-Length")) > 150000
      )
        return reply({}, 400);
      update = await req.json().catch(() => null);
      if (!update?.data) return reply({}, 400);
    }
    try {
      return reply(await drive(token, update));
    } catch (e) {
      return reply(
        {},
        [400, 401, 403, 409].includes(e.status) ? e.status : 502,
      );
    }
  },
};
