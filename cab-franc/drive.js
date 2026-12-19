// Shared by the Cloudflare Worker and the standalone Pages build.
const root = "https://www.googleapis.com";
const filename = "cab-franc-v1.json";
const fail = (status) => {
  throw Object.assign(Error("Drive request failed"), { status });
};
function envelope(data) {
  if (
    ![data?.iv, data?.salt, data?.cipher].every(
      (v) =>
        typeof v === "string" &&
        v.length <= 100000 &&
        /^[A-Za-z0-9+/=]+$/.test(v),
    )
  )
    fail(400);
  return JSON.stringify({ iv: data.iv, salt: data.salt, cipher: data.cipher });
}
// Drive's version also changes for metadata updates. Bind revisions to the
// exact encrypted payload instead, including the file id for account isolation.
async function revision(id, data) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(envelope(data)),
  );
  return (
    id +
    ".sha256-" +
    Array.from(new Uint8Array(digest), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export async function drive(token, update, request = fetch) {
  const call = async (path, options = {}) => {
    const res = await request(root + path, {
      ...options,
      headers: { ...options.headers, Authorization: "Bearer " + token },
    });
    if (!res.ok) fail(res.status);
    return res;
  };
  const query = new URLSearchParams({
    spaces: "appDataFolder",
    q: "name='" + filename + "' and trashed=false",
    orderBy: "modifiedTime desc",
    fields: "nextPageToken,files(id,version,modifiedTime)",
    pageSize: "100",
  });
  const files = [];
  do {
    const page = await (await call("/drive/v3/files?" + query)).json();
    if (!Array.isArray(page.files)) fail(502);
    files.push(...page.files);
    if (!page.nextPageToken) break;
    query.set("pageToken", page.nextPageToken);
  } while (true);
  const read = async (f) => {
    const response = await call(
      "/drive/v3/files/" + encodeURIComponent(f.id) + "?alt=media",
    );
    const data = await response.json();
    return {
      data,
      revision: await revision(f.id, data),
      modifiedTime: f.modifiedTime,
      etag: response.headers.get("etag"),
    };
  };
  if (!update) {
    if (!files.length) return { revision: "", data: null };
    const snapshots = await Promise.all(files.slice(0, 10).map(read));
    const [latest, ...alternatives] = snapshots.map(
      ({ etag, ...entry }) => entry,
    );
    return { ...latest, alternatives };
  }
  const { data, revision: base } = update;
  const json = envelope(data);
  if (typeof base !== "string") fail(400);
  let file,
    etag,
    recovered = false;
  if (base || files.length) {
    // A failed first upload may already have committed. Match the encryption
    // salt before making a recovery copy. Never write to a different account.
    const candidates = base
      ? files.filter((f) => base.startsWith(f.id + "."))
      : files.slice(0, 10);
    for (const candidate of candidates) {
      const snapshot = await read(candidate);
      if (snapshot.data.salt !== data.salt) continue;
      if (snapshot.revision === (await revision(candidate.id, data)))
        return { revision: snapshot.revision };
      if (
        base === snapshot.revision ||
        base === candidate.id + "." + candidate.version
      ) {
        file = candidate;
        etag = snapshot.etag;
      } else recovered = true;
      break;
    }
    if (!file && !recovered) fail(409);
  }
  const create = async () => {
    const boundary = "game-" + crypto.randomUUID();
    const part = (str) =>
      "--" +
      boundary +
      "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
      str +
      "\r\n";
    const body =
      part(JSON.stringify({ name: filename, parents: ["appDataFolder"] })) +
      part(json) +
      "--" +
      boundary +
      "--\r\n";
    return (
      await call("/upload/drive/v3/files?uploadType=multipart&fields=id", {
        method: "POST",
        headers: { "Content-Type": "multipart/related; boundary=" + boundary },
        body,
      })
    ).json();
  };
  let saved;
  if (file) {
    try {
      saved = await (
        await call(
          "/upload/drive/v3/files/" +
            encodeURIComponent(file.id) +
            "?uploadType=media&fields=id",
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...(etag ? { "If-Match": etag } : {}),
            },
            body: json,
          },
        )
      ).json();
    } catch (e) {
      if (e.status !== 412) throw e;
      recovered = true;
    }
  }
  if (!saved) saved = await create();
  return { revision: await revision(saved.id, data), recovered };
}
