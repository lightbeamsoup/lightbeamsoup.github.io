// Shared by the Cloudflare Worker and the standalone Pages build.
const root = "https://www.googleapis.com";
const filename = "cab-franc-v1.json";
export async function drive(token, update, request = fetch) {
  const call = async (path, options = {}) => {
    const res = await request(root + path, {
      ...options,
      headers: { ...options.headers, Authorization: "Bearer " + token },
    });
    if (!res.ok)
      throw Object.assign(new Error("Drive request failed"), {
        status: res.status,
      });
    return res.json();
  };
  const query = new URLSearchParams({
    spaces: "appDataFolder",
    q: "name='" + filename + "' and trashed=false",
    fields: "files(id,version)",
  });
  const { files } = await call("/drive/v3/files?" + query);
  if (!Array.isArray(files) || files.length > 1)
    throw Object.assign(Error("Ambiguous save"), { status: 409 });
  const file = files[0];
  const rev = (f) => (f ? f.id + "." + f.version : "");
  const revision = rev(file);
  if (!update) {
    const data = file
      ? await call(
          "/drive/v3/files/" + encodeURIComponent(file.id) + "?alt=media",
        )
      : null;
    return { revision, data };
  }
  if (update.revision !== revision)
    throw Object.assign(Error("Stale save"), { status: 409 });
  const { data } = update;
  if (
    ![data?.iv, data?.salt, data?.cipher].every(
      (v) =>
        typeof v === "string" &&
        v.length <= 100000 &&
        /^[A-Za-z0-9+/=]+$/.test(v),
    )
  )
    throw Object.assign(Error("Invalid save"), { status: 400 });
  const boundary = "game-" + crypto.randomUUID();
  const part = (obj) =>
    "--" +
    boundary +
    "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(obj) +
    "\r\n";
  const body =
    part(
      file
        ? { name: filename }
        : { name: filename, parents: ["appDataFolder"] },
    ) +
    part({ iv: data.iv, salt: data.salt, cipher: data.cipher }) +
    "--" +
    boundary +
    "--";
  const result = await call(
    "/upload/drive/v3/files" +
      (file ? "/" + encodeURIComponent(file.id) : "") +
      "?uploadType=multipart&fields=id,version",
    {
      method: file ? "PATCH" : "POST",
      headers: { "Content-Type": "multipart/related; boundary=" + boundary },
      body,
    },
  );
  return { revision: rev(result) };
}
