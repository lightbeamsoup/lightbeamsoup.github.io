// Keep the key in this page's memory only. The Worker independently checks
// the credential, current session number and exact confirmation phrase.
const $ = (id) => document.getElementById(id);
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const endpoint = (local ? "http://localhost:8787" : "https://starhaul.joshcodes-ai.workers.dev") + "/control";
const when = (ms) => new Date(ms).toLocaleDateString(undefined, { dateStyle: "medium" });
let key = "",
  season,
  locked = 0;
if (window.top !== window.self) document.body.replaceChildren();
function cancel() {
  $("confirm").reset();
  $("confirm").hidden = true;
  $("review").hidden = false;
  $("launch").disabled = true;
}
function lock() {
  locked++;
  key = "";
  season = undefined;
  $("key").value = "";
  $("overview").hidden = $("lock").hidden = true;
  $("unlock").hidden = false;
  $("status").textContent = "";
  cancel();
}
function display(info) {
  cancel();
  $("unlock").hidden = true;
  $("overview").hidden = $("lock").hidden = false;
  season = info.season;
  $("title").textContent = "Session " + season;
  $("start").textContent = "Started " + when(info.started);
  $("phrase").textContent = "RESET " + season;
  $("totals").replaceChildren();
  for (const [label, n] of [
    ["Pilots", info.pilots],
    ["Online", info.online],
    ["Sectors mapped", info.mapped],
    ["Colonies", info.planets],
  ]) {
    const block = document.createElement("div");
    const name = document.createElement("dt");
    name.textContent = label;
    const value = document.createElement("dd");
    value.textContent = n.toLocaleString();
    block.append(name, value);
    $("totals").append(block);
  }
  $("history").replaceChildren();
  for (const item of info.archives) {
    const row = document.createElement("p");
    const summary = document.createElement("span");
    summary.textContent = item.pilots + " pilots · " + when(item.ended);
    row.append("Session " + item.season, summary);
    $("history").append(row);
  }
  if (!info.archives.length)
    $("history").append(Object.assign(document.createElement("p"), { textContent: "No previous sessions." }));
}
async function request(reset = false) {
  if (!key) return;
  const generation = locked;
  const buttons = [$("update"), $("unlock").querySelector("button"), $("launch"), $("review")];
  for (const button of buttons) button.disabled = true;
  $("status").textContent = reset ? "Archiving…" : "Checking session…";
  try {
    const response = await fetch(endpoint + (reset ? "/reset" : ""), {
      method: reset ? "POST" : "GET",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      headers: { Authorization: "Bearer " + key, ...(reset ? { "Content-Type": "application/json" } : {}) },
      body: reset ? JSON.stringify({ season, confirm: $("typed").value }) : undefined,
      signal: AbortSignal.timeout(18000),
    });
    const data = await response.json();
    if (locked !== generation) return;
    if (!response.ok) {
      if (response.status === 401) lock();
      else cancel();
      $("status").textContent = data.error || "Unable to load this session.";
      return;
    }
    display(data);
    $("status").textContent = reset ? "Archived the previous session. The new galaxy is ready." : "";
  } catch {
    if (locked === generation) {
      cancel();
      $("status").textContent = reset
        ? "Result unknown. Refresh to check the current session before trying again."
        : "Connection failed. Please try again.";
    }
  } finally {
    for (const button of buttons) button.disabled = false;
    $("launch").disabled = true;
  }
}
$("unlock").onsubmit = (e) => {
  e.preventDefault();
  key = $("key").value.trim();
  $("key").value = "";
  request();
};
$("update").onclick = () => request();
$("review").onclick = () => {
  $("review").hidden = true;
  $("confirm").hidden = false;
  $("agreed").focus();
};
$("confirm").oninput = () => {
  $("launch").disabled = !$("agreed").checked || $("typed").value !== "RESET " + season;
};
$("confirm").onsubmit = (e) => {
  e.preventDefault();
  if ($("agreed").checked && !$("launch").disabled && $("typed").value === "RESET " + season) request(true);
};
$("cancel").onclick = cancel;
$("lock").onclick = lock;
window.addEventListener("pagehide", lock);
